export const page = String.raw`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>EdgePick · 边缘优选</title>
<style>
:root {
  --bg: #f4f6f8;
  --bg-dot: rgba(15, 23, 42, 0.06);
  --surface: #ffffff;
  --surface-subtle: #f8fafc;
  --surface-hover: #f1f5f9;
  --header-bg: rgba(255, 255, 255, 0.84);
  --border: rgba(15, 23, 42, 0.09);
  --border-strong: rgba(15, 23, 42, 0.18);
  --text: #0f172a;
  --text-secondary: #475569;
  --text-muted: #64748b;
  --accent: #0d9488;
  --accent-hover: #0f766e;
  --accent-soft: rgba(13, 148, 136, 0.10);
  --accent-border: rgba(13, 148, 136, 0.28);
  --accent-text: #0f766e;
  --success: #059669;
  --success-soft: rgba(5, 150, 105, 0.10);
  --success-text: #047857;
  --warn: #d97706;
  --warn-soft: rgba(217, 119, 6, 0.11);
  --warn-text: #b45309;
  --danger: #dc2626;
  --danger-soft: rgba(220, 38, 38, 0.09);
  --danger-border: rgba(220, 38, 38, 0.24);
  --danger-text: #b91c1c;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow: 0 1px 3px rgba(15, 23, 42, 0.05), 0 8px 24px -12px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 20px 50px -15px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(15, 23, 42, 0.06);
  --radius-sm: 8px;
  --radius: 14px;
  --radius-lg: 18px;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color-scheme: light;
}
[data-theme="dark"] {
  --bg: #0b0f14;
  --bg-dot: rgba(148, 163, 184, 0.09);
  --surface: #121821;
  --surface-subtle: #171f2b;
  --surface-hover: #1d2736;
  --header-bg: rgba(11, 15, 20, 0.82);
  --border: rgba(148, 163, 184, 0.14);
  --border-strong: rgba(148, 163, 184, 0.24);
  --text: #f1f5f9;
  --text-secondary: #cbd5e1;
  --text-muted: #94a3b8;
  --accent: #14b8a6;
  --accent-hover: #2dd4bf;
  --accent-soft: rgba(20, 184, 166, 0.15);
  --accent-border: rgba(45, 212, 191, 0.34);
  --accent-text: #5eead4;
  --success: #10b981;
  --success-soft: rgba(16, 185, 129, 0.14);
  --success-text: #34d399;
  --warn: #f59e0b;
  --warn-soft: rgba(245, 158, 11, 0.14);
  --warn-text: #fbbf24;
  --danger: #ef4444;
  --danger-soft: rgba(239, 68, 68, 0.14);
  --danger-border: rgba(248, 113, 113, 0.28);
  --danger-text: #fca5a5;
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.28);
  --shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 12px 32px -16px rgba(0, 0, 0, 0.55);
  --shadow-lg: 0 24px 60px -12px rgba(0, 0, 0, 0.7);
  color-scheme: dark;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font: 14px/1.6 var(--font-sans);
  color: var(--text);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
  min-height: 100vh;
}
[hidden] { display: none !important; }
.mono { font-family: var(--font-mono); }
.num { font-variant-numeric: tabular-nums; }
.muted { color: var(--text-muted); }

/* Topbar */
.topbar {
  position: relative;
  z-index: 30;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.topbar::before {
  content: "";
  display: block;
  height: 2.5px;
  background: linear-gradient(90deg, #0d9488 0%, #10b981 50%, #06b6d4 100%);
}
.topbar-inner {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 24px;
  height: 62px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  text-decoration: none;
  color: var(--text);
  min-width: 0;
}
.brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: linear-gradient(135deg, #0d9488 0%, #059669 100%);
  color: #fff;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 2px 10px rgba(13, 148, 136, 0.32);
}
.brand-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.brand-title h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
}
.brand-badge {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-text);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  padding: 1px 7px;
  border-radius: 999px;
  white-space: nowrap;
}
.nav-links {
  display: flex;
  align-items: center;
  gap: 4px;
}
.nav-links a {
  text-decoration: none;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  padding: 6px 11px;
  border-radius: var(--radius-sm);
  transition: background 0.15s, color 0.15s;
}
.nav-links a:hover {
  background: var(--surface-hover);
  color: var(--text);
}
.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.agent-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  white-space: nowrap;
}
.agent-pill.is-online {
  background: var(--success-soft);
  border-color: rgba(5, 150, 105, 0.25);
  color: var(--success-text);
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--text-muted);
  flex-shrink: 0;
}
.dot.success { background: var(--success); }
.dot.online {
  background: var(--success);
  box-shadow: 0 0 0 3px var(--success-soft);
  animation: pulse 2.2s ease-in-out infinite;
}
.dot.warn { background: var(--warn); }
.dot.danger { background: var(--danger); }
.dot.accent {
  background: var(--accent);
  animation: pulse 1.5s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.88); }
}

/* Main container */
main {
  max-width: 1180px;
  margin: 0 auto;
  padding: 24px 24px 56px;
}

/* Toast Notification */
#message {
  position: fixed;
  bottom: 22px;
  right: 22px;
  z-index: 60;
  max-width: min(420px, calc(100vw - 32px));
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-lg);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  animation: slideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
#message.is-success {
  border-color: rgba(5, 150, 105, 0.35);
  background: var(--surface);
}
#message.is-error {
  border-color: var(--danger-border);
  background: var(--surface);
}
.toast-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
  background: var(--accent);
}
#message.is-success .toast-dot { background: var(--success); }
#message.is-error .toast-dot { background: var(--danger); }
.toast-text { flex: 1; word-break: break-word; }
.toast-close {
  border: 0;
  background: transparent;
  color: var(--text-muted);
  padding: 2px 4px;
  margin: -2px -4px -2px 0;
  cursor: pointer;
  border-radius: 6px;
  line-height: 1;
  font-size: 16px;
}
.toast-close:hover { background: var(--surface-hover); color: var(--text); }
@keyframes slideIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Login Screen */
#login {
  max-width: 420px;
  margin: 8vh auto 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 36px 32px 32px;
  box-shadow: var(--shadow-lg);
  position: relative;
}
body.login-mode {
  background-image: radial-gradient(circle, var(--bg-dot) 1px, transparent 1px);
  background-size: 24px 24px;
}
.login-head {
  text-align: center;
  margin-bottom: 26px;
}
.login-emblem {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0d9488 0%, #059669 100%);
  color: #fff;
  display: inline-grid;
  place-items: center;
  margin-bottom: 14px;
  box-shadow: 0 8px 24px rgba(13, 148, 136, 0.3);
}
.login-head h2 {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.025em;
}
.login-head p {
  margin: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.pwd-wrap {
  position: relative;
}
.pwd-wrap input {
  padding-right: 42px;
}
.pwd-toggle {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}
.pwd-toggle:hover {
  color: var(--text);
  background: var(--surface-hover);
}
.login-submit {
  width: 100%;
  justify-content: center;
  padding: 11px 16px;
  margin-top: 6px;
  font-size: 14px;
}

/* Cards / Sections */
.stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow);
  scroll-margin-top: 78px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
}
.card-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.card-title-group h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.pill-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  padding: 2px 9px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
}

/* KPI Stats */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}
.kpi {
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.kpi-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
}
.kpi-icon {
  color: var(--text-muted);
  display: inline-flex;
  opacity: 0.85;
}
.kpi-value {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  word-break: break-word;
}
.kpi-value.is-online { color: var(--success-text); }
.kpi-value.is-active { color: var(--accent-text); }
.kpi-sub {
  font-size: 12px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  min-height: 18px;
}

/* Activity & Progress Bar */
.activity-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 11px 14px;
  border-radius: 10px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  margin-bottom: 16px;
  font-size: 13px;
}
.activity-strip.is-running {
  background: var(--accent-soft);
  border-color: var(--accent-border);
}
#progress {
  margin: 0;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  flex: 1;
  min-width: 200px;
}
.activity-strip.is-running #progress {
  color: var(--accent-text);
  font-weight: 500;
}
#estimate {
  font-size: 12px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

/* Action Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.toolbar-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.hint-line {
  margin: 14px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 12.5px;
  color: var(--text-muted);
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.hint-line svg { flex-shrink: 0; margin-top: 3px; opacity: 0.7; }

/* Buttons */
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid transparent;
  border-radius: 9px;
  padding: 8px 14px;
  font: 500 13.5px/1.25 var(--font-sans);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s, transform 0.08s, box-shadow 0.15s;
  white-space: nowrap;
  background: var(--accent);
  color: #ffffff;
  box-shadow: var(--shadow-sm);
}
button:hover:not(:disabled) {
  background: var(--accent-hover);
}
button:active:not(:disabled) {
  transform: translateY(1px);
}
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--accent-soft);
  border-color: var(--accent);
}
button.secondary {
  background: var(--surface);
  color: var(--text);
  border-color: var(--border-strong);
}
button.secondary:hover:not(:disabled) {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}
button.ghost {
  background: transparent;
  color: var(--text-secondary);
  border-color: transparent;
  box-shadow: none;
  padding: 7px 10px;
}
button.ghost:hover:not(:disabled) {
  background: var(--surface-hover);
  color: var(--text);
}
button.icon-btn {
  width: 34px;
  height: 34px;
  padding: 0;
  background: transparent;
  color: var(--text-secondary);
  border-color: var(--border);
  box-shadow: none;
}
button.icon-btn:hover:not(:disabled) {
  background: var(--surface-hover);
  color: var(--text);
}
button.danger {
  background: var(--danger-soft);
  color: var(--danger-text);
  border-color: var(--danger-border);
  box-shadow: none;
}
button.danger:hover:not(:disabled) {
  background: var(--danger);
  border-color: var(--danger);
  color: #fff;
}
button.sm {
  padding: 5px 10px;
  font-size: 12.5px;
  border-radius: 7px;
  gap: 5px;
}
button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
}

/* Domain Copy Chip */
.domain-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 5px 4px 12px;
  border-radius: 10px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  max-width: 100%;
}
.domain-chip-label {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}
#domain {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 240px;
}

/* Country Quota Chips */
#countriesStatus {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}
.quota-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 11px;
  border-radius: 9px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  transition: transform 0.14s, box-shadow 0.14s, opacity 0.14s, border-color 0.14s;
}
.quota-chip[draggable="true"] {
  cursor: grab;
  user-select: none;
  padding-left: 8px;
}
.quota-chip[draggable="true"]:hover {
  border-color: var(--accent-border);
}
.quota-chip[draggable="true"]:active {
  cursor: grabbing;
}
.quota-chip[draggable="true"]:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--accent-soft);
  border-color: var(--accent);
}
.quota-chip.is-dragging {
  opacity: 0.4;
  transform: scale(0.96);
}
.quota-chip.drop-before {
  box-shadow: -3px 0 0 var(--accent);
}
.quota-chip.drop-after {
  box-shadow: 3px 0 0 var(--accent);
}
.quota-grip {
  display: inline-flex;
  align-items: center;
  color: var(--text-muted);
  opacity: 0.55;
  flex-shrink: 0;
}
.quota-chip[draggable="true"]:hover .quota-grip {
  opacity: 0.95;
}
.quota-hint {
  font-size: 12px;
  color: var(--text-muted);
  margin-left: 2px;
}
.quota-chip.is-full {
  background: var(--success-soft);
  border-color: rgba(5, 150, 105, 0.25);
}
.quota-chip.is-short {
  background: var(--warn-soft);
  border-color: rgba(217, 119, 6, 0.26);
}
.quota-code {
  font-family: var(--font-mono);
  font-weight: 700;
  font-size: 12px;
}
.quota-ratio {
  font-weight: 600;
}
.quota-chip.is-full .quota-ratio { color: var(--success-text); }
.quota-chip.is-short .quota-ratio { color: var(--warn-text); }
.quota-miss {
  font-size: 11.5px;
  color: var(--warn-text);
  font-weight: 500;
}

/* Table */
.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}
thead th {
  text-align: left;
  padding: 10px 14px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--surface-subtle);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
thead th:last-child { text-align: right; }
tbody td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover td { background: var(--surface-subtle); }

.node-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 190px;
}
.cc-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 24px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 700;
  flex-shrink: 0;
}
.endpoint-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.endpoint-addr {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  word-break: break-all;
}
.endpoint-region {
  font-size: 11.5px;
  color: var(--text-muted);
}
.metric-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}
.badge-success { background: var(--success-soft); color: var(--success-text); }
.badge-warn { background: var(--warn-soft); color: var(--warn-text); }
.badge-danger { background: var(--danger-soft); color: var(--danger-text); }
.badge-neutral { background: var(--surface-subtle); color: var(--text-secondary); border: 1px solid var(--border); }
.badge-accent { background: var(--accent-soft); color: var(--accent-text); }
.speed-val {
  font-family: var(--font-mono);
  font-weight: 600;
  font-size: 13px;
  color: var(--text);
}
.time-stack {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.time-stack span { display: inline-flex; align-items: center; gap: 6px; }
.time-tag { color: var(--text-muted); font-size: 11.5px; }
.row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}
.empty-state {
  text-align: center;
  padding: 36px 20px;
  color: var(--text-muted);
}
.empty-state svg {
  opacity: 0.4;
  margin-bottom: 10px;
}
.empty-state p {
  margin: 0;
  font-size: 13.5px;
}
.empty-state small {
  display: block;
  margin-top: 4px;
  font-size: 12px;
}

/* Forms & Settings */
.sub-section {
  padding-top: 20px;
  margin-top: 20px;
  border-top: 1px solid var(--border);
}
.sub-section:first-child {
  padding-top: 0;
  margin-top: 0;
  border-top: 0;
}
.sub-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}
.sub-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
}
label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}
input[type="text"],
input[type="password"],
input[type="number"],
input[type="time"],
input[type="date"],
textarea,
select {
  display: block;
  width: 100%;
  margin-top: 6px;
  padding: 9px 12px;
  border: 1px solid var(--border-strong);
  border-radius: 9px;
  background: var(--surface);
  color: var(--text);
  font: 13.5px/1.5 var(--font-sans);
  transition: border-color 0.15s, box-shadow 0.15s;
}
textarea {
  min-height: 92px;
  resize: vertical;
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.6;
}
input[type="number"], input[type="time"], input[type="date"] {
  font-variant-numeric: tabular-nums;
}

/* Source Status List */
#sourceStatus {
  margin: 12px 0 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.source-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 8px 12px;
  border-radius: 9px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  font-size: 12.5px;
}
.source-url {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text);
  word-break: break-all;
}
.source-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}

/* Country Picker Grid */
#countryChoices {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 8px;
}
.country-card {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface-subtle);
  cursor: pointer;
  user-select: none;
  transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
  font-weight: 500;
  color: var(--text);
}
.country-card:hover {
  border-color: var(--border-strong);
  background: var(--surface-hover);
}
.country-card:has(input:checked) {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.country-card input[type="checkbox"] {
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: var(--accent);
  flex-shrink: 0;
  cursor: pointer;
}
.country-info {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  flex: 1;
}
.country-name {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.country-iso {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}
.country-cnt {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 1px 6px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.country-card:has(input:checked) .country-cnt {
  border-color: var(--accent-border);
  color: var(--accent-text);
}

/* Threshold 3-col fields */
#fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.field-box {
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  border-radius: 11px;
  padding: 12px 14px 14px;
}
.field-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.field-range {
  font-size: 11.5px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.input-unit {
  display: block;
  position: relative;
  margin-top: 8px;
}
.input-unit input {
  padding-right: 52px;
  margin-top: 0;
}
.unit-tag {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-muted);
  pointer-events: none;
}

/* Daily Schedule Panel */
.schedule-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px 20px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
}
.switch-row {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  margin: 0;
}
.switch-row input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 40px;
  height: 22px;
  border-radius: 999px;
  background: var(--border-strong);
  position: relative;
  cursor: pointer;
  transition: background 0.18s;
  flex-shrink: 0;
  margin: 0;
}
.switch-row input[type="checkbox"]::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
.switch-row input[type="checkbox"]:checked {
  background: var(--accent);
}
.switch-row input[type="checkbox"]:checked::after {
  transform: translateX(18px);
}
.switch-meta strong {
  display: block;
  font-size: 13.5px;
  color: var(--text);
  font-weight: 600;
}
.switch-meta span {
  font-size: 12px;
  color: var(--text-muted);
}
.time-field {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
}
.time-field span {
  font-size: 12.5px;
  color: var(--text-muted);
  white-space: nowrap;
}
.time-field input[type="time"] {
  margin: 0;
  width: 132px;
}

.form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}
.form-footer p {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-muted);
  flex: 1;
  min-width: 240px;
}

/* History Filter & Timeline */
.filter-bar {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr auto;
  gap: 10px;
  align-items: end;
  margin-bottom: 16px;
}
.filter-bar label {
  font-size: 12px;
  color: var(--text-muted);
}
.filter-bar input, .filter-bar select {
  margin-top: 5px;
}
#history {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.history-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 11px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  color: var(--text);
  text-align: left;
  box-shadow: none;
  font-weight: 400;
}
.history-item:hover:not(:disabled) {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}
.history-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
}
.history-type {
  font-weight: 600;
  font-size: 13.5px;
  color: var(--text);
}
.history-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  color: var(--text-muted);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}
.history-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

/* Detail Dialog */
dialog {
  width: min(860px, calc(100vw - 28px));
  max-height: calc(100vh - 48px);
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}
dialog[open] {
  display: flex;
  flex-direction: column;
}
dialog::backdrop {
  background: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(4px);
}
.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.dialog-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}
.dialog-body {
  padding: 20px 22px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.dialog-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 22px;
  border-top: 1px solid var(--border);
  background: var(--surface-subtle);
}
.detail-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}
.detail-kpi {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
}
.detail-kpi small {
  display: block;
  font-size: 11.5px;
  color: var(--text-muted);
  margin-bottom: 3px;
}
.detail-kpi strong {
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
}
.detail-error {
  padding: 10px 13px;
  border-radius: 10px;
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger-text);
  font-size: 13px;
  word-break: break-word;
}
.detail-sec-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  margin: 0 0 8px;
}
.diff-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.detail-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 10px;
}
.detail-card {
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  font-size: 12.5px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.detail-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.detail-card-top strong {
  word-break: break-all;
  font-size: 12.5px;
}
.detail-card-metrics {
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
details.raw-box {
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface-subtle);
  padding: 8px 12px;
}
details.raw-box summary {
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
  user-select: none;
}
details.raw-box pre {
  margin: 10px 0 2px;
  font-family: var(--font-mono);
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
  color: var(--text-secondary);
}

/* Responsive */
@media (max-width: 900px) {
  .nav-links { display: none; }
  .kpi-grid { grid-template-columns: 1fr; }
  #fields { grid-template-columns: 1fr; }
  .filter-bar { grid-template-columns: 1fr 1fr; }
  .filter-bar button { grid-column: 1 / -1; }
}
@media (max-width: 640px) {
  .topbar-inner { padding: 0 14px; height: 56px; }
  .brand-badge, .agent-pill { display: none; }
  main { padding: 14px 12px 44px; }
  .card { padding: 16px; border-radius: 12px; }
  #login { margin-top: 5vh; padding: 26px 20px; }
  .filter-bar { grid-template-columns: 1fr; }
  .toolbar { flex-direction: column; align-items: stretch; }
  .toolbar-group { width: 100%; }
  .toolbar-group button { flex: 1; }
  .domain-chip { width: 100%; justify-content: space-between; }
  #domain { max-width: 150px; }
  #countryChoices { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .history-item { flex-direction: column; align-items: flex-start; gap: 6px; }
  .history-right { width: 100%; justify-content: space-between; }
  .schedule-panel { flex-direction: column; align-items: stretch; }
  .time-field { justify-content: space-between; }
  #message { right: 12px; left: 12px; max-width: none; bottom: 14px; }
}
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="#overview">
      <span class="brand-mark" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
      </span>
      <span class="brand-title">
        <h1>EdgePick</h1>
        <span class="brand-badge">边缘优选</span>
      </span>
    </a>
    <nav id="topNav" class="nav-links" aria-label="快捷导航" hidden>
      <a href="#overview">概览</a>
      <a href="#results">当前结果</a>
      <a href="#settingsCard">优选设置</a>
      <a href="#blacklistCard">黑名单</a>
      <a href="#historyCard">历史记录</a>
    </nav>
    <div class="topbar-right">
      <div id="headerAgent" class="agent-pill" hidden><span id="headerDot" class="dot"></span><span id="headerAgentText">等待连接</span></div>
      <button id="themeToggle" type="button" class="icon-btn" title="切换浅色 / 深色主题" aria-label="切换主题">
        <svg id="themeIcon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
      </button>
      <button id="logout" type="button" class="ghost sm" hidden>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        退出登录
      </button>
    </div>
  </div>
</header>

<div id="message" role="status" hidden>
  <span class="toast-dot"></span>
  <span id="messageText" class="toast-text"></span>
  <button id="messageClose" type="button" class="toast-close" aria-label="关闭提示">&times;</button>
</div>

<main>
  <section id="login">
    <div class="login-head">
      <div class="login-emblem" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
      </div>
      <h2>登录 EdgePick</h2>
      <p>稳定保留 · 按需补位 · 边缘节点优选控制台</p>
    </div>
    <form id="loginForm">
      <label>管理密码
        <div class="pwd-wrap">
          <input id="password" type="password" autocomplete="current-password" placeholder="请输入管理密码" required>
          <span id="pwdToggle" class="pwd-toggle" role="button" tabindex="0" title="显示或隐藏密码" aria-label="显示或隐藏密码">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </span>
        </div>
      </label>
      <button class="login-submit">进入控制台</button>
    </form>
  </section>

  <div id="app" class="stack" hidden>
    <!-- Overview -->
    <section id="overview" class="card">
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label">
            <span>测速服务器</span>
            <span class="kpi-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><line x1="6" y1="7" x2="6.01" y2="7"/><line x1="6" y1="17" x2="6.01" y2="17"/></svg></span>
          </div>
          <div class="kpi-value" id="onlineWrap"><span id="onlineDot" class="dot"></span><strong id="online">等待连接</strong></div>
          <div class="kpi-sub" id="onlineSub">等待 Agent 上报心跳</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">
            <span>当前任务</span>
            <span class="kpi-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></span>
          </div>
          <div class="kpi-value" id="jobWrap"><span id="jobDot" class="dot"></span><strong id="job">暂无任务</strong></div>
          <div class="kpi-sub" id="jobSub">空闲中，可发起优选或维护</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">
            <span>结果发布时间</span>
            <span class="kpi-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span>
          </div>
          <div class="kpi-value"><strong id="published">尚未发布</strong></div>
          <div class="kpi-sub" id="publishedSub">尚无已发布快照</div>
        </div>
      </div>

      <div id="activityStrip" class="activity-strip">
        <p id="progress">等待任务记录</p>
        <small id="estimate"></small>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <button id="full" type="button">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            立即优选
          </button>
          <button id="maintain" type="button" class="secondary">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
            立即检查并补位
          </button>
          <button id="refresh" type="button" class="secondary">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            刷新状态
          </button>
        </div>
        <button id="cancel" type="button" class="danger">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          取消任务
        </button>
      </div>

      <p class="hint-line">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        <span>立即优选会重新评估候选并消耗下载流量；日常维护只检查可用性，健康 IP 长期保留。每个候选单独串行测速，避免共享带宽影响排名。</span>
      </p>
    </section>

    <!-- Current Results -->
    <section id="results" class="card">
      <div class="card-head">
        <div class="card-title-group">
          <h2>当前结果</h2>
          <span id="entryCount" class="pill-count">0 个节点</span>
        </div>
        <div class="domain-chip">
          <span class="domain-chip-label">生成器域名</span>
          <strong id="domain"></strong>
          <button id="copy" type="button" class="secondary sm">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            复制
          </button>
        </div>
      </div>

      <div id="countriesStatus"></div>

      <div id="entriesEmpty" class="empty-state" style="border:1px dashed var(--border-strong);border-radius:12px;background:var(--surface-subtle)" hidden>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
        <p>暂无已发布节点</p>
        <small>请在下方选择国家、设置最低速度并保存，然后点击「立即优选」</small>
      </div>

      <div id="entriesTableWrap" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>国家 / 节点地址</th>
              <th>延迟 / 下载速度</th>
              <th>状态 / 测量时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody id="entries"></tbody>
        </table>
      </div>
    </section>

    <!-- Settings -->
    <section id="settingsCard" class="card">
      <div class="card-head">
        <div class="card-title-group">
          <h2>优选设置</h2>
          <span id="configRev" class="pill-count">v1</span>
        </div>
      </div>

      <form id="settings">
        <div class="sub-section">
          <div class="sub-head">
            <span class="sub-title">候选来源</span>
            <button id="sourcesRefresh" type="button" class="secondary sm">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
              保存并刷新来源
            </button>
          </div>
          <label>HTTPS 来源地址，每行一个（最多 10 个）
            <textarea id="sources" placeholder="https://example.com/all.txt" required></textarea>
          </label>
          <div id="sourceStatus"></div>
        </div>

        <div class="sub-section">
          <div class="sub-head">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="sub-title">目标国家</span>
              <span id="selectedCountryCount" class="pill-count">已选 0 国</span>
            </div>
            <button id="clearCountries" type="button" class="ghost sm" hidden>清空选择</button>
          </div>
          <div id="countryChoices"></div>
        </div>

        <div class="sub-section">
          <div class="sub-head">
            <span class="sub-title">筛选门槛</span>
          </div>
          <div id="fields"></div>
        </div>

        <div class="sub-section">
          <div class="schedule-panel">
            <label class="switch-row">
              <input id="enabled" type="checkbox">
              <span class="switch-meta">
                <strong>启用每日维护</strong>
                <span>按北京时间自动检查可用性，仅替换失效节点</span>
              </span>
            </label>
            <label class="time-field">
              <span>每日时间（北京时间）</span>
              <input id="time" type="time" required>
            </label>
          </div>
        </div>

        <div class="form-footer">
          <p>保存后，取消的国家和超额节点立即移除；新增名额等待补位。最低速度仅适用于新候选，健康节点不会因变慢而自动替换。取消全部国家将清空订阅并暂停维护。</p>
          <button type="submit">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            保存设置
          </button>
        </div>
      </form>
    </section>

    <!-- Blacklist -->
    <section id="blacklistCard" class="card">
      <div class="card-head">
        <div class="card-title-group">
          <h2>IP 黑名单</h2>
          <span id="blacklistCount" class="pill-count">0 个 IP</span>
        </div>
        <button id="saveBlacklist" type="button" class="secondary sm">保存黑名单</button>
      </div>
      <label>每行一个 IP，覆盖该 IP 的所有端口。保存后立即移除命中节点，移出后可在以后重新参选。
        <textarea id="blacklist" placeholder="例如：&#10;1.1.1.1&#10;2606:4700::1111"></textarea>
      </label>
    </section>

    <!-- History -->
    <section id="historyCard" class="card">
      <div class="card-head">
        <div class="card-title-group">
          <h2>历史记录</h2>
          <span class="pill-count">最近 30 天</span>
        </div>
      </div>

      <div class="filter-bar">
        <label>日期
          <input id="historyDate" type="date">
        </label>
        <label>类型
          <select id="historyType">
            <option value="">全部类型</option>
            <option value="full">全量优选</option>
            <option value="maintain">检查补位</option>
            <option value="replace">指定替换</option>
            <option value="refreshSources">来源刷新</option>
            <option value="config">设置调整</option>
            <option value="remove">手动删除</option>
            <option value="blacklist">黑名单</option>
          </select>
        </label>
        <label>状态
          <select id="historyState">
            <option value="">全部状态</option>
            <option value="completed">完成</option>
            <option value="partial">部分完成</option>
            <option value="failed">失败</option>
            <option value="cancelled">已取消</option>
            <option value="expired">租约过期</option>
            <option value="superseded">设置已变化</option>
          </select>
        </label>
        <button id="historyRefresh" type="button" class="secondary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          查询
        </button>
      </div>

      <div id="history"></div>
      <div class="history-footer">
        <button id="historyNext" type="button" class="secondary sm">下一页</button>
      </div>
    </section>
  </div>
</main>

<dialog id="detail">
  <div class="dialog-head">
    <h2 id="detailTitle">记录详情</h2>
    <button id="closeDetailX" type="button" class="icon-btn" aria-label="关闭">&times;</button>
  </div>
  <div id="detailBody" class="dialog-body"></div>
  <div class="dialog-foot">
    <button id="detailNext" type="button" class="secondary sm">下一页节点</button>
    <button id="closeDetail" type="button" class="sm">关闭</button>
  </div>
</dialog>

<script>
const $ = id => document.getElementById(id);
let state, bounds, cursor = null, detailID, detailPage = 0, sourceSignature = '', toastTimer = null, countryOrder = [], reordering = false, activeDrag = false;

const names = {
  full: '全量优选', maintain: '检查补位', replace: '指定替换', refreshSources: '来源刷新',
  config: '设置调整', remove: '手动删除', blacklist: '黑名单',
  completed: '完成', partial: '部分完成', failed: '失败', cancelled: '已取消',
  expired: '租约过期', superseded: '设置已变化', pending: '等待服务器', running: '执行中',
  healthy: '健康', unverified: '未复核', unavailable:'不可用',passed:'初筛通过',filtered:'未达门槛',
  latency:'TCP 延迟初筛',health:'HTTPS 检查',download:'下载测速',source_check:'检查测速源'
};
const display = x => names[x] || x;
const failureText = value => {
  if(value?.startsWith('uplink_below_min_speed:'))return '出口网口的协商速率低于最低速度门槛，请先检查 WAN 网线和上游端口。'+value.slice(value.indexOf(':')+1);
  const messages={runtime_limit:'达到任务时间上限，停止继续测试',candidate_limit:'达到候选数量上限',download_budget:'达到下载流量上限',below_min_speed:'下载速度低于最低门槛',latency_limit:'TCP 延迟超过上限',tcp_connect_failed:'TCP 连接失败',speed_sample_insufficient:'有效下载样本不足'};
  return messages[value]||value;
};
const regions = new Intl.DisplayNames(['zh-CN'], { type: 'region' });
const regionName = code => { try { return regions.of(code) || code; } catch { return code; } };

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== undefined && c !== null && c !== false) node.append(c);
  return node;
}

function stateTone(st) {
  if (st === 'completed' || st === 'healthy' || st==='passed') return 'success';
  if (st === 'partial' || st === 'unverified' || st === 'pending' || st==='filtered') return 'warn';
  if (st === 'failed' || st === 'expired') return 'danger';
  if (st === 'running') return 'accent';
  return 'neutral';
}

/* Theme */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('edgepick-theme', theme); } catch {}
  $('themeIcon').innerHTML = theme === 'dark'
    ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
    : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
}
(() => {
  let saved = 'light';
  try { saved = localStorage.getItem('edgepick-theme') || 'light'; } catch {}
  applyTheme(saved === 'dark' ? 'dark' : 'light');
})();
$('themeToggle').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

/* Toast */
function msg(text, type = 'info') {
  clearTimeout(toastTimer);
  const box = $('message');
  box.className = type === 'error' ? 'is-error' : type === 'success' ? 'is-success' : '';
  $('messageText').textContent = text;
  box.hidden = false;
  if (type !== 'error') toastTimer = setTimeout(() => { box.hidden = true; }, 4200);
}
$('messageClose').onclick = () => { clearTimeout(toastTimer); $('message').hidden = true; };

/* Password visibility toggle */
function togglePwd() {
  const input = $('password');
  input.type = input.type === 'password' ? 'text' : 'password';
}
$('pwdToggle').onclick = togglePwd;
$('pwdToggle').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); togglePwd(); } };

function setAuthUI(authed) {
  $('app').hidden = !authed;
  $('login').hidden = authed;
  $('logout').hidden = !authed;
  $('topNav').hidden = !authed;
  $('headerAgent').hidden = !authed;
  document.body.classList.toggle('login-mode', !authed);
}

async function api(path, body, method) {
  const r = await fetch('/api/' + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await r.json();
  if (!r.ok) {
    if (r.status === 401) setAuthUI(false);
    throw Error(data.error || '请求失败');
  }
  return data;
}

function safeRun(fn) {
  return async e => {
    if (e) e.preventDefault();
    try { await fn(e); }
    catch (err) { msg(err.message, 'error'); }
  };
}

function date(x) {
  if (!x) return '暂无';
  return new Date(x).toLocaleString('zh-CN', {
    timeZone: state?.config.schedule.timezone || 'Asia/Shanghai',
    hour12: false
  });
}

const params = [
  ['perCountry', '每国数量', '个'],
  ['minSpeedMbps', '最低速度', 'Mbps'],
  ['maxLatencyMs', '延迟上限', 'ms']
];

function updateCountryCount() {
  const n = $('countryChoices').querySelectorAll('input:checked').length;
  $('selectedCountryCount').textContent = '已选 ' + n + ' 国';
  $('clearCountries').hidden = n === 0;
}

function choices(selected = state.config.countries) {
  const counts = state.sources?.countries || {};
  const codes = [...new Set([...Object.keys(counts), ...selected])].sort();
  const box = $('countryChoices');
  box.replaceChildren();
  if (!codes.length) {
    box.append(el('div', { className: 'muted', text: '刷新来源后将自动显示可选国家。', style: 'grid-column:1/-1;font-size:13px;padding:6px 0' }));
    updateCountryCount();
    return;
  }
  for (const code of codes) {
    const check = el('input', { type: 'checkbox', value: code });
    check.checked = selected.includes(code);
    check.addEventListener('change', () => {
      if (check.checked) {
        if (!countryOrder.includes(code)) countryOrder.push(code);
      } else {
        countryOrder = countryOrder.filter(x => x !== code);
      }
      updateCountryCount();
    });
    const card = el('label', { className: 'country-card' },
      check,
      el('span', { className: 'country-info' },
        el('span', { className: 'country-name', text: regionName(code) }),
        el('span', { className: 'country-iso', text: code })
      ),
      el('span', { className: 'country-cnt', text: String(counts[code] || 0) })
    );
    box.append(card);
  }
  updateCountryCount();
}

$('clearCountries').onclick = () => {
  $('countryChoices').querySelectorAll('input:checked').forEach(i => { i.checked = false; });
  countryOrder = [];
  updateCountryCount();
};

function fill() {
  const c = state.config;
  countryOrder = [...c.countries];
  $('sources').value = c.sources.join('\n');
  $('fields').replaceChildren();
  for (const [id, title, unit] of params) {
    const [min, max] = bounds[id];
    const input = el('input', {
      id,
      type: 'number',
      min,
      max,
      step: ['minSpeedMbps', 'maxLatencyMs', 'speedTolerancePercent'].includes(id) ? 'any' : '1',
      required: id !== 'minSpeedMbps',
      placeholder: id === 'minSpeedMbps' ? '留空表示未设置' : ''
    });
    input.value = (id in c ? c[id] : c.limits[id]) ?? '';
    const box = el('div', { className: 'field-box' },
      el('label', {},
        el('span', { className: 'field-head' },
          el('span', { text: title }),
          el('span', { className: 'field-range', text: min + '～' + max })
        ),
        el('div', { className: 'input-unit' },
          input,
          el('span', { className: 'unit-tag', text: unit })
        )
      )
    );
    $('fields').append(box);
  }
  $('time').value = c.schedule.time;
  $('enabled').checked = c.schedule.enabled;
  $('blacklist').value = state.blacklist.join('\n');
  $('blacklistCount').textContent = state.blacklist.length + ' 个 IP';
  choices();
}

function config() {
  const c = { configRevision: state.config.configRevision };
  c.sources = $('sources').value.split(/\n/).map(x => x.trim()).filter(Boolean);
  const checked = new Set([...$('countryChoices').querySelectorAll('input:checked')].map(x => x.value));
  c.countries = [...countryOrder.filter(x => checked.has(x)), ...[...checked].filter(x => !countryOrder.includes(x))];
  for (const [id] of params) {
    const v = $(id).value === '' ? null : Number($(id).value);
    c[id] = v;
  }
  c.schedule = { enabled: $('enabled').checked, time: $('time').value };
  return c;
}

function moveCountry(arr, fromCode, toCode, after) {
  if (!fromCode || !toCode || fromCode === toCode) return null;
  const next = arr.filter(x => x !== fromCode);
  let idx = next.indexOf(toCode);
  if (idx < 0) return null;
  if (after) idx++;
  next.splice(idx, 0, fromCode);
  return next.every((v, i) => v === arr[i]) ? null : next;
}

async function reorderCountries(nextOrder) {
  if (!nextOrder || reordering) return;
  if (state.job) {
    msg('当前有任务执行中，请等待完成或取消后再调整排序', 'error');
    return;
  }
  reordering = true;
  const prevConfig = state.config;
  const orderMap = new Map(nextOrder.map((code, i) => [code, i]));
  countryOrder = [...nextOrder];
  state.config = { ...state.config, countries: nextOrder };
  state.snapshot.entries = [...(state.snapshot.entries || [])].sort(
    (a, b) => (orderMap.get(a.country) ?? 999) - (orderMap.get(b.country) ?? 999)
  );
  const prevCS = state.snapshot.countryStatus || {};
  state.snapshot.countryStatus = Object.fromEntries(nextOrder.filter(k => k in prevCS).map(k => [k, prevCS[k]]));
  renderCountriesStatus();
  renderEntries();
  try {
    await api('config', { ...prevConfig, countries: nextOrder }, 'PUT');
    await load();
    msg('国家排序已保存并同步至订阅', 'success');
  } catch (err) {
    await load(true).catch(() => {});
    msg(err.message, 'error');
  } finally {
    reordering = false;
  }
}

function renderCountriesStatus() {
  const cs = state.snapshot.countryStatus || {};
  const csBox = $('countriesStatus');
  csBox.replaceChildren();
  const csEntries = Object.entries(cs);
  if (!csEntries.length) {
    csBox.append(el('span', { className: 'muted', text: '尚未选择目标国家', style: 'font-size:13px' }));
    return;
  }
  const canDrag = csEntries.length > 1;
  let dragCode = null, touchDragging = false, touchTarget = null, touchAfter = false, touchStartX = 0, touchStartY = 0;

  const clearIndicators = () => {
    csBox.querySelectorAll('.quota-chip').forEach(c => c.classList.remove('drop-before', 'drop-after', 'is-dragging'));
  };

  for (const [k, v] of csEntries) {
    const full = v.missing === 0;
    const grip = canDrag ? el('span', { className: 'quota-grip', 'aria-hidden': 'true' }) : null;
    if (grip) grip.innerHTML = '<svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor"><circle cx="3" cy="3" r="1.15"/><circle cx="7" cy="3" r="1.15"/><circle cx="3" cy="7" r="1.15"/><circle cx="7" cy="7" r="1.15"/><circle cx="3" cy="11" r="1.15"/><circle cx="7" cy="11" r="1.15"/></svg>';

    const chip = el('div', {
      className: 'quota-chip ' + (full ? 'is-full' : 'is-short'),
      'data-code': k,
      draggable: canDrag ? 'true' : undefined,
      tabindex: canDrag ? '0' : undefined,
      title: canDrag ? '拖动或按 ← / → 键调整下发顺序' : undefined
    },
      grip,
      el('span', { className: 'quota-code', text: k }),
      el('span', { text: regionName(k) }),
      el('span', { className: 'quota-ratio', text: v.available + '/' + v.target }),
      !full ? el('span', { className: 'quota-miss', text: '缺 ' + v.missing }) : null
    );

    if (canDrag) {
      chip.addEventListener('dragstart', e => {
        dragCode = k;
        activeDrag = true;
        chip.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', k); } catch {}
      });
      chip.addEventListener('dragover', e => {
        if (!dragCode || dragCode === k) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const rect = chip.getBoundingClientRect();
        const after = e.clientX >= rect.left + rect.width / 2;
        chip.classList.toggle('drop-before', !after);
        chip.classList.toggle('drop-after', after);
      });
      chip.addEventListener('dragleave', () => {
        chip.classList.remove('drop-before', 'drop-after');
      });
      chip.addEventListener('drop', e => {
        e.preventDefault();
        const from = dragCode || e.dataTransfer.getData('text/plain');
        const rect = chip.getBoundingClientRect();
        const after = e.clientX >= rect.left + rect.width / 2;
        clearIndicators();
        dragCode = null;
        activeDrag = false;
        const next = moveCountry(state.config.countries, from, k, after);
        if (next) reorderCountries(next);
      });
      chip.addEventListener('dragend', () => {
        dragCode = null;
        activeDrag = false;
        clearIndicators();
      });
      chip.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const list = [...state.config.countries];
        const idx = list.indexOf(k);
        const target = e.key === 'ArrowLeft' ? idx - 1 : idx + 1;
        if (idx < 0 || target < 0 || target >= list.length) return;
        [list[idx], list[target]] = [list[target], list[idx]];
        reorderCountries(list).then(() => {
          csBox.querySelector('.quota-chip[data-code="' + k + '"]')?.focus();
        });
      });
      chip.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) return;
        dragCode = k;
        touchDragging = false;
        touchTarget = null;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      chip.addEventListener('touchmove', e => {
        if (dragCode !== k || e.touches.length !== 1) return;
        const t = e.touches[0];
        if (!touchDragging) {
          if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) < 8) return;
          touchDragging = true;
          activeDrag = true;
          chip.classList.add('is-dragging');
        }
        e.preventDefault();
        const hit = document.elementFromPoint(t.clientX, t.clientY)?.closest?.('.quota-chip[data-code]');
        csBox.querySelectorAll('.quota-chip').forEach(c => c.classList.remove('drop-before', 'drop-after'));
        if (hit && hit.dataset.code && hit.dataset.code !== k) {
          const rect = hit.getBoundingClientRect();
          touchAfter = t.clientX >= rect.left + rect.width / 2;
          touchTarget = hit.dataset.code;
          hit.classList.toggle('drop-before', !touchAfter);
          hit.classList.toggle('drop-after', touchAfter);
        } else {
          touchTarget = null;
        }
      }, { passive: false });
      const finishTouch = () => {
        if (dragCode !== k) return;
        const from = dragCode, to = touchTarget, after = touchAfter, wasDrag = touchDragging;
        dragCode = null;
        touchDragging = false;
        activeDrag = false;
        touchTarget = null;
        clearIndicators();
        if (wasDrag && to) {
          const next = moveCountry(state.config.countries, from, to, after);
          if (next) reorderCountries(next);
        }
      };
      chip.addEventListener('touchend', finishTouch);
      chip.addEventListener('touchcancel', finishTouch);
    }

    csBox.append(chip);
  }
  if (canDrag) {
    csBox.append(el('span', { className: 'quota-hint', text: '拖拽可调整下发顺序' }));
  }
}

function renderSources() {
  const box = $('sourceStatus');
  box.replaceChildren();
  if (!state.sources?.sources?.length) {
    box.append(el('div', { className: 'muted', text: '尚无来源统计，请点击「保存并刷新来源」。', style: 'font-size:12.5px' }));
    return;
  }
  for (const s of state.sources.sources) {
    const tone = s.error ? 'danger' : s.cached ? 'warn' : 'success';
    const label = s.cached ? '使用缓存' : s.error ? '读取失败' : '已更新';
    const row = el('div', { className: 'source-row' },
      el('span', { className: 'source-url', text: s.url }),
      el('div', { className: 'source-meta' },
        el('span', { className: 'badge badge-' + tone, text: label }),
        el('span', { text: s.count + ' 个候选' }),
        el('span', { text: date(s.at) }),
        s.error ? el('span', { className: 'badge badge-danger', text: s.error }) : null
      )
    );
    box.append(row);
  }
}

function renderEntries() {
  const tbody = $('entries');
  tbody.replaceChildren();
  const entries = state.snapshot.entries || [];
  $('entryCount').textContent = entries.length + ' 个节点';
  $('entriesEmpty').hidden = entries.length > 0;
  $('entriesTableWrap').hidden = entries.length === 0;
  if (!entries.length) return;
  for (const e of entries) {
    const endpoint = (e.ip.includes(':') ? '[' + e.ip + ']' : e.ip) + ':' + e.port;
    const latTone = e.latencyMs <= 120 ? 'success' : e.latencyMs <= 240 ? 'warn' : 'danger';
    const tr = el('tr', {},
      el('td', {},
        el('div', { className: 'node-cell' },
          el('span', { className: 'cc-badge', text: e.country }),
          el('div', { className: 'endpoint-wrap' },
            el('span', { className: 'endpoint-addr', text: endpoint }),
            el('span', { className: 'endpoint-region', text: regionName(e.country) })
          )
        )
      ),
      el('td', {},
        el('div', { className: 'metric-cell' },
          el('span', { className: 'badge badge-' + latTone, text: e.latencyMs.toFixed(1) + ' ms' }),
          el('span', { className: 'speed-val', text: e.speedMbps.toFixed(2) + ' Mbps' })
        )
      ),
      el('td', {},
        el('div', { className: 'time-stack' },
          el('span', {},
            el('span', { className: 'badge badge-' + stateTone(e.status), text: display(e.status) }),
            el('span', { text: date(e.checkedAt) })
          ),
          el('span', {},
            el('span', { className: 'time-tag', text: '测速' }),
            el('span', { text: date(e.speedTestedAt) })
          )
        )
      ),
      el('td', { style: 'text-align:right' },
        el('div', { className: 'row-actions' },
          el('button', {
            type: 'button', className: 'secondary sm', text: '替换',
            onClick: safeRun(async () => {
              await api('jobs', { type: 'replace', target: e, snapshotVersion: state.snapshot.snapshotVersion });
              msg('已提交替换任务', 'success');
              await load(true);
            })
          }),
          el('button', {
            type: 'button', className: 'secondary sm', text: '删除',
            onClick: safeRun(async () => {
              if (!confirm('删除此地址端口？')) return;
              await api('entries/remove', { ...e, configRevision: state.config.configRevision, snapshotVersion: state.snapshot.snapshotVersion });
              msg('节点已删除', 'success');
              await load(true);
            })
          }),
          el('button', {
            type: 'button', className: 'danger sm', text: '拉黑',
            onClick: safeRun(async () => {
              if (!confirm('拉黑 ' + e.ip + ' 的所有端口？')) return;
              await api('blacklist', { configRevision: state.config.configRevision, ips: [...state.blacklist, e.ip] }, 'PUT');
              msg('已将 ' + e.ip + ' 加入黑名单', 'success');
              await load(true);
            })
          })
        )
      )
    );
    tbody.append(tr);
  }
}

async function load(edit = false) {
  state = await api('status');
  bounds = state.bounds;
  setAuthUI(true);
  $('domain').textContent = location.host;
  $('configRev').textContent = '配置 v' + state.config.configRevision;

  const isOnline = !!(state.lastContact && Date.now() - Date.parse(state.lastContact) < 90000);
  $('online').textContent = isOnline ? '在线' : '等待连接';
  $('onlineWrap').className = 'kpi-value' + (isOnline ? ' is-online' : '');
  $('onlineDot').className = 'dot' + (isOnline ? ' online' : '');
  $('onlineSub').textContent = state.lastContact ? '最后心跳 ' + date(state.lastContact) : '等待测速服务器连接';
  $('headerAgent').className = 'agent-pill' + (isOnline ? ' is-online' : '');
  $('headerDot').className = 'dot' + (isOnline ? ' online' : '');
  $('headerAgentText').textContent = isOnline ? '服务器在线' : '等待连接';

  const hasJob = !!state.job;
  $('job').textContent = hasJob ? display(state.job.type) + ' · ' + display(state.job.state) : '暂无任务';
  $('jobWrap').className = 'kpi-value' + (hasJob ? ' is-active' : '');
  $('jobDot').className = 'dot' + (hasJob ? ' accent' : '');
  $('jobSub').textContent = state.job?.progress
    ? state.job.progress.phase + ' · 已处理 ' + state.job.progress.processed
    : hasJob ? '任务已派发，等待进度回报' : '空闲中，可随时发起优选或维护';

  $('published').textContent = state.snapshot.publishedAt ? date(state.snapshot.publishedAt) : '尚未发布';
  $('publishedSub').textContent = state.snapshot.publishedAt
    ? '快照 v' + state.snapshot.snapshotVersion + ' · 共 ' + state.snapshot.entries.length + ' 个节点'
    : '完成优选后将自动生成订阅';

  $('cancel').disabled = !hasJob;
  $('activityStrip').className = 'activity-strip' + (hasJob ? ' is-running' : '');

  const parts = [];
  if (state.job?.progress) parts.push('当前进度：' + state.job.progress.phase + ' · 已处理 ' + state.job.progress.processed);
  if (state.latestSummary) {
    const r = state.latestSummary;
    parts.push('最近一轮：' + display(r.type) + ' · ' + display(r.state) + ' · ' + date(r.finishedAt)
      + (r.error ? ' · ' + r.error : '')
      + (r.downloadBytes != null ? ' · 下载 ' + (r.downloadBytes / 1e6).toFixed(2) + ' MB' : ''));
  }
  $('progress').textContent = parts.join(' ｜ ') || '尚无近期执行记录';

  const n = Object.values(state.sources?.countries || {}).reduce((a, b) => a + b, 0);
  $('estimate').textContent = '来源候选约 ' + n + ' 个';

  renderCountriesStatus();
  renderEntries();
  renderSources();
  $('blacklistCount').textContent = state.blacklist.length + ' 个 IP';

  const signature = JSON.stringify(state.sources?.countries || {});
  if (edit) fill();
  else if (signature !== sourceSignature) {
    const inputs = $('countryChoices').querySelectorAll('input');
    choices(inputs.length ? [...inputs].filter(x => x.checked).map(x => x.value) : state.config.countries);
  }
  sourceSignature = signature;
}

async function save() {
  const c = await api('config', config(), 'PUT');
  state.config = c;
  msg('设置已保存', 'success');
}

$('loginForm').onsubmit = safeRun(async () => {
  await api('login', { password: $('password').value });
  $('password').value = '';
  await load(true);
  if (!state.sources && !state.job) await api('jobs', { type: 'refreshSources' });
  await load();
  await history();
});

$('logout').onclick = safeRun(async () => {
  await api('logout', {});
  location.reload();
});

$('settings').onsubmit = safeRun(async () => {
  await save();
  await load(true);
});

$('sourcesRefresh').onclick = safeRun(async () => {
  if (state.job) throw Error('已有任务，请等待或取消');
  const c = { ...state.config, sources: $('sources').value.split(/\n/).map(x => x.trim()).filter(Boolean) };
  await api('config', c, 'PUT');
  await api('jobs', { type: 'refreshSources' });
  msg('来源刷新任务已提交', 'success');
  await load(true);
});

for (const type of ['full', 'maintain']) {
  $(type).onclick = safeRun(async () => {
    if (state.job) throw Error('已有任务，请等待或取消');
    if (type === 'full' && !confirm('重新评估候选将产生下载流量，继续？')) return;
    await save();
    await api('jobs', { type });
    msg(display(type) + '任务已启动', 'success');
    await load(true);
  });
}

$('refresh').onclick = safeRun(async () => {
  await load(true);
  msg('状态已刷新', 'success');
});

$('cancel').onclick = safeRun(async () => {
  if (!confirm('取消当前任务并保留订阅？')) return;
  await api('jobs/cancel', { jobId: state.job.id });
  msg('任务已取消', 'success');
  await load();
});

$('saveBlacklist').onclick = safeRun(async () => {
  await api('blacklist', {
    configRevision: state.config.configRevision,
    ips: $('blacklist').value.split(/\n/).map(x => x.trim()).filter(Boolean)
  }, 'PUT');
  msg('黑名单已保存', 'success');
  await load(true);
});

$('copy').onclick = safeRun(async () => {
  await navigator.clipboard.writeText(location.host);
  msg('已复制生成器域名：' + location.host, 'success');
});

async function history(next = false) {
  const q = new URLSearchParams({
    date: $('historyDate').value,
    type: $('historyType').value,
    state: $('historyState').value
  });
  if (next && cursor) q.set('cursor', cursor);
  const r = await api('history?' + q);
  cursor = r.cursor;
  $('historyNext').disabled = !cursor;
  const box = $('history');
  box.replaceChildren();
  if (!r.records.length) {
    box.append(el('div', { className: 'empty-state', style: 'padding:26px 16px' },
      el('p', { text: '暂无匹配的历史记录' })
    ));
    return;
  }
  for (const row of r.records) {
    const tone = stateTone(row.state);
    const btn = el('button', {
      type: 'button',
      className: 'history-item',
      onClick: safeRun(async () => {
        detailID = row.id;
        detailPage = 0;
        await detail();
        $('detail').showModal();
      })
    },
      el('div', { className: 'history-left' },
        el('span', { className: 'dot ' + (tone === 'neutral' ? '' : tone) }),
        el('span', { className: 'history-type', text: display(row.type) }),
        el('span', { className: 'badge badge-' + tone, text: display(row.state) }),
        el('span', { className: 'badge ' + (row.published ? 'badge-accent' : 'badge-neutral'), text: row.published ? '已发布' : '未发布' })
      ),
      el('div', { className: 'history-right' },
        el('span', { text: date(row.at) }),
        el('span', { text: '详情 ›', style: 'font-weight:500' })
      )
    );
    box.append(btn);
  }
}

async function detail() {
  const r = await api('history/' + encodeURIComponent(detailID) + '?page=' + detailPage);
  $('detailTitle').textContent = display(r.type) + ' · ' + display(r.state);
  const body = $('detailBody');
  body.replaceChildren();

  body.append(el('div', { className: 'detail-kpis' },
    el('div', { className: 'detail-kpi' },
      el('small', { text: '执行状态' }),
      el('span', { className: 'badge badge-' + stateTone(r.state), text: display(r.state) })
    ),
    el('div', { className: 'detail-kpi' },
      el('small', { text: '发布结果' }),
      el('strong', { text: r.published ? '已发布 v' + r.snapshotVersion : '未发布' })
    ),
    el('div', { className: 'detail-kpi' },
      el('small', { text: '测速下载流量' }),
      el('strong', { text: r.downloadBytes === null ? '未知' : ((r.downloadBytes || 0) / 1e6).toFixed(2) + ' MB' })
    ),
    el('div', { className: 'detail-kpi' },
      el('small', { text: '时间范围' }),
      el('strong', { text: date(r.startedAt || r.at) + ' → ' + date(r.finishedAt || r.at) })
    )
  ));

  if (r.error) body.append(el('div', { className: 'detail-error', text: failureText(r.error) }));
  if(r.criteria)body.append(el('p',{className:'muted',text:'本轮门槛：最低 '+r.criteria.minSpeedMbps+' Mbps，延迟上限 '+r.criteria.maxLatencyMs+' ms'}));

  const evaluated=Object.hasOwn(r,'evaluatedCountryStatus')?r.evaluatedCountryStatus:r.published?r.countryStatus:null;
  const resultGroups=[['本轮结果',evaluated]];
  if(!r.published&&r.type!=='refreshSources'){
    body.append(el('p',{className:'muted',text:evaluated?'本轮结果未发布，订阅继续使用之前的节点。':'此记录没有保存可用的本轮结果统计，下方保留的订阅数量不代表本轮测试达标。'}));
    resultGroups.push(['任务结束时保留的订阅',r.publishedCountryStatus||r.countryStatus]);
  }
  for(const [title,counts] of resultGroups) {
    const csEntries=Object.entries(counts||{});if(!csEntries.length)continue;
    const wrap = el('div', {}, el('div', { className: 'detail-sec-title', text: title }));
    const chips = el('div', { className: 'diff-list' });
    for (const [country, v] of csEntries) {
      chips.append(el('span', {
        className: 'badge ' + (v.missing === 0 ? 'badge-success' : 'badge-warn'),
        text: country + ' ' + v.available + '/' + v.target + (v.missing ? ' · 缺 ' + v.missing : '')
      }));
    }
    wrap.append(chips);
    body.append(wrap);
  }

  if (r.changes?.length) {
    const wrap = el('div', {}, el('div', { className: 'detail-sec-title', text: '节点变动 (' + r.changes.length + ')' }));
    const list = el('div', { className: 'diff-list' });
    for (const e of r.changes) {
      const removed = e.change === 'removed';
      list.append(el('span', {
        className: 'badge mono ' + (removed ? 'badge-danger' : 'badge-success'),
        text: (removed ? '- 移除 ' : '+ 新增 ') + e.country + ' ' + e.ip + ':' + e.port
      }));
    }
    wrap.append(list);
    body.append(wrap);
  }

  if (r.details?.length) {
    const wrap = el('div', {}, el('div', { className: 'detail-sec-title', text: '测量明细（第 ' + (detailPage + 1) + ' 页，共 ' + r.detailCount + ' 条）' }));
    const cards = el('div', { className: 'detail-cards' });
    for (const e of r.details) {
      const addr = (e.country ? e.country + ' ' : '') + (e.ip || '') + (e.port ? ':' + e.port : '');
      const speedText = e.speedMeasured
        ? '本轮测速 ' + Number(e.speedMbps).toFixed(2) + ' Mbps'
        : e.error==='below_min_speed'?'已测速，但旧记录没有保存实测速度':'本轮未测速' + (e.speedMbps != null ? ' · 历史 ' + Number(e.speedMbps).toFixed(2) + ' Mbps' : '');
      cards.append(el('div', { className: 'detail-card' },
        el('div', { className: 'detail-card-top' },
          el('strong', { className: 'mono', text: addr || '—' }),
          el('span', { className: 'badge badge-' + stateTone(e.status), text: e.phase==='latency'&&e.status==='healthy'?'初筛通过':display(e.status || e.change || '') })
        ),
        el('div', { className: 'detail-card-metrics', text: [display(e.phase), e.latencyMs == null ? '延迟未测得' : '延迟 ' + Number(e.latencyMs).toFixed(1) + ' ms', speedText].filter(Boolean).join(' · ') }),
        e.speedTestedAt ? el('div', { className: 'muted', style: 'font-size:11.5px', text: '测速时间 ' + date(e.speedTestedAt) }) : null,
        e.error ? el('div', { style: 'color:var(--danger-text);font-size:12px', text: failureText(e.error) }) : null
      ));
    }
    wrap.append(cards);
    body.append(wrap);
  }

  if (r.sources) {
    body.append(el('details', { className: 'raw-box' },
      el('summary', { text: '查看原始来源统计 JSON' }),
      el('pre', { text: JSON.stringify(r.sources, null, 2) })
    ));
  }

  $('detailNext').disabled = (detailPage + 1) * 50 >= r.detailCount;
}

$('detailNext').onclick = safeRun(async () => { detailPage++; await detail(); });
$('closeDetail').onclick = () => $('detail').close();
$('closeDetailX').onclick = () => $('detail').close();
$('detail').addEventListener('click', e => { if (e.target === $('detail')) $('detail').close(); });
$('historyRefresh').onclick = safeRun(() => history());
$('historyNext').onclick = safeRun(() => history(true));

(async () => {
  try {
    await load(true);
    if (!state.sources && !state.job) await api('jobs', { type: 'refreshSources' });
    await history();
  } catch (e) {
    setAuthUI(false);
    if (e.message !== '请先登录') msg(e.message, 'error');
  }
})();

setInterval(() => {
  if (!$('app').hidden && !activeDrag && !reordering) load().catch(e => msg(e.message, 'error'));
}, 10000);
</script>
</body>
</html>`;
