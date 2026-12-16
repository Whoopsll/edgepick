package main

import (
	"fmt"
	"net/netip"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

// Only use an unambiguous physical IPv4 default interface as a hard ceiling.
// Unknown, virtual, multi-uplink and IPv6 routes keep using normal measurements.
func ipv4Uplink(routeFile, netDirectory string) (string, float64) {
	data, err := os.ReadFile(routeFile)
	if err != nil {
		return "", 0
	}
	interfaces := map[string]bool{}
	for _, line := range strings.Split(string(data), "\n") {
		f := strings.Fields(line)
		if len(f) < 8 || f[1] != "00000000" || f[7] != "00000000" {
			continue
		}
		flags, err := strconv.ParseUint(f[3], 16, 32)
		if err != nil || flags&1 == 0 {
			continue
		}
		interfaces[f[0]] = true
	}
	if len(interfaces) != 1 {
		return "", 0
	}
	for name := range interfaces {
		if _, err := os.Stat(filepath.Join(netDirectory, name, "device")); err != nil {
			return "", 0
		}
		data, err := os.ReadFile(filepath.Join(netDirectory, name, "speed"))
		if err != nil {
			return "", 0
		}
		rate, err := strconv.ParseFloat(strings.TrimSpace(string(data)), 64)
		if err == nil && rate > 0 {
			return name, rate
		}
	}
	return "", 0
}
func checkUplink(candidates []Entry, minimum float64) error {
	return checkUplinkAt(candidates, minimum, "/proc/net/route", "/sys/class/net")
}
func checkUplinkAt(candidates []Entry, minimum float64, routeFile, netDirectory string) error {
	if len(candidates) == 0 {
		return nil
	}
	for _, e := range candidates {
		ip, err := netip.ParseAddr(e.IP)
		if err != nil || !ip.Unmap().Is4() {
			return nil
		}
	}
	name, rate := ipv4Uplink(routeFile, netDirectory)
	if rate > 0 && rate < minimum {
		return fmt.Errorf("uplink_below_min_speed: %s link %.0f Mbps < required %.2f Mbps", name, rate, minimum)
	}
	return nil
}
