---
title: "Manage operations from an AI IDE"
---

# Manage operations from an AI IDE

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

This is the end-user how-to for **triaging the same operations work** as the Admin UI run pages, from **Cursor**, **Codex**, or **Claude Code**. The YAA\F plugin talks to your tenant. You paste one id; the plugin correlates session, ambient run, and desktop run, then ranks failures.

Admin UI click-by-click (same incidents, different hands):

- [Workflow Runs and ambient diagnostics](./workflow-runs.md)
- [Desktop Runs, workers, and session correlation](./desktop-runs.md)
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)

Install, profiles, and login stay on the plugin pages:

- [Cursor Plugin](./cursor-plugin.md)
- [Codex Plugin](./codex-plugin.md)
- [Claude Code Plugin](./claude-plugin.md)

Create path (not this page): [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). Day-2 catalog changes: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

Screenshots below are from an **example tenant**. Names and ids on the cards are sample traffic, not platform defaults.

## Who this is for

- Operators who already have a **session id**, **workflow run id**, **desktop run id**, or **request id**
- Someone who opened `Workflow Runs` (`/admin/workflow-runs`), `Desktop Runs` (`/admin/desktop-runs`), or `LLM Sessions` (`/admin/llm-sessions`) and wants the plugin to assemble the linked graph
- Partners who should **not** pause, retry, or approve from chat

If you are building a new use case, stop and use `/yaaif-plan`. This page does not create catalog objects.

## What the plugin will and will not do

`/yaaif-ops` (`yaaif-ops-support`) is **read-only**. It calls `yaaif_ops_*` tools only.

| The plugin will | The plugin will not |
| --- | --- |
| Correlate session ↔ ambient run ↔ desktop run ↔ request | **Pause**, **Resume**, **Stop**, **Cancel** a run |
| Rank failures and suggest next steps | **Retry Step**, **Retry Run**, **Re-trigger**, **Reset to queued** |
| Pull insights, flow events, worker logs | **Test Trigger**, **Queue Run**, `yaaif_trigger_ambient_workflow` |
| Return a canvas URL for an ambient run | **Approve** / **Reject** HITL (Approvals **Inbox**) |
| Note **Consent required** for LLM payloads | Grant session consent (owner uses Approvals → **Consent**) |

Decide, retry, and enqueue stay in the Admin UI. Do not ask the plugin to “just approve it” or “retry the run.”

You need `ops.support.read`, or `agent.sessions.read`, or `agent.ambient.read`. Desktop and metrics slices may come back as `partial_errors` if the token lacks those rights. `include_raw` needs `ops.support.raw` — leave it off.

---

## Which IDE you are in

The three plugins share one MCP tool contract. Login state is **separate** per IDE.

| What you want | Cursor (slash) | Codex (skill name) | Claude Code (namespaced slash) |
| --- | --- | --- | --- |
| Sign in / tenant | `/yaaif-login` | `yaaif-auth` | `/yaaif-platform:yaaif-auth` |
| Health check | `/yaaif-doctor` | `yaaif-doctor` | `/yaaif-platform:yaaif-doctor` |
| Read-only incident (this guide) | `/yaaif-ops` | `yaaif-ops-support` | `/yaaif-platform:yaaif-ops-support` |

The rest of this page uses **Cursor slash names**. In Codex, say `Use yaaif-ops-support`. In Claude Code, prefix with `/yaaif-platform:`.

**Open in IDE** from a Scenario is the **create** handoff. For operations you stay in a normal Agent chat and paste a run or session id. You do not need a `spec_id`.

---

## 1) Sign in and confirm ops APIs

```text
/yaaif-login
/yaaif-doctor
```

Doctor must show `ready: true`. Confirm the **`ops_api`** and **`ops_telemetry`** checks pass. If they fail, fix login / tenant / TLS first — analyze will be empty.

Confirm tenant with `yaaif_whoami` if the report looks like the wrong environment.

---

## 2) Collect one seed id

One id is enough. Copy it from the Admin UI catalog, then come back to the IDE.

| Seed | Where you copy it | Typical links the plugin finds |
| --- | --- | --- |
| Workflow run id (`ambient_run_id`) | `Workflow Runs` (`/admin/workflow-runs`) — **Copy run ID** or the panel header | Session, sometimes a desktop hop, canvas URL |
| Desktop run id | `Desktop Runs` (`/admin/desktop-runs`) — **Copy run ID** | Session, sometimes an ambient parent |
| Session id | `LLM Sessions` (`/admin/llm-sessions`) — **Copy session data** | Ambient and/or desktop rows |
| Request id (`R1`, `R2`, … or the UUID) | Third Eye **Request overlay** | Flow events on that slice |

Paste the **full UUID**, not the shortened `af081f04…6224` label.

---

## 3) Run the ops skill

```text
/yaaif-ops
Ambient run id: <full-uuid>
Why did this fail? Do not pause, retry, approve, or trigger anything.
```

Desktop:

```text
/yaaif-ops
Desktop run id: <full-uuid>
Summarize worker assignment and the top failure. Do not re-trigger.
```

Session:

```text
/yaaif-ops
Session id: <full-uuid>
Correlate ambient and desktop ids. Do not request consent from the plugin.
```

The plugin calls **`yaaif_ops_analyze`** first (`summary_only` is the default). Then it may call **`yaaif_ops_telemetry`**:

