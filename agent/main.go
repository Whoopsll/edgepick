package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/signal"
	"sync/atomic"
	"syscall"
	"time"
)

var dataDir string

type API struct {
	URL, Token, AgentID string
	Client              *http.Client
}
type APIError struct{ Status int }

func (e APIError) Error() string { return fmt.Sprintf("control HTTP %d", e.Status) }
func (a *API) post(ctx context.Context, path string, body any, out any) error {
	b, err := json.Marshal(body)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, "POST", a.URL+"/api/agent/"+path, bytes.NewReader(b))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+a.Token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := a.Client.Do(req)
	if err != nil {
		return fmt.Errorf("control request failed")
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return APIError{resp.StatusCode}
	}
	if out != nil {
		return json.NewDecoder(io.LimitReader(resp.Body, 2_000_000)).Decode(out)
	}
	return nil
}
func wait(ctx context.Context, d time.Duration) bool {
	timer := time.NewTimer(d)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return false
	case <-timer.C:
		return true
	}
}
func (a *API) submit(ctx context.Context, r *Result) bool {
	for attempt := 0; attempt < 6; attempt++ {
		err := a.post(ctx, "result", r, nil)
		if err == nil {
			_ = os.Remove(dataPath("pending.json"))
			return true
		}
		var apiErr APIError
		if errors.As(err, &apiErr) && (apiErr.Status == 409 || apiErr.Status == 400) {
			log.Printf("pending result rejected: %v", err)
			_ = os.Rename(dataPath("pending.json"), dataPath("last-rejected.json"))
			return true
		}
		log.Printf("result upload retry %d", attempt+1)
		if !wait(ctx, time.Duration(1<<attempt)*time.Second) {
			return false
		}
	}
	return false
}
func (a *API) execute(ctx context.Context, s State) {
	jobCtx, cancel := context.WithCancel(ctx)
	defer cancel()
	var processed atomic.Int64
	var phase atomic.Value
	phase.Store("starting")
	done := make(chan struct{})
	defer close(done)
	go func() {
		ticker := time.NewTicker(20 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-done:
				return
			case <-ctx.Done():
				return
			case <-ticker.C:
				b := map[string]any{"agentId": a.AgentID, "jobId": s.Job.ID, "configRevision": s.Job.Revision, "leaseId": s.Job.Lease, "phase": phase.Load(), "processed": processed.Load()}
				err := a.post(ctx, "heartbeat", b, nil)
				var ae APIError
				if errors.As(err, &ae) && ae.Status == 409 {
					cancel()
					return
				}
			}
		}
	}()
	runner := Runner{Measure: &Measurer{Config: s.Config}, Progress: func(p string, n int) { phase.Store(p); processed.Store(int64(n)) }}
	result := runner.run(jobCtx, s)
	result.AgentID = a.AgentID
	if err := saveJSON(dataPath("pending.json"), result); err != nil {
		log.Printf("cannot persist result: %v", err)
		return
	}
	log.Printf("job=%s type=%s state=%s entries=%d bytes=%d", s.Job.ID, s.Job.Type, result.State, len(result.Entries), result.Bytes)
	a.submit(ctx, &result)
}
func main() {
	dataDir = os.Getenv("DATA_DIR")
	if dataDir == "" {
		dataDir = "./data"
	}
	if err := os.MkdirAll(dataDir, 0700); err != nil {
		log.Fatal(err)
	}
	id := ""
	_ = loadJSON(dataPath("identity.json"), &id)
	if id == "" {
		id = fmt.Sprintf("edgepick-%d", time.Now().UnixNano())
		if err := saveJSON(dataPath("identity.json"), id); err != nil {
			log.Fatal(err)
		}
	}
	raw := os.Getenv("WORKER_URL")
	u, err := safeURL(raw)
	if err != nil || u.RawQuery != "" || u.Path != "" && u.Path != "/" {
		log.Fatal("WORKER_URL must be an HTTPS origin")
	}
	token := os.Getenv("AGENT_TOKEN")
	if len(token) < 24 {
		log.Fatal("AGENT_TOKEN must contain at least 24 characters")
	}
	api := API{URL: u.Scheme + "://" + u.Host, Token: token, AgentID: id, Client: normalClient()}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	log.Print("EdgePick agent started")
	for ctx.Err() == nil {
		pending := Result{}
		if err := loadJSON(dataPath("pending.json"), &pending); err == nil && pending.JobID != "" {
			if !api.submit(ctx, &pending) {
				if !wait(ctx, 30*time.Second) {
					break
				}
				continue
			}
		}
		var s State
		if err := api.post(ctx, "claim", map[string]string{"agentId": id}, &s); err != nil {
			log.Printf("claim failed: %v", err)
		} else if s.Job != nil {
			api.execute(ctx, s)
		}
		if !wait(ctx, 10*time.Second) {
			break
		}
	}
	log.Print("EdgePick agent stopped")
}
