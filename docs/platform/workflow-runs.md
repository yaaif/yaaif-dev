---
title: "Workflow Runs and ambient diagnostics"
---

# Workflow Runs and ambient diagnostics

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Workflow Runs` (`/admin/workflow-runs`). Author graphs on `Workflows` (`/admin/workflows`) and `Workflow Designer` (`/admin/workflow-designer`). HITL decide is on `Approvals` (`/admin/approvals`) → **Inbox**, not on this page. Session-layer correlation: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

This is the Admin UI how-to for **triaging ambient workflow executions**, **reading canvas and worker logs**, and **following durable outbox failures**. In the docs sidebar it sits under **Operate**. Author the graph under **Build objects**: [Workflows](./workflows.md).

You need `agent.ambient.read` (or `agent.ambient.write` / `agent.agents.read`) to open the catalog. Pause, resume, stop, cancel, re-trigger, retry, and **Test Trigger** need `agent.ambient.write`.

Same incidents from Cursor, Codex, or Claude Code (read-only): [Manage operations from an AI IDE](./operate-from-ide.md).

Screenshots below are from an **example tenant**. Workflow names, agents, and error text on the cards are sample traffic, not platform defaults.

The Admin UI tab is labeled **YAA\F Thrid Eye** (product spelling). This page uses **Third Eye** in prose.

## What each surface is for

| Surface | Who uses it | What it is |
| --- | --- | --- |
| `Workflows` (`/admin/workflows`) | Builder | Inventory, enablement, **Signal rules**, **Schedules**. How-to: [Workflows](./workflows.md) |
| `Workflow Designer` (`/admin/workflow-designer`) | Builder | Graph authoring. How-to: [Workflows](./workflows.md) |
| `Workflow Runs` (`/admin/workflow-runs`) | Operator | Live table of ambient executions, canvas, logs, outbox |
| `Workflow Runs` (`/admin/workflow-runs`) → **Operation outbox** | Operator | Durable `ambient_workflow_operation` rows waiting on publish, execute, or retry |
| `Approvals` (`/admin/approvals`) → **Inbox** | Approver | HITL decide / HOTL inform when a run is **Awaiting Approval** |
| `LLM Sessions` (`/admin/llm-sessions`) | Operator | Ambient session kind; Third Eye for request-layer correlation |
| `Triggers` (`/admin/triggers`) | Builder | Schedules, events, and webhooks that start runs |

Do not start an incident from a Kafka topic. Filter **Failed** or **Awaiting Approval**, open the row, then use **Overview** → **Workflow Canvas** → **Logs**.

---

## 1) Open the catalog

Open `Workflow Runs` (`/admin/workflow-runs`). The page hero title is **Workflow Runs**.

### Header

| Control | Meaning |
| --- | --- |
| **Live table** / **Updating…** | Auto-refresh is running |
| **Workflows** | Jump to the workflow catalog |
| **Test Trigger** | Fires a test run. Disabled until you pick a **Workflow** filter. Do not click it from this how-to |

There is no `/admin/ambient-runs`. This page id in the product is `ambient-runs`; the route is `/admin/workflow-runs`.

### Tabs

| Tab | What it includes |
| --- | --- |
| **Runs** | Ambient executions (count is tenant total) |
| **Operation outbox** | Durable chat-ops rows (`ambient_workflow_operation`) |

### Tiles

| Tile | What it counts |
| --- | --- |
| **Tenant Total** or **Matching** | All runs, or the current filter match count |
| **Visible Rows** | Rows on this page |
| **Active** | Queued, running, or awaiting approval |
| **Failed** | Needs follow-up or retry (current page window) |

### Filters

| Filter | Placeholder / options | URL |
| --- | --- | --- |
| **Search** | *Run ID, reference, user, or entity* — press Enter to apply | (not in URL) |
| **Workflow agent** | *All workflow agents* | `wf_agent` |
| **Workflow** | *All workflows* | `wf_id` |
| **Status** | All statuses · Awaiting Approval · Cancelled · Completed · Failed · Paused · Skipped | (status chip) |

A timed wait shows **Waiting** in the table even when that value is not a Status option.

Active chips and **Clear Filters** drop the selection. Footer: *Showing the latest workflow runs for this tenant* (or the chosen filter).

Toolbar: **Refresh**.

### Table columns

| Column | What it shows |
| --- | --- |
| **Run** | Short id, ref, approval / retry badges |
| **Status** | Completed · Failed · Awaiting Approval · Paused · Cancelled · Skipped, plus current **Step** |
| **Workflow** | Workflow id and ambient agent name |
| **Signal** | Trigger / entity labels |
| **Timing** | Started, duration, `sess {session_id}` |
| **Actions** | **Open designer** · **Workflow details** · **Copy run data** · **Re-trigger** |

**Re-trigger**, **Pause**, **Resume**, **Stop**, and **Cancel** mutate a live run. Do not click them from documentation capture.

**Example:** this tenant’s unfiltered catalog is hundreds of rows. Start from **Failed** or **Awaiting Approval**, not from the latest completed digest.

---

## 2) Filter to work that needs you

Set **Status → Failed** (or **Awaiting Approval** when HITL is waiting).

A **Failed** row often shows **Error** plus **Auto-retried N times**. Open that row before you retry anything.

**Awaiting Approval** is a graph gate. Decide on `Approvals` (`/admin/approvals`) **Inbox** (`agent.ambient.approve`). This page only shows the wait.

---

## 3) Open the run panel

Click the **table row** (not the Actions kebab). Actions does **not** include Open details.

The URL becomes shareable when the panel is open:

`/admin/workflow-runs?ar_run={run_id}`

Optional: `ar_run_tab=overview|workflow-canvas|logs|stack|diagnostics`, `ar_run_exp=1` (wide panel), `ar_view=outbox`.

`?wf_agent=` and `?wf_id=` only filter the table.

Panel header: run title / trigger, full run id, reference, agent + signal, **Open workflow designer**, **Ops analyze**.

---

## 4) Read Overview (Health)

Default tab is **Overview** → **Health**. Sub-tabs: **Health** · **Metadata** · **Content**.

| Control | Meaning |
| --- | --- |
| **Status** / **Attempts** / **Issues** / **Workflow nodes** / **State blocks** | Health counters for this run |
| **Support guidance** | Classified failure, likely causes, how to resolve |
| **Key status issues** | Step-level error (tool name and message) |
| **Retry Step** / **Retry Run** | Mutations. Do not click until the cause is fixed |
| **View logs** / **Copy bundle** / **Open JSON** | Read-only evidence |

Fix the tool or data first. Then retry from this tab, not from a raw worker log.

---

## 5) Walk the Workflow Canvas

Open **Workflow Canvas**. Use **Fit canvas** or **Jump to current step**.

The metrics strip shows step coverage (executed / failed / not started). Click a failed node to open **Inspector** (Overview · Details · All data · Engine · Telemetry) with the step timeline.

**Open workflow designer** is the definition, not this run’s snapshot.

---

## 6) Read Logs

Open **Logs**. These are ambient-worker application lines collected via telemetry-service.

Look for `step execution failed`, `requeued for retry`, `moved to dlq`, and `run marked failed`. Filter **warn** / **error** when the list is long.

---

## 7) Open Third Eye on the same run

Open **YAA\F Thrid Eye** (URL tab `stack`). This is the same vision as `LLM Sessions` (`/admin/llm-sessions`), scoped to the ambient session.

If live telemetry is not indexed yet, the panel reconstructs a workflow from the ambient run record. **Consent required** still hides LLM payloads until the **session owner** grants `Approvals` (`/admin/approvals`) → **Consent**. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

**Diagnostics** is analysis status and raw bundles. Use it after Health + Canvas + Logs, not first.

---

## 8) Operation outbox

Open **Operation outbox** (`?ar_view=outbox`).

Default filter is **Needs attention**. Other statuses: Pending · Sent · Failed · Processing · Delivered.

| Tile | Meaning |
| --- | --- |
| **Visible** | Rows matching the filter |
| **Pending** | Awaiting publish or execute |
| **Sent** | Published; consumer may still run |
| **Failed** | Max attempts / permanent fail |

Columns: Status (attempts), Operation (for example `tool_then_resume_signal`), Run, Phase, Updated, Actions.

**Retry** and **Retry failed** republish. Do not click them from this how-to. A failed outbox row can sit next to a **completed** graph run — the durable op never landed.

---

## 9) Daily operator loop

1. `Workflow Runs` (`/admin/workflow-runs`) → **Status → Failed** (or **Awaiting Approval**).
2. Click the row. Read **Overview → Health**.
3. **Workflow Canvas** → **Jump to current step**. Read the inspector error.
4. **Logs** around the failure time.
5. If you need skill / tool / model correlation: **YAA\F Thrid Eye**, or the `sess` link on `LLM Sessions` (`/admin/llm-sessions`).
6. HITL wait: `Approvals` (`/admin/approvals`) **Inbox**. Consent for payloads: **Consent** tab (owner).
7. Durable publish stuck: **Operation outbox** → **Needs attention**.
8. Only then retry step/run, or **Re-trigger**, after the cause is fixed.

---

## If something looks wrong

| You see | What to do |
| --- | --- |
| **Test Trigger** disabled | Select a **Workflow** filter first — or fire from `Triggers` (`/admin/triggers`) / Designer |
| Actions has no Open details | Click the **row** |
| `?ar_run=` did nothing | Confirm the full UUID (`data-run-id` on the row) |
| **Awaiting Approval** and no decide buttons | Use Approvals **Inbox**, not this page |
| **Auto-retried N times** still Failed | Read Health + Canvas; do not keep re-triggering |
| Outbox Failed, run Completed | The graph finished; the durable op did not publish |
| Third Eye **Consent required** | Owner grants on Approvals → **Consent**. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md) |
| Empty Logs | Telemetry-service / ClickHouse. Identity on Overview still loads |
| **Polling paused** | Tab hidden or a terminal status filter |

---

## From an AI IDE

Copy the full run id (**Copy run ID**), then `/yaaif-ops` in Cursor (`yaaif-ops-support` in Codex, `/yaaif-platform:yaaif-ops-support` in Claude Code). The plugin correlates the session, ranks failures, and can return this canvas URL. It will **not** pause, retry, or approve.

How-to: [Manage operations from an AI IDE](./operate-from-ide.md).

## Related pages

- [Manage operations from an AI IDE](./operate-from-ide.md)
- [Workflows](./workflows.md) — why graphs exist, designer steps, signal rules, dedupe, and schedules
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
- [Desktop Runs, workers, and session correlation](./desktop-runs.md)
- [Product Navigation](./product-navigation.md)
- [Integrations and Observability](./integrations-and-observability.md)
- [Troubleshooting](./troubleshooting.md)
- `Approvals` (`/admin/approvals`) — Inbox (HITL) and Consent (payloads)
- `Triggers` (`/admin/triggers`)
