package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"
)

func TestCountryCodeRemarks(t *testing.T) {
	for _, tc := range []struct{ note, country string }{
		{"HK", "HK"}, {"JP [高速 by Jz 12M]", "JP"}, {"KR[高速 by Jz 13M]", "KR"},
		{"HK›HKG天诚", "HK"}, {"HK›NRT", "HK"}, {" TW [高速 by Jz 17M] ", "TW"},
		{"source | 日本 | JP | 1.1.1.1:8443", "JP"}, {"JP | JP", "JP"},
		{"HKG", ""}, {"HKG [高速]", ""}, {"USA", ""}, {"HKabc", ""}, {"hk", ""}, {"普通备注", ""},
		{"JP | US", ""}, {"JP [备注] | US", ""}, {"source | JP | US", ""},
	} {
		t.Run(tc.note, func(t *testing.T) {
			rows := parseSource("1.1.1.1:8443#" + tc.note)
			if tc.country == "" {
				if len(rows) != 0 {
					t.Fatalf("ambiguous country accepted: %+v", rows)
				}
				return
			}
			if len(rows) != 1 || rows[0].Country != tc.country || rows[0].Port != 8443 {
				t.Fatalf("unexpected candidates: %+v", rows)
			}
		})
	}
}
func TestMixedSourceFormatsPreserveCountryIPAndPorts(t *testing.T) {
	body := "38.207.184.202:443#HK [高速 by Jz 13M]\r\n" +
		"198.13.32.250:443#JP [高速 by Jz 12M]\n" +
		"168.107.0.210:443#KR [高速 by Jz 14M]\n" +
		"168.93.198.146:8443#TW [高速 by Jz 16M]\n" +
		"140.245.38.33:2096#SG [高速 by Jz 12M]\n" +
		"8.8.8.8:2053#US\n" +
		"[2606:4700::1111]:8443#JP [IPv6]\n" +
		"1.0.0.1:443#来源 | 德国 | DE | 1.0.0.1:443\n" +
		"127.0.0.1:443#HK\nexample.com:443#JP\n1.1.1.1:65536#US"
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		w.Write([]byte(body))
	}))
	defer server.Close()
	// The transport fixture keeps the configured HTTPS source contract.
	client := &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
		req := r.Clone(r.Context())
		u := *r.URL
		req.URL = &u
		req.URL.Scheme = "http"
		req.URL.Host = server.Listener.Addr().String()
		return http.DefaultTransport.RoundTrip(req)
	})}
	entries, err := fetchSource(context.Background(), client, "https://source.example/best_ips.txt")
	if err != nil {
		t.Fatal(err)
	}
	got := []string{}
	for _, e := range entries {
		got = append(got, e.Country+" "+e.Key())
	}
	want := []string{"HK 38.207.184.202:443", "JP 198.13.32.250:443", "KR 168.107.0.210:443", "TW 168.93.198.146:8443", "SG 140.245.38.33:2096", "US 8.8.8.8:2053", "JP [2606:4700::1111]:8443", "DE 1.0.0.1:443"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
