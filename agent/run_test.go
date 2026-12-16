package main

import (
	"context"
	"fmt"
	"testing"
)

type fakeProbe struct {
	baselineError error
	badIP         string
	calls         []Entry
	speeds        map[string]float64
	sourceError   error
	speedFailures map[string]error
}

func (f *fakeProbe) baseline(context.Context) error                      { return f.baselineError }
func (f *fakeProbe) speedBaseline(context.Context) error                 { return f.sourceError }
func (f *fakeProbe) latency(_ context.Context, e Entry) (float64, error) { return e.Latency, nil }
func (f *fakeProbe) health(_ context.Context, e Entry) error {
	if e.IP == f.badIP {
		return fmt.Errorf("unavailable")
	}
	return nil
}
func (f *fakeProbe) speed(_ context.Context, e Entry) (float64, error) {
	f.calls = append(f.calls, e)
	if err := f.speedFailures[e.IP]; err != nil {
		return 0, err
	}
	return f.speeds[e.IP], nil
}
func TestSingleCandidate403DoesNotAbortOtherCandidates(t *testing.T) {
	s, r, f := runFixture(t)
	f.speedFailures = map[string]error{"9.9.9.9": fmt.Errorf("speed_source_invalid: HTTP 403 text/plain")}
	got := r.run(context.Background(), s)
	if got.State != "completed" || len(got.Entries) != 2 || got.Entries[1].IP != "8.8.4.4" {
		t.Fatal(got)
	}
	found := false
	for _, d := range got.Details {
		if d.Phase == "download" && d.IP == "9.9.9.9" && d.Status == "unavailable" {
			found = true
		}
	}
	if !found {
		t.Fatal("failed candidate missing from diagnostics")
	}
}
func TestInvalidDownloadSourceFailsBeforeLatencyScan(t *testing.T) {
	s, r, f := runFixture(t)
	f.sourceError = fmt.Errorf("speed_source_invalid: HTTP 403 text/plain")
	r.LoadSources = func(context.Context, Config, []string) ([]Entry, *SourceReport, error) {
		t.Fatal("source enumeration before download-source verification")
		return nil, nil, nil
	}
	got := r.run(context.Background(), s)
	if got.State != "failed" || len(f.calls) != 0 {
		t.Fatal(got)
	}
}
func runFixture(t *testing.T) (State, *Runner, *fakeProbe) {
	t.Helper()
	dataDir = t.TempDir()
	c := testConfig()
	c.Countries = []string{"JP", "US"}
	c.PerCountry = 1
	c.Tolerance = 10
	s := State{Config: c, Job: &Job{ID: "test", Type: "maintain"}}
	s.Snapshot.Entries = []Entry{{Country: "JP", IP: "1.1.1.1", Port: 8443, Speed: 2, Latency: 55, Status: "healthy", Checked: nowString(), SpeedTested: "2026-12-01T00:00:00Z"}, {Country: "US", IP: "8.8.8.8", Port: 2053, Speed: 50, Latency: 60, Status: "healthy", Checked: nowString(), SpeedTested: "2026-12-01T00:00:00Z"}}
	f := &fakeProbe{badIP: "8.8.8.8", speeds: map[string]float64{"1.0.0.1": 80, "8.8.4.4": 75, "9.9.9.9": 10}}
	r := &Runner{Measure: &Measurer{Config: c}, Probe: f, LoadSources: func(context.Context, Config, []string) ([]Entry, *SourceReport, error) {
		return []Entry{{Country: "US", IP: "1.0.0.1", Port: 8443, Latency: 90}, {Country: "US", IP: "8.8.4.4", Port: 2053, Latency: 55}, {Country: "US", IP: "9.9.9.9", Port: 443, Latency: 35}}, &SourceReport{}, nil
	}}
	return s, r, f
}
func TestMaintenanceKeepsHealthyCountryAndRanksWholeBatch(t *testing.T) {
	s, r, f := runFixture(t)
	got := r.run(context.Background(), s)
	if got.State != "completed" || len(got.Entries) != 2 {
		t.Fatalf("%+v", got)
	}
	if got.Entries[0].IP != "1.1.1.1" || got.Entries[0].Speed != 2 || got.Entries[0].SpeedTested != "2026-12-01T00:00:00Z" {
		t.Fatal("healthy JP changed")
	}
	if got.Entries[1].IP != "8.8.4.4" || got.Entries[1].Port != 2053 {
		t.Fatal("batch ranking failed", got.Entries)
	}
	if len(f.calls) != 3 || f.calls[0].IP != "9.9.9.9" || f.calls[1].IP != "8.8.4.4" {
		t.Fatal("latency order or whole batch failed", f.calls)
	}
}
func TestBelowThresholdMeasurementsRemainVisibleButAreNotSelected(t *testing.T) {
	s, r, f := runFixture(t)
	for ip := range f.speeds {
		f.speeds[ip] = 5
	}
	got := r.run(context.Background(), s)
	if len(got.Entries) != 1 || got.Entries[0].Country != "JP" {
		t.Fatal("below-threshold entry selected", got.Entries)
	}
	count := 0
	for _, d := range got.Details {
		if d.Error == "below_min_speed" {
			count++
			if !d.SpeedMeasured || d.Speed == nil || *d.Speed != 5 || d.SpeedTested == "" || d.Status != "filtered" {
				t.Fatalf("valid low speed was hidden: %+v", d)
			}
		}
	}
	if count != 3 {
		t.Fatalf("expected all three measured candidates, got %d", count)
	}
	for _, d := range got.Details {
		if d.Phase == "latency" && d.Error == "" && d.Status != "passed" {
			t.Fatal("TCP-only probe labelled healthy")
		}
	}
}
func TestHealthyNodesNeverNeedSourceOrDownload(t *testing.T) {
	s, r, f := runFixture(t)
	f.badIP = ""
	r.LoadSources = func(context.Context, Config, []string) ([]Entry, *SourceReport, error) {
		t.Fatal("unnecessary source download")
		return nil, nil, nil
	}
	got := r.run(context.Background(), s)
	if got.State != "completed" || len(f.calls) != 0 {
		t.Fatal(got)
	}
}
func TestGlobalFailureDoesNotPublishAndDetailsEncodeArray(t *testing.T) {
	s, r, f := runFixture(t)
	f.baselineError = fmt.Errorf("network down")
	got := r.run(context.Background(), s)
	if got.State != "failed" || got.Details == nil || len(f.calls) != 0 {
		t.Fatal(got)
	}
}
func TestReplacementKeepsOtherPositions(t *testing.T) {
	s, r, _ := runFixture(t)
	s.Job.Type = "replace"
	target := s.Snapshot.Entries[1]
	s.Job.Target = &target
	got := r.run(context.Background(), s)
	if len(got.Entries) != 2 || got.Entries[0].IP != "1.1.1.1" || got.Entries[1].IP != "8.8.4.4" {
		t.Fatal(got)
	}
}
func TestCandidateLimitPublishesPartialAndPreservesHealthy(t *testing.T) {
	s, r, _ := runFixture(t)
	s.Config.Limits.Candidates = 1
	r.Measure.Config = s.Config
	got := r.run(context.Background(), s)
	if got.State != "partial" || got.Error != "candidate_limit" || len(got.Entries) != 2 || got.Entries[0].IP != "1.1.1.1" {
		t.Fatal(got)
	}
}
func TestPersistenceSurvivesReload(t *testing.T) {
	dataDir = t.TempDir()
	r := Result{JobID: "pending", State: "completed", Details: []Diagnostic{}, Entries: []Entry{}}
	if err := saveJSON(dataPath("pending.json"), r); err != nil {
		t.Fatal(err)
	}
	var loaded Result
	if err := loadJSON(dataPath("pending.json"), &loaded); err != nil || loaded.JobID != r.JobID {
		t.Fatal(err, loaded)
	}
}
