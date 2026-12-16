package main

import (
	"context"
	"crypto/sha256"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"
)

type SourceInfo struct {
	URL    string `json:"url"`
	At     string `json:"at"`
	Cached bool   `json:"cached"`
	Error  string `json:"error,omitempty"`
	Count  int    `json:"count"`
}
type SourceReport struct {
	Countries map[string]int `json:"countries"`
	Sources   []SourceInfo   `json:"sources"`
	Conflicts int            `json:"conflicts"`
}
type Cache struct {
	At      time.Time `json:"at"`
	Entries []Entry   `json:"entries"`
}

func parseSource(text string) []Entry {
	out := []Entry{}
	for _, line := range strings.Split(text, "\n") {
		a, note, ok := strings.Cut(strings.TrimSpace(line), "#")
		if !ok {
			continue
		}
		host, port, err := net.SplitHostPort(strings.TrimSpace(a))
		if err != nil {
			continue
		}
		ip, err := netip.ParseAddr(host)
		if err != nil || !publicIP(ip) {
			continue
		}
		p, err := strconv.Atoi(port)
		if err != nil || p < 1 || p > 65535 {
			continue
		}
		country := ""
		conflict := false
		note = strings.TrimSpace(note)
		// A leading two-letter code may be followed by a separator or a remark,
		// but never by a third ASCII letter (HKG and USA are not two-letter codes).
		if len(note) >= 2 && note[0] >= 'A' && note[0] <= 'Z' && note[1] >= 'A' && note[1] <= 'Z' {
			if len(note) == 2 || !(note[2] >= 'A' && note[2] <= 'Z' || note[2] >= 'a' && note[2] <= 'z') {
				country = note[:2]
			}
		}
		for _, field := range strings.Split(note, "|") {
			f := strings.TrimSpace(field)
			if len(f) == 2 && f[0] >= 'A' && f[0] <= 'Z' && f[1] >= 'A' && f[1] <= 'Z' {
				if country != "" && country != f {
					conflict = true
				}
				country = f
			}
		}
		if country != "" && !conflict {
			out = append(out, Entry{Country: country, IP: ip.Unmap().String(), Port: p})
		}
	}
	return out
}
func safeURL(raw string) (*url.URL, error) {
	u, err := url.Parse(raw)
	if err != nil {
		return nil, err
	}
	if u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Fragment != "" {
		return nil, fmt.Errorf("HTTPS URL required")
	}
	return u, nil
}
func safeDial(ctx context.Context, network, addr string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(addr)
	if err != nil {
		return nil, err
	}
	ips, err := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
	if err != nil {
		return nil, err
	}
	if len(ips) == 0 {
		return nil, fmt.Errorf("no addresses")
	}
	for _, ip := range ips {
		if !publicIP(ip) {
			return nil, fmt.Errorf("non-public address blocked")
		}
	}
	var last error
	for _, ip := range ips {
		conn, e := (&net.Dialer{Timeout: 5 * time.Second}).DialContext(ctx, network, net.JoinHostPort(ip.String(), port))
		if e == nil {
			return conn, nil
		}
		last = e
	}
	return nil, last
}
func normalClient() *http.Client {
	return &http.Client{Timeout: 30 * time.Second, Transport: &http.Transport{DialContext: safeDial, TLSHandshakeTimeout: 10 * time.Second, ResponseHeaderTimeout: 10 * time.Second, DisableKeepAlives: true}, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
}
func sources(ctx context.Context, c Config, blacklist []string) ([]Entry, *SourceReport, error) {
	report := &SourceReport{Countries: map[string]int{}, Sources: []SourceInfo{}}
	merged := map[string]Entry{}
	conflicts := map[string]bool{}
	blocked := map[string]bool{}
	for _, ip := range blacklist {
		blocked[ip] = true
	}
	client := normalClient()
	defer client.CloseIdleConnections()
	for _, raw := range c.Sources {
		info := SourceInfo{URL: raw}
		cache := Cache{}
		hash := sha256.Sum256([]byte(raw))
		path := dataPath(fmt.Sprintf("source-%x.json", hash[:8]))
		_ = loadJSON(path, &cache)
		fresh, err := fetchSource(ctx, client, raw)
		if err == nil {
			cache = Cache{At: time.Now(), Entries: fresh}
			if e := saveJSON(path, cache); e != nil {
				return nil, report, e
			}
		} else {
			info.Error = err.Error()
			if cache.At.IsZero() || time.Since(cache.At) > 7*24*time.Hour {
				report.Sources = append(report.Sources, info)
				continue
			}
			info.Cached = true
		}
		info.At = cache.At.UTC().Format(time.RFC3339)
		info.Count = len(cache.Entries)
		report.Sources = append(report.Sources, info)
		for _, e := range cache.Entries {
			if blocked[e.IP] {
				continue
			}
			k := e.Key()
			if old, ok := merged[k]; ok && old.Country != e.Country {
				conflicts[k] = true
			}
			merged[k] = e
		}
	}
	out := []Entry{}
	for k, e := range merged {
		if conflicts[k] {
			continue
		}
		out = append(out, e)
		report.Countries[e.Country]++
	}
	report.Conflicts = len(conflicts)
	sort.Slice(out, func(i, j int) bool {
		if out[i].Country != out[j].Country {
			return out[i].Country < out[j].Country
		}
		return out[i].Key() < out[j].Key()
	})
	if len(out) == 0 {
		return nil, report, fmt.Errorf("no usable source candidates (check source errors, conflicts or blacklist)")
	}
	return out, report, nil
}
func fetchSource(ctx context.Context, client *http.Client, raw string) ([]Entry, error) {
	if _, e := safeURL(raw); e != nil {
		return nil, e
	}
	req, err := http.NewRequestWithContext(ctx, "GET", raw, nil)
	if err != nil {
		return nil, err
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("source HTTP %d", resp.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, 4*1024*1024+1))
	if err != nil {
		return nil, err
	}
	if len(b) > 4*1024*1024 || strings.Contains(strings.ToLower(string(b[:min(512, len(b))])), "<html") {
		return nil, fmt.Errorf("invalid or oversized source")
	}
	entries := parseSource(string(b))
	if len(entries) == 0 {
		return nil, fmt.Errorf("source has no valid IP records")
	}
	return entries, nil
}
