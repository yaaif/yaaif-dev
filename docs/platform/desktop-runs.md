---
title: "Desktop Runs, workers, and session correlation"
---

# Desktop Runs, workers, and session correlation

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Desktop Runs` (`/admin/desktop-runs`). Fleet health is on `Workers` (`/admin/workers`). How desktop sits next to MCP and chat: [Architecture](./architecture.md). Stack internals: [Desktop Runtime Stack](./desktop-runtime-stack.md). Session-layer correlation: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

This is the Admin UI how-to for **watching the desktop queue**, **opening a run for payload and progress**, and **jumping to the related LLM session**. You need `api.desktop_workers.read` to open the catalog. **Queue Run**, **Re-trigger**, **Reset to queued**, and **Cancel run** need `api.desktop_workers.write`.

Same incidents from Cursor, Codex, or Claude Code (read-only): [Manage operations from an AI IDE](./operate-from-ide.md).

Screenshots below are from an **example tenant**. Skill ids, agent names, and worker labels on the cards are sample traffic, not platform defaults.

The Admin UI tab is labeled **YAA\F Thrid Eye** (product spelling). This page uses **Third Eye** in prose.

The sidebar item is **Desktop Runs** · *Desktop run operations*. The page id in the product is `desktop-agents`; the route is `/admin/desktop-runs` (not `/admin/desktop-agents`).

## What each surface is for

| Surface | Who uses it | What it is |
| --- | --- | --- |
| `Workers` (`/admin/workers`) | Operator | Desktop (and ambient) fleet: heartbeat, block/unblock, skill mappings |
| `Desktop Runs` (`/admin/desktop-runs`) | Operator | Queue, lease, status, per-run payload / progress / logs |
| `Desktop Runs` (`/admin/desktop-runs`) → **Session diagnostics** | Operator | Opens the linked row on `LLM Sessions` (`/admin/llm-sessions`) |
| `LLM Sessions` (`/admin/llm-sessions`) kind **Desktop** | Operator | Transcript + Third Eye for the same work |
| Desktop app / daemon | Operator on the machine | Register the worker; local enqueue |

Do not start an incident from a worker SQLite file. Filter the queue, open the row, then **Overview** → **Progress** → **Logs**. Confirm the worker is online on `Workers` (`/admin/workers`) if status stays **Queued**.

---

## 1) Open the catalog

Open `Desktop Runs` (`/admin/desktop-runs`). The page hero title is **Desktop Runs**.

### Header

| Control | Meaning |
| --- | --- |
| **Live table** / **Updating…** | Auto-refresh is running |
| **Queue Run** | Enqueues a new run. Do not click it from this how-to |

### Tiles

| Tile | What it counts |
| --- | --- |
| **Tenant Total** or **Matching** | All runs, or the current filter match count |
| **Visible Rows** | Rows on this page |
| **Active** | Queued, leased, or running |
| **Completed** | Execution succeeded (current page window) |
| **Failed** | Requires investigation (current page window) |

### Filters

| Filter | Placeholder / options |
| --- | --- |
| **Search** | *Run ID, session, skill…* |
| **Status** | All status · Queued · Leased · Running · Completed · Failed · Canceled |
| **Skill** | *All skill IDs* |
| **Agent** | *All agents* |
| **Worker** | *All workers* |
| **Diagnostics visibility** | **Hide** (default) · **Show** · **Diagnostics only** |

Status options that have no rows in this tenant may be omitted from the dropdown.

**Clear Filters** / **Reset all** drops chips. Footer: *Showing the latest desktop runs for this tenant*.

Toolbar: **Refresh**.

### Table columns

| Column | What it shows |
| --- | --- |
| **Run** | Short id, ref, kind badges (**Skill run** / **Diagnostics** / **MCP**), **worker assigned** / **worker pending** |
| **Status** | Queued · Leased · Running · Completed · Failed · Canceled |
| **Skill** | Skill id |
| **Agent / Worker** | Desktop agent name, worker display name, worker id |
| **Timing** | Started, duration |
| **Actions** | Copy · **Re-trigger** · **Reset to queued** · **Cancel run** |

**Re-trigger**, **Reset to queued**, and **Cancel run** mutate a live run. Do not click them from documentation capture.

**Example:** this tenant’s unfiltered catalog is thousands of rows, mostly completed skill runs. Filter **Failed** or a specific **Worker** when you are debugging, not **All status** + page 1.

---

## 2) Open the run panel

Click the **table row**.

The URL becomes shareable when you deep-link:

`/admin/desktop-runs?run_id={run_id}`

`?run_id=` opens the panel after load. The query may drop from the address bar; the panel stays open.

Panel header: skill id, full run id, **Skill** / **Agent** / **Worker** / **Lease** shortcuts, **Session diagnostics**.

---

## 3) Read Overview

Default tab is **Overview**.

| Field | Meaning |
| --- | --- |
| **Status** / **Duration** | Current state and start-to-finish time |
| **Payload Keys** / **Result Keys** | Top-level JSON size |
| **Result** | Short worker result (when the run completed) |
| **Run / Skill / Agent / Worker / Session ID** | Copyable identifiers |
| **Started** / **Finished** / **Lease expires** | Timing and lease |

**Data** is the full payload and result JSON. Use it after Overview, not first.

If **Worker** is empty and status is **Queued**, the control plane has not leased a heartbeat. Open `Workers` (`/admin/workers`).

---

## 4) Read Progress

Open **Progress**. Sub-tabs: **Visual** · **JSON**.

| Control | Meaning |
| --- | --- |
| **Live progress** | Run status plus last update from the worker |
| **Elapsed** / **Events** / **Idle** / **Steps** | Timeline counters |
| **Turns** / **Tool calls** / **Tokens** / **Errors** | Conversation and tool mix |
| **Event mix** | Skill tool flow, agent memory, LLM context, and similar buckets |
| **Tracked steps** | Expand **Details** on a step without mutating the run |

A completed run with **Errors 0** and tool-flow events is healthy. A failed run with idle time and no lease usually never reached the worker.

---

## 5) Read Logs

Open **Logs**. These are desktop-worker and MCP tool lines relayed to telemetry-service.

Filter **info** / **warn** / **error**. Paths and host names on the lines are the worker machine, not the Admin UI host.

---

## 6) Open Third Eye or Session diagnostics

Open **YAA\F Thrid Eye** on the run, or click **Session diagnostics** to jump to `LLM Sessions` (`/admin/llm-sessions`).

Use Third Eye when you need Channel → Agent → Skills → Tools on one request id (desktop A2A hops). **Consent required** still hides LLM payloads until the **session owner** grants `Approvals` (`/admin/approvals`) → **Consent**, except desktop-worker owners that the platform treats as unblocked. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

**Diagnostics** is analysis status and routing evidence. Use it after Overview + Progress.

---

## 7) Daily operator loop

1. Confirm the worker heartbeat on `Workers` (`/admin/workers`).
2. `Desktop Runs` (`/admin/desktop-runs`) → **Status → Failed** (or **Queued** if nothing is leasing).
3. Click the row. Read **Overview** (worker id, result / error).
4. **Progress** for event mix and idle time.
5. **Logs** around the failure.
6. **Session diagnostics** or **YAA\F Thrid Eye** for the related session.
7. Spend: `Token Usage` (`/admin/token-usage`). How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).
8. Only then **Re-trigger** or **Reset to queued**, after the worker and tools are healthy.

---

## If something looks wrong

| You see | What to do |
| --- | --- |
| Stays **Queued** / **worker pending** | Worker offline or blocked. `Workers` (`/admin/workers`) heartbeat and mappings |
| **Leased** then **Failed** quickly | Read Overview error + Logs. Confirm MCP tools on `MCP Registry` (`/admin/capabilities`) |
| **Queue Run** does nothing | Need `api.desktop_workers.write`. Confirm skill and agent ids |
| No **Session diagnostics** | Run never created an LLM session yet |
| Third Eye **Consent required** | Owner grants on Approvals → **Consent**. Desktop-worker exception may already show payloads |
| Empty Logs | Telemetry relay / ClickHouse. Progress counters can still load |
| Diagnostics-only rows clutter the table | **Diagnostics visibility → Hide** |
| Expected skill is not this run | Desktop runs stay pinned to the authorized skill. Check the skill id on Overview |

---

## From an AI IDE

Copy the full run id (**Copy run ID**), then `/yaaif-ops` in Cursor. The plugin pulls worker logs and the linked session. It will **not** Queue Run, Re-trigger, or Cancel.

How-to: [Manage operations from an AI IDE](./operate-from-ide.md).

## Related pages

- [Manage operations from an AI IDE](./operate-from-ide.md)
- [Desktop Runtime Stack](./desktop-runtime-stack.md) — app, daemon, control plane
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
- [Workflow Runs and ambient diagnostics](./workflow-runs.md)
- [Getting Started](./getting-started.md)
- [Core Workflows](./core-workflows.md)
- [Product Navigation](./product-navigation.md)
- [Troubleshooting](./troubleshooting.md)
- `Workers` (`/admin/workers`)
- [Agents](./agents.md)
