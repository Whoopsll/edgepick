package main

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"
)

type Prober interface {
	baseline(context.Context) error
	speedBaseline(context.Context) error
	latency(context.Context, Entry) (float64, error)
	health(context.Context, Entry) error
	speed(context.Context, Entry) (float64, error)
}
type Runner struct {
	Measure     *Measurer
	Probe       Prober
	LoadSources func(context.Context, Config, []string) ([]Entry, *SourceReport, error)
	Details     []Diagnostic
	Processed   int
	Progress    func(string, int)
	Partial     bool
	Reason      string
}

func (r *Runner) detail(e Entry, phase string, err error) {
	d := Diagnostic{Country: e.Country, IP: e.IP, Port: e.Port, Phase: phase, Status: "healthy", At: nowString(), Checked: e.Checked, SpeedTested: e.SpeedTested, SpeedMeasured: phase == "download" && e.SpeedTested != ""}
	if phase == "latency" {
		d.Status = "passed"
	}
	if phase == "latency" || phase == "download" {
		v := e.Latency
		d.Latency = &v
	}
	if d.SpeedMeasured || phase == "health" && e.SpeedTested != "" {
		v := e.Speed
		d.Speed = &v
	}
	if err != nil {
		d.Status = "unavailable"
		d.Error = err.Error()
		if err.Error() == "below_min_speed" {
			d.Status = "filtered"
		}
	}
	if len(r.Details) < 2500 {
		r.Details = append(r.Details, d)
	}
	r.Processed++
	if r.Progress != nil {
		r.Progress(phase, r.Processed)
	}
}
func (r *Runner) budget(ctx context.Context) bool {
	if ctx.Err() != nil {
		r.Partial = true
		r.Reason = "runtime_limit"
		return true
	}
	if r.Measure.Bytes.Load() >= r.Measure.Config.Limits.MB*1_000_000 {
		r.Partial = true
		r.Reason = "download_budget"
		return true
	}
	return false
}
func (r *Runner) run(ctx context.Context, state State) Result {
	if r.Details == nil {
		r.Details = []Diagnostic{}
	}
	probeService := r.Probe
	if probeService == nil {
		probeService = r.Measure
	}
	loadSources := r.LoadSources
	if loadSources == nil {
		loadSources = sources
	}
	c := state.Config
	j := state.Job
	result := Result{JobID: j.ID, Revision: j.Revision, Lease: j.Lease, State: "completed", Entries: []Entry{}, Details: []Diagnostic{}}
	fail := func(err error) Result {
		result.State = "failed"
		result.Error = err.Error()
		result.Details = r.Details
		result.Bytes = r.Measure.Bytes.Load()
		return result
	}
	if err := checkConfig(c); err != nil {
		return fail(err)
	}
	if j.Type == "refreshSources" {
		_, report, err := loadSources(ctx, c, state.Blacklist)
		result.Sources = report
		if err != nil {
			return fail(err)
		}
		return result
	}
	if c.MinSpeed == nil || len(c.Countries) == 0 {
		return fail(fmt.Errorf("incomplete config"))
	}
	if err := probeService.baseline(ctx); err != nil {
		return fail(fmt.Errorf("global_network_or_health_source: %w", err))
	}
	started := time.Now()
	taskCtx, cancel := context.WithTimeout(ctx, time.Duration(c.Limits.Minutes)*time.Minute)
	defer cancel()
	kept := []Entry{}
	excluded := map[string]bool{}
	for _, e := range state.Snapshot.Entries {
		excluded[e.Key()] = true
	}
	if j.Type != "full" {
		for _, e := range state.Snapshot.Entries {
			if j.Type == "replace" {
				kept = append(kept, e)
				continue
			}
			if r.budget(taskCtx) {
				e.Status = "unverified"
				kept = append(kept, e)
				continue
			}
			err := probeService.health(taskCtx, e)
			r.detail(e, "health", err)
			if err == nil {
				e.Checked = nowString()
				e.Status = "healthy"
				kept = append(kept, e)
			} else if taskCtx.Err() != nil {
				e.Status = "unverified"
				kept = append(kept, e)
			}
		}
	}
	needs := map[string]int{}
	for _, country := range c.Countries {
		n := c.PerCountry
		for _, e := range kept {
			if e.Country == country {
				n--
			}
		}
		if n > 0 {
			needs[country] = n
		}
	}
	if j.Type == "replace" {
		if j.Target == nil {
			return fail(fmt.Errorf("missing replacement target"))
		}
		needs = map[string]int{j.Target.Country: 1}
	}
	if len(needs) > 0 && !r.budget(taskCtx) {
		if r.Progress != nil {
			r.Progress("source_check", r.Processed)
		}
		if err := probeService.speedBaseline(taskCtx); err != nil {
			return fail(fmt.Errorf("download_source_abnormal: %w", err))
		}
		candidates, report, err := loadSources(taskCtx, c, state.Blacklist)
		result.Sources = report
		if err != nil {
			if taskCtx.Err() == nil {
				return fail(err)
			}
			r.Partial = true
			r.Reason = "runtime_limit"
		} else {
			groups := map[string][]Entry{}
			for _, e := range candidates {
				if needs[e.Country] > 0 && (j.Type == "full" || !excluded[e.Key()]) && (j.Target == nil || e.IP != j.Target.IP) {
					groups[e.Country] = append(groups[e.Country], e)
				}
			}
			// Round-robin allocation prevents one country consuming the candidate budget.
			pool := []Entry{}
			offset := map[string]int{}
			for len(pool) < c.Limits.Candidates {
				added := false
				for _, country := range c.Countries {
					items := groups[country]
					i := offset[country]
					if i < len(items) && len(pool) < c.Limits.Candidates {
						pool = append(pool, items[i])
						offset[country]++
						added = true
					}
				}
				if !added {
					break
				}
			}
			for country, items := range groups {
				if offset[country] < len(items) {
					r.Partial = true
					r.Reason = "candidate_limit"
				}
			}
			if err := checkUplink(pool, *c.MinSpeed); err != nil {
				return fail(err)
			}
			type probe struct {
				e   Entry
				err error
			}
			out := make(chan probe, len(pool))
			jobs := make(chan Entry)
			var workers sync.WaitGroup
			for i := 0; i < c.Concurrency; i++ {
				workers.Add(1)
				go func() {
					defer workers.Done()
					for e := range jobs {
						v, err := probeService.latency(taskCtx, e)
						e.Latency = v
						out <- probe{e, err}
					}
				}()
			}
			go func() {
				defer close(jobs)
				for _, e := range pool {
					select {
					case jobs <- e:
					case <-taskCtx.Done():
						return
					}
				}
			}()
			go func() { workers.Wait(); close(out) }()
			valid := map[string][]Entry{}
			for p := range out {
				r.detail(p.e, "latency", p.err)
				if p.err == nil {
					valid[p.e.Country] = append(valid[p.e.Country], p.e)
				}
			}
			for country := range valid {
				sort.Slice(valid[country], func(i, k int) bool {
					a, b := valid[country][i], valid[country][k]
					if a.Latency != b.Latency {
						return a.Latency < b.Latency
					}
					return a.Key() < b.Key()
				})
			}
			cursor := map[string]int{}
			accepted := map[string][]Entry{}
			remaining := true
			// No other candidate traffic runs during the serial download phase.
			for remaining && !r.budget(taskCtx) {
				remaining = false
				for _, country := range c.Countries {
					if needs[country] == 0 {
						continue
					}
					list := valid[country]
					start := cursor[country]
					if start >= len(list) {
						continue
					}
					remaining = true
					end := min(start+c.Batch, len(list))
					batch := []Entry{}
					for _, e := range list[start:end] {
						if r.budget(taskCtx) {
							break
						}
						err := probeService.health(taskCtx, e)
						if err == nil {
							e.Checked = nowString()
							var speedErr error
							for attempt := 0; attempt <= c.Retries; attempt++ {
								e.Speed, speedErr = probeService.speed(taskCtx, e)
								if speedErr == nil || r.budget(taskCtx) {
									break
								}
							}
							err = speedErr
							if err == nil {
								e.SpeedTested = nowString()
							}
							if err != nil && (strings.Contains(err.Error(), "speed_source") || strings.Contains(err.Error(), "sample_insufficient")) {
								if sourceErr := probeService.speedBaseline(taskCtx); sourceErr != nil {
									r.detail(e, "download", err)
									return fail(fmt.Errorf("download_source_abnormal: %w", sourceErr))
								}
							}
							if err == nil && e.Speed < *c.MinSpeed {
								err = fmt.Errorf("below_min_speed")
							}
							if err == nil {
								e.SpeedTested = nowString()
								e.Status = "healthy"
								batch = append(batch, e)
							}
						}
						r.detail(e, "download", err)
					}
					cursor[country] = end
					if j.Type == "full" {
						accepted[country] = append(accepted[country], batch...)
					} else {
						chosen := selectBest(batch, needs[country], c.Tolerance)
						accepted[country] = append(accepted[country], chosen...)
						needs[country] -= len(chosen)
					}
				}
			}
			for _, country := range c.Countries {
				chosen := accepted[country]
				if j.Type == "full" {
					chosen = selectBest(chosen, c.PerCountry, c.Tolerance)
				}
				if j.Type == "replace" && len(chosen) > 0 {
					next := []Entry{}
					for _, e := range kept {
						if e.Key() != j.Target.Key() {
							next = append(next, e)
						}
					}
					kept = next
				}
				kept = append(kept, chosen...)
			}
		}
	}
	if ctx.Err() != nil {
		return fail(ctx.Err())
	}
	// Recheck the independently resolved probe before removing any old results.
	if err := probeService.baseline(ctx); err != nil {
		return fail(fmt.Errorf("global_network_or_health_source: %w", err))
	}
	if time.Since(started) > time.Duration(c.Limits.Minutes)*time.Minute {
		r.Partial = true
		r.Reason = "runtime_limit"
	}
	if r.Partial {
		result.State = "partial"
		result.Error = r.Reason
	}
	if j.Type == "replace" {
		for _, e := range kept {
			if e.Key() == j.Target.Key() {
				if result.Error != "" {
					result.Error += "; "
				}
				result.Error += "no_qualified_replacement"
			}
		}
	}
	sort.SliceStable(kept, func(i, j int) bool { return kept[i].Country < kept[j].Country })
	result.Entries = kept
	result.Details = r.Details
	result.Bytes = r.Measure.Bytes.Load()
	return result
}