| `resource` | When |
| --- | --- |
| `insights` | You have a `session_id` |
| `flow_events` | You have a `request_id` |
| `events` / `messages` | Timeline or transcript (messages may be hidden until the owner grants consent) |
| `ambient_logs` | Linked workflow run |
| `desktop_logs` | Linked desktop run |

Optional follow-ups: `yaaif_ops_session_get`, `yaaif_ops_ambient_run_get`, `yaaif_ops_desktop_run_get`. Prefer those over inventing REST paths.

---

## 4) Read the report

Ask the plugin to fill this template (same shape the skill uses):

```markdown
## Incident
- Seed: <kind>=<id>
- Links: session=… ambient=… desktop=… request=…
- Status: session=… ambient=… desktop=…
- Coverage: <reached>/<configured>
- Path: <finished>/<on this path>
- Current step: <id> WAITING|FAILED|RUNNING
- Canvas: <admin_ui_canvas_url>

## Top failures
1. `<code>` — <summary>

## Next steps
1. …

## Evidence pulled
- analyze: yes
- telemetry: insights|flow_events|logs|none
- partial_errors: …
```

Rules when you read it:

- **Run status wins.** If the run is `completed` or `running`, do not treat a leftover wait block as still waiting.
- **No fake percent-complete.** Use Coverage / Path counts from `run_path`, not a guessed %.
- Open **Canvas** in the Admin UI (the plugin returns the Workflow Runs canvas URL). How-to: [Workflow Runs and ambient diagnostics](./workflow-runs.md).
- `partial_errors` means a slice (metrics, desktop, harness, raw) was denied or down. Continue with what is present.

---

## 5) Finish the incident in Admin UI

| Plugin said | You do |
| --- | --- |
| Waiting on approval / HITL | `Approvals` (`/admin/approvals`) → **Inbox** — claim and decide |
| **Consent required** / hidden messages | Session **owner** on Approvals → **Consent**. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md) |
| Failed step + canvas URL | `Workflow Runs` (`/admin/workflow-runs`)?`ar_run=` — Health, Canvas, Logs. Retry only after the cause is fixed |
| Outbox / publish failed | Workflow Runs → **Operation outbox** |
| Desktop queued / worker pending | `Workers` (`/admin/workers`) heartbeat, then `Desktop Runs` (`/admin/desktop-runs`) |
| Tool name mismatch | Fix skill frontmatter; `yaaif_skill_tools_check` — that is a **build** fix, not an ops mutation |
| Worker log shows login / MCP timeout | Credentials and `MCP Registry` (`/admin/capabilities`), not a new skill |

Do not use **Approve MCP connection?** for transcript visibility. That is OAuth scopes.

---

## 6) Daily operator loop (IDE)

1. `/yaaif-login` → `/yaaif-doctor` (`ops_api` + `ops_telemetry`).
2. In Admin UI, filter **Failed** / **Needs Attention** and copy one id.
3. `/yaaif-ops` with that id. Ask for the escalation template.
4. Open the returned **Canvas** or **Session diagnostics** URL.
5. HITL or consent: Approvals. Retry or Queue Run: the run page, only after the cause is fixed.
6. Spend: `Token Usage` (`/admin/token-usage`). How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).

---

## Worked examples

### Ambient run failed

You copied a workflow run id from `Workflow Runs` (`/admin/workflow-runs`). `/yaaif-ops` reports `FAILED` on a tool-call step, Coverage/Path counts, and a canvas URL. Open that URL, read Health + inspector, then Logs. Do not **Retry Run** until the tool or data is fixed.

### Desktop run leased then failed

Warehouse reports a desktop skill did not finish. `/yaaif-ops` with the desktop run id → `yaaif_ops_telemetry` `resource=desktop_logs` shows a worker/MCP timeout. Confirm heartbeat on `Workers` (`/admin/workers`). How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md).

### Chat says a tool is missing

`/yaaif-ops` with the session id + `resource=messages` (after consent if required) shows the model called a name that is not in the catalog. Fix the skill `tools:` list and `yaaif_skill_tools_check`. Do not invent a tool in the ops chat.

---

## If something looks wrong

| You see | What to do |
| --- | --- |
| Doctor `ops_api` / `ops_telemetry` red | Re-login, check tenant, TLS. Analyze will not help yet |
| Plugin offers to pause / retry / approve | Refuse. Those are Admin UI (or dedicated mutation tools — not this skill) |
| Short id not found | Paste the full UUID from **Copy run ID** |
| `partial_errors` on desktop | Token lacks desktop/metrics read; open `Desktop Runs` (`/admin/desktop-runs`) in the UI |
| Messages empty + **Consent required** | Owner grants on Approvals → **Consent** |
| Canvas URL 404 | Confirm you are on the same tenant / platform profile |
| Wrong tenant’s runs | `yaaif_whoami` then `/yaaif-login` |

---

## Related pages

- [Workflow Runs and ambient diagnostics](./workflow-runs.md)
- [Desktop Runs, workers, and session correlation](./desktop-runs.md)
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) — create, not triage
- [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md) — fix skills / MCP / graphs after triage
- [Cursor Plugin](./cursor-plugin.md) · [Codex Plugin](./codex-plugin.md) · [Claude Code Plugin](./claude-plugin.md)
- [Product Navigation](./product-navigation.md)
- [Troubleshooting](./troubleshooting.md)
