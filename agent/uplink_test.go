package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestUplinkCapacityUsesOnlyKnownPhysicalDefault(t *testing.T) {
	root := t.TempDir()
	route := filepath.Join(root, "route")
	network := filepath.Join(root, "net")
	if err := os.MkdirAll(filepath.Join(network, "eth1", "device"), 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(network, "eth1", "speed"), []byte("10\n"), 0600); err != nil {
		t.Fatal(err)
	}
	write := func(text string) {
		t.Helper()
		if err := os.WriteFile(route, []byte(text), 0600); err != nil {
			t.Fatal(err)
		}
	}
	def := "eth1 00000000 0164A8C0 0003 0 0 0 00000000\n"
	write("Iface Destination Gateway Flags RefCnt Use Metric Mask\n" + def)
	if name, rate := ipv4Uplink(route, network); name != "eth1" || rate != 10 {
		t.Fatal(name, rate)
	}
	if err := checkUplinkAt([]Entry{{IP: "1.1.1.1", Port: 443}}, 30, route, network); err == nil {
		t.Fatal("impossible 30 Mbps target not caught on 10 Mbps link")
	}
	if err := checkUplinkAt([]Entry{{IP: "1.1.1.1", Port: 443}}, 5, route, network); err != nil {
		t.Fatal("achievable threshold incorrectly blocked", err)
	}
	if err := checkUplinkAt([]Entry{{IP: "2606:4700::1111", Port: 443}}, 30, route, network); err != nil {
		t.Fatal("IPv6 path must not be guessed from IPv4 route", err)
	}
	write(def + "eth0 00000000 0100000A 0003 0 0 10 00000000\n")
	if name, rate := ipv4Uplink(route, network); name != "" || rate != 0 {
		t.Fatal("ambiguous routes should not block", name, rate)
	}
	write(def)
	if err := os.Remove(filepath.Join(network, "eth1", "speed")); err != nil {
		t.Fatal(err)
	}
	if _, rate := ipv4Uplink(route, network); rate != 0 {
		t.Fatal("missing speed must not be guessed")
	}
}
