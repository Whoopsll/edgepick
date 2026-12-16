package main

import (
	"context"
	"crypto/tls"
	"fmt"
	"io"
	"net"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"sync/atomic"
	"time"
)

type Measurer struct {
	Config Config
	Bytes  atomic.Int64
	Roots  *tls.Config
}

func (m *Measurer) client(e Entry) *http.Client {
	target := net.JoinHostPort(e.IP, strconv.Itoa(e.Port))
	tr := &http.Transport{DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
		return (&net.Dialer{Timeout: 5 * time.Second}).DialContext(ctx, "tcp", target)
	}, TLSClientConfig: m.Roots, TLSHandshakeTimeout: 5 * time.Second, ResponseHeaderTimeout: 10 * time.Second, DisableCompression: true}
	return &http.Client{Transport: tr, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
}
func (m *Measurer) latency(ctx context.Context, e Entry) (float64, error) {
	values := []float64{}
	for i := 0; i < m.Config.Samples; i++ {
		start := time.Now()
		conn, err := (&net.Dialer{Timeout: 5 * time.Second}).DialContext(ctx, "tcp", net.JoinHostPort(e.IP, strconv.Itoa(e.Port)))
		if err == nil {
			values = append(values, float64(time.Since(start))/float64(time.Millisecond))
			conn.Close()
		}
		if ctx.Err() != nil {
			return 0, ctx.Err()
		}
	}
	if len(values) == 0 {
		return 0, fmt.Errorf("tcp_connect_failed")
	}
	sort.Float64s(values)
	n := len(values)
	median := values[n/2]
	if n%2 == 0 {
		median = (values[n/2-1] + values[n/2]) / 2
	}
	if median > m.Config.MaxLatency {
		return median, fmt.Errorf("latency_limit")
	}
	return median, nil
}
func healthOnce(ctx context.Context, client *http.Client, c Config) error {
	if _, err := safeURL(c.HealthURL); err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, "GET", c.HealthURL, nil)
	if err != nil {
		return err
	}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("health_transport: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return fmt.Errorf("health_http_%d", resp.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, 8193))
	if err != nil {
		return fmt.Errorf("health_read: %w", err)
	}
	if len(b) > 8192 {
		return fmt.Errorf("health_body_oversized")
	}
	if c.HealthMode == "trace" {
		fields := map[string]string{}
		for _, l := range strings.Split(string(b), "\n") {
			k, v, ok := strings.Cut(l, "=")
			if ok {
				fields[k] = v
			}
		}
		if fields["ip"] == "" || fields["colo"] == "" || fields["h"] == "" {
			return fmt.Errorf("health_trace_invalid")
		}
	}
	return nil
}
func (m *Measurer) health(ctx context.Context, e Entry) error {
	var last error
	for i := 0; i <= m.Config.Retries; i++ {
		sub, cancel := context.WithTimeout(ctx, 15*time.Second)
		client := m.client(e)
		last = healthOnce(sub, client, m.Config)
		cancel()
		client.CloseIdleConnections()
		if last == nil {
			return nil
		}
		if ctx.Err() != nil {
			return ctx.Err()
		}
	}
	return last
}
func (m *Measurer) baseline(ctx context.Context) error {
	sub, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	client := normalClient()
	defer client.CloseIdleConnections()
	return healthOnce(sub, client, m.Config)
}
func validDownload(resp *http.Response) error {
	ct := strings.ToLower(resp.Header.Get("Content-Type"))
	if resp.StatusCode != 200 || strings.Contains(ct, "text/") || strings.Contains(ct, "json") || strings.Contains(ct, "html") {
		return fmt.Errorf("speed_source_invalid: HTTP %d %s", resp.StatusCode, ct)
	}
	if resp.ContentLength >= 0 && resp.ContentLength < 65536 {
		return fmt.Errorf("speed_sample_insufficient")
	}
	return nil
}
func (m *Measurer) speedBaseline(ctx context.Context) error {
	return retryProbe(ctx, m.Config.Retries, func() error { return m.speedBaselineOnce(ctx) })
}
func retryProbe(ctx context.Context, retries int, probe func() error) error {
	var err error
	for attempt := 0; attempt <= retries; attempt++ {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		err = probe()
		if err == nil {
			return nil
		}
		if attempt < retries && !wait(ctx, 300*time.Millisecond) {
			return ctx.Err()
		}
	}
	return err
}
func (m *Measurer) speedBaselineOnce(ctx context.Context) error {
	sub, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	if _, err := safeURL(m.Config.SpeedURL); err != nil {
		return err
	}
	client := normalClient()
	defer client.CloseIdleConnections()
	req, err := http.NewRequestWithContext(sub, "GET", m.Config.SpeedURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept-Encoding", "identity")
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("download_source_transport: %w", err)
	}
	defer resp.Body.Close()
	if err = validDownload(resp); err != nil {
		return err
	}
	n, err := io.Copy(io.Discard, io.LimitReader(resp.Body, 65536))
	m.Bytes.Add(n)
	if err != nil {
		return err
	}
	if n < 65536 {
		return fmt.Errorf("speed_sample_insufficient")
	}
	return nil
}
func (m *Measurer) speed(ctx context.Context, e Entry) (float64, error) {
	if _, err := safeURL(m.Config.SpeedURL); err != nil {
		return 0, err
	}
	reqCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	client := m.client(e)
	defer client.CloseIdleConnections()
	var start time.Time
	expired := atomic.Bool{}
	var timer *time.Timer
	defer func() {
		if timer != nil {
			timer.Stop()
		}
	}()
	buf := make([]byte, 32*1024)
	var count int64
	for !expired.Load() {
		req, err := http.NewRequestWithContext(reqCtx, "GET", m.Config.SpeedURL, nil)
		if err != nil {
			return 0, err
		}
		req.Header.Set("Accept-Encoding", "identity")
		resp, err := client.Do(req)
		if err != nil {
			if expired.Load() && ctx.Err() == nil {
				break
			}
			return 0, fmt.Errorf("speed_transport: %w", err)
		}
		if err = validDownload(resp); err != nil {
			resp.Body.Close()
			return 0, err
		}
		if start.IsZero() {
			start = time.Now()
			timer = time.AfterFunc(time.Duration(m.Config.Duration)*time.Second, func() { expired.Store(true); cancel() })
		}
		var segment int64
		for {
			remaining := m.Config.Limits.MB*1_000_000 - m.Bytes.Load()
			if remaining <= 0 {
				resp.Body.Close()
				return 0, fmt.Errorf("download_budget")
			}
			n, readErr := resp.Body.Read(buf[:min(int64(len(buf)), remaining)])
			count += int64(n)
			segment += int64(n)
			m.Bytes.Add(int64(n))
			if readErr != nil {
				resp.Body.Close()
				if ctx.Err() != nil {
					return 0, ctx.Err()
				}
				if expired.Load() {
					break
				}
				if readErr != io.EOF {
					return 0, fmt.Errorf("speed_read: %w", readErr)
				}
				if segment < 65536 {
					return 0, fmt.Errorf("speed_sample_insufficient")
				}
				break
			}
		}
	}
	elapsed := time.Since(start).Seconds()
	if ctx.Err() != nil {
		return 0, ctx.Err()
	}
	if count < 65536 || elapsed < 1 {
		return 0, fmt.Errorf("speed_sample_insufficient")
	}
	return float64(count) * 8 / elapsed / 1_000_000, nil
}
