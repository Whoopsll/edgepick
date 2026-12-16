package main

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func testConfig() Config {
	v := 10.0
	c := Config{MinSpeed: &v, MaxLatency: 10000, Samples: 3, Duration: 2, Retries: 0, Concurrency: 3, Batch: 5, HealthMode: "trace"}
	c.Limits.MB = 100
	c.Limits.Minutes = 1
	c.Limits.Candidates = 100
	return c
}
func TestRepeatedBodiesFillOneMeasurementWindow(t *testing.T) {
	var calls atomic.Int64
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		w.Header().Set("Content-Type", "application/octet-stream")
		w.Header().Set("Content-Length", "262144")
		chunk := make([]byte, 32768)
		for i := 0; i < 8; i++ {
			if _, err := w.Write(chunk); err != nil {
				return
			}
			w.(http.Flusher).Flush()
			time.Sleep(5 * time.Millisecond)
		}
	}))
	defer server.Close()
	roots := x509.NewCertPool()
	roots.AddCert(server.Certificate())
	_, p, _ := net.SplitHostPort(server.Listener.Addr().String())
	port, _ := strconv.Atoi(p)
	c := testConfig()
	c.SpeedURL = "https://example.com/down"
	m := Measurer{Config: c, Roots: &tls.Config{RootCAs: roots}}
	start := time.Now()
	speed, err := m.speed(context.Background(), Entry{IP: "127.0.0.1", Port: port})
	if err != nil || calls.Load() < 2 || time.Since(start) < 1900*time.Millisecond || speed <= 0 {
		t.Fatal("repeated download failed", err, calls.Load(), speed, time.Since(start))
	}
}
func TestProbeRetriesTransientFailureAndHonorsCancellation(t *testing.T) {
	calls := 0
	err := retryProbe(context.Background(), 2, func() error {
		calls++
		if calls < 3 {
			return fmt.Errorf("temporary TLS timeout")
		}
		return nil
	})
	if err != nil || calls != 3 {
		t.Fatal(err, calls)
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	calls = 0
	err = retryProbe(ctx, 2, func() error { calls++; return nil })
	if err == nil || calls != 0 {
		t.Fatal("cancelled probe was executed")
	}
}
func TestParseAndRanking(t *testing.T) {
	rows := parseSource("1.1.1.1:8443#name | Japan | JP | 1.1.1.1:8443\n1.1.1.1:2053#name | US\n[2606:4700::1111]:2053#name | JP\n127.0.0.1:443#US\nexample.com:443#JP\n1.0.0.1:0#JP\n1.0.0.1:443#JP | US")
	if len(rows) != 3 {
		t.Fatalf("rows: %+v", rows)
	}
	a := Entry{IP: "1.1.1.1", Port: 8443, Latency: 35, Speed: 10}
	b := Entry{IP: "1.0.0.1", Port: 2053, Latency: 90, Speed: 80}
	c := Entry{IP: "8.8.8.8", Port: 443, Latency: 55, Speed: 75}
	result := selectBest([]Entry{a, b, c}, 2, 10)
	if len(result) != 2 || result[0].IP != c.IP || result[1].IP != b.IP {
		t.Fatal(result)
	}
}
func TestPublicAddresses(t *testing.T) {
	for _, s := range []string{"127.0.0.1", "10.0.0.1", "100.64.0.1", "169.254.169.254", "192.0.2.1", "::1", "::ffff:127.0.0.1", "fc00::1", "2001:db8::1"} {
		if publicIP(netip.MustParseAddr(s)) {
			t.Fatal(s)
		}
	}
}
func TestFixedDialTLSAndBodyWindow(t *testing.T) {
	var sni, host string
	server := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host = r.Host
		if r.URL.Path == "/trace" {
			fmt.Fprint(w, "ip=1.1.1.1\ncolo=NRT\nh=example.com\n")
			return
		}
		w.Header().Set("Content-Type", "application/octet-stream")
		w.WriteHeader(200)
		chunk := make([]byte, 32*1024)
		for {
			select {
			case <-r.Context().Done():
				return
			default:
			}
			if _, err := w.Write(chunk); err != nil {
				return
			}
			if f, ok := w.(http.Flusher); ok {
				f.Flush()
			}
			time.Sleep(5 * time.Millisecond)
		}
	}))
	server.TLS = &tls.Config{GetConfigForClient: func(hello *tls.ClientHelloInfo) (*tls.Config, error) { sni = hello.ServerName; return nil, nil }}
	server.StartTLS()
	defer server.Close()
	roots := x509.NewCertPool()
	roots.AddCert(server.Certificate())
	_, p, _ := net.SplitHostPort(server.Listener.Addr().String())
	port, _ := strconv.Atoi(p)
	e := Entry{IP: "127.0.0.1", Port: port}
	c := testConfig()
	c.HealthURL = "https://example.com/trace"
	c.SpeedURL = "https://example.com/down"
	m := Measurer{Config: c, Roots: &tls.Config{RootCAs: roots}}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if _, err := m.latency(ctx, e); err != nil {
		t.Fatal(err)
	}
	if err := m.health(ctx, e); err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	speed, err := m.speed(ctx, e)
	if err != nil {
		t.Fatal(err)
	}
	elapsed := time.Since(start).Seconds()
	want := float64(m.Bytes.Load()) * 8 / elapsed / 1e6
	if speed < 1 || speed/want < 0.9 || speed/want > 1.1 || elapsed > 4 {
		t.Fatalf("speed %f want %f elapsed %f", speed, want, elapsed)
	}
	if sni != "example.com" || host != "example.com" {
		t.Fatalf("sni=%s host=%s", sni, host)
	}
	// Default verification must reject the test-only certificate.
	bad := Measurer{Config: c}
	if err := bad.health(ctx, e); err == nil {
		t.Fatal("untrusted certificate accepted")
	}
	short, cancelShort := context.WithCancel(context.Background())
	time.AfterFunc(100*time.Millisecond, cancelShort)
	start = time.Now()
	if _, err := m.speed(short, e); err == nil || time.Since(start) > time.Second {
		t.Fatalf("cancellation: %v", err)
	}
}
func TestRejectRedirectAndShortBodies(t *testing.T) {
	for _, mode := range []string{"redirect", "short", "html"} {
		t.Run(mode, func(t *testing.T) {
			server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if mode == "redirect" {
					http.Redirect(w, r, "https://example.com/elsewhere", 302)
					return
				}
				if mode == "html" {
					w.Header().Set("Content-Type", "text/html")
					fmt.Fprint(w, "error")
					return
				}
				w.Header().Set("Content-Type", "application/octet-stream")
				fmt.Fprint(w, strings.Repeat("x", 1024))
			}))
			defer server.Close()
			roots := x509.NewCertPool()
			roots.AddCert(server.Certificate())
			_, p, _ := net.SplitHostPort(server.Listener.Addr().String())
			port, _ := strconv.Atoi(p)
			c := testConfig()
			c.SpeedURL = "https://example.com/down"
			m := Measurer{Config: c, Roots: &tls.Config{RootCAs: roots}}
			if _, err := m.speed(context.Background(), Entry{IP: "127.0.0.1", Port: port}); err == nil {
				t.Fatal("invalid response accepted")
			}
		})
	}
}
