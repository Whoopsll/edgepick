package main

import (
	"encoding/json"
	"fmt"
	"net/netip"
	"os"
	"path/filepath"
	"sort"
	"time"
)

type Config struct {
	Revision    int64    `json:"configRevision"`
	Sources     []string `json:"sources"`
	Countries   []string `json:"countries"`
	PerCountry  int      `json:"perCountry"`
	Batch       int      `json:"replacementBatchSize"`
	MinSpeed    *float64 `json:"minSpeedMbps"`
	MaxLatency  float64  `json:"maxLatencyMs"`
	Tolerance   float64  `json:"speedTolerancePercent"`
	Duration    int      `json:"downloadDurationSeconds"`
	Samples     int      `json:"latencySamples"`
	Retries     int      `json:"failureRetries"`
	Concurrency int      `json:"probeConcurrency"`
	HealthURL   string   `json:"healthURL"`
	HealthMode  string   `json:"healthMode"`
	SpeedURL    string   `json:"speedURL"`
	Limits      struct {
		Candidates int   `json:"maxCandidates"`
		Minutes    int   `json:"maxRuntimeMinutes"`
		MB         int64 `json:"maxDownloadMB"`
	} `json:"limits"`
}
type Entry struct {
	Country     string  `json:"country"`
	IP          string  `json:"ip"`
	Port        int     `json:"port"`
	Latency     float64 `json:"latencyMs"`
	Speed       float64 `json:"speedMbps"`
	Checked     string  `json:"checkedAt"`
	SpeedTested string  `json:"speedTestedAt"`
	Status      string  `json:"status"`
}

func (e Entry) Key() string {
	return netip.AddrPortFrom(netip.MustParseAddr(e.IP), uint16(e.Port)).String()
}

type Job struct {
	ID       string `json:"id"`
	Type     string `json:"type"`
	Revision int64  `json:"configRevision"`
	Lease    string `json:"leaseId"`
	Target   *Entry `json:"target"`
}
type State struct {
	Job       *Job     `json:"job"`
	Config    Config   `json:"config"`
	Blacklist []string `json:"blacklist"`
	Snapshot  struct {
		Entries []Entry `json:"entries"`
	} `json:"snapshot"`
}
type Diagnostic struct {
	Country       string   `json:"country,omitempty"`
	IP            string   `json:"ip,omitempty"`
	Port          int      `json:"port,omitempty"`
	Phase         string   `json:"phase"`
	Status        string   `json:"status"`
	Error         string   `json:"error,omitempty"`
	Latency       *float64 `json:"latencyMs"`
	Speed         *float64 `json:"speedMbps"`
	At            string   `json:"at"`
	Checked       string   `json:"checkedAt,omitempty"`
	SpeedTested   string   `json:"speedTestedAt,omitempty"`
	SpeedMeasured bool     `json:"speedMeasured"`
}
type Result struct {
	AgentID  string        `json:"agentId"`
	JobID    string        `json:"jobId"`
	Revision int64         `json:"configRevision"`
	Lease    string        `json:"leaseId"`
	State    string        `json:"state"`
	Error    string        `json:"error"`
	Entries  []Entry       `json:"entries"`
	Details  []Diagnostic  `json:"details"`
	Bytes    int64         `json:"downloadBytes"`
	Sources  *SourceReport `json:"sources,omitempty"`
}

func nowString() string { return time.Now().UTC().Format(time.RFC3339Nano) }
func saveJSON(path string, v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	f, err := os.OpenFile(path+".tmp", os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	if _, err = f.Write(b); err != nil {
		f.Close()
		return err
	}
	if err = f.Sync(); err != nil {
		f.Close()
		return err
	}
	if err = f.Close(); err != nil {
		return err
	}
	return os.Rename(path+".tmp", path)
}
func loadJSON(path string, v any) error {
	b, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	return json.Unmarshal(b, v)
}
func publicIP(ip netip.Addr) bool {
	ip = ip.Unmap()
	if !ip.IsValid() || !ip.IsGlobalUnicast() || ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
		return false
	}
	for _, s := range []string{"0.0.0.0/8", "100.64.0.0/10", "192.0.0.0/24", "192.0.2.0/24", "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "240.0.0.0/4", "2001:db8::/32", "2001::/32", "2002::/16"} {
		if netip.MustParsePrefix(s).Contains(ip) {
			return false
		}
	}
	if ip.Is6() && !netip.MustParsePrefix("2000::/3").Contains(ip) {
		return false
	}
	return true
}
func selectBest(entries []Entry, n int, tolerance float64) []Entry {
	left := append([]Entry{}, entries...)
	out := []Entry{}
	for len(left) > 0 && len(out) < n {
		max := 0.0
		for _, e := range left {
			if e.Speed > max {
				max = e.Speed
			}
		}
		band, rest := []Entry{}, []Entry{}
		for _, e := range left {
			if e.Speed >= max*(1-tolerance/100) {
				band = append(band, e)
			} else {
				rest = append(rest, e)
			}
		}
		sort.Slice(band, func(i, j int) bool {
			a, b := band[i], band[j]
			if a.Latency != b.Latency {
				return a.Latency < b.Latency
			}
			if a.Speed != b.Speed {
				return a.Speed > b.Speed
			}
			return a.Key() < b.Key()
		})
		take := min(n-len(out), len(band))
		out = append(out, band[:take]...)
		left = rest
	}
	return out
}
func dataPath(name string) string { return filepath.Join(dataDir, name) }
func checkConfig(c Config) error {
	if c.Concurrency < 1 || c.Concurrency > 10 || c.Samples < 1 || c.Samples > 10 || c.Retries < 0 || c.Retries > 5 || c.Duration < 2 || c.Duration > 60 || c.Batch < 1 || c.Batch > 50 || c.Limits.Candidates < 1 || c.Limits.Candidates > 2000 || c.Limits.Minutes < 1 || c.Limits.Minutes > 180 || c.Limits.MB < 1 || c.Limits.MB > 100000 {
		return fmt.Errorf("invalid resource bounds")
	}
	return nil
}
