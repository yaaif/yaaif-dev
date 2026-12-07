---
title: "LLM Sessions, Third Eye, and consent"
---

# LLM Sessions, Third Eye, and consent

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `LLM Sessions` (`/admin/llm-sessions`). The session owner grants payload visibility on `Approvals` (`/admin/approvals`) → **Consent**. Guardrail policy lives on `Guardrails` (`/admin/guardrails`). How-to for that editor: [Guardrails](./guardrails.md).

This is the Admin UI how-to for **triaging conversations**, **opening YAA\F Third Eye**, and **requesting session-owner consent** before you inspect LLM payloads. You need `agent.sessions.read` to open the catalog. The session owner needs `api.consent.read` to see the consent queue.

Same incidents from Cursor, Codex, or Claude Code (read-only): [Manage operations from an AI IDE](./operate-from-ide.md).

Screenshots below are from an **example tenant**. Agent names, skills, and prompts on the cards are sample traffic, not platform defaults. EU AI Act tiles in Third Eye are **runtime evidence**, not a conformity assessment.

The Admin UI tab is labeled **YAA\F Thrid Eye** (product spelling). This page uses **Third Eye** in prose.

## What each surface is for

| Surface | Who uses it | What it is |
| --- | --- | --- |
| `LLM Sessions` (`/admin/llm-sessions`) | Operator | Operations inbox: every chat, ambient, desktop, email, Teams, and MCP session with telemetry when ClickHouse is up. Storage/retention: [Telemetry Ops](./telemetry-ops.md) |
| **Session Attributes** (default side-panel tab) | Operator | Counters, identifiers, funnel — no request-layer walk |
| **YAA\F Thrid Eye** | Operator | Chronological agent vision for **one request slice** (R1, R2, …): skill, tools, model, credential, guardrails, layers |
| `Approvals` (`/admin/approvals`) → **Consent** | **Session owner** | Grant or reject LLM I/O visibility (and separately, memory admin access) |
| `Approvals` (`/admin/approvals`) → **Inbox** | Approver | HITL decide / HOTL inform — **not** transcript consent |
| `MCP Hosts` (`/admin/mcp-hosts`) / **Approve MCP connection?** | End user | OAuth scopes for an external MCP client — **not** Third Eye consent |
| `Guardrails` (`/admin/guardrails`) | Policy admin | What *will* fire on the next turn. Third Eye shows what *did* fire on a past request |

Do not start an incident from a raw log file. Filter **Needs Attention**, open the row, then switch to Third Eye.

---

## 1) Open the catalog

Open `LLM Sessions` (`/admin/llm-sessions`). The page hero title is **Session Insights**.

### Header

| Control | Meaning |
| --- | --- |
| **Live table** / **Updating…** | Auto-refresh is running |
| **All** / **24h** / **3d** / **7d** | Time window (`hours` in the URL). **All** = retained history |
| **Telemetry offline** | ClickHouse / telemetry-service is degraded. Identity and consent still load; tokens and processing insights do not |
| **Producer backpressure** | Kafka publisher queue is under pressure |

### Tiles

| Tile | What it counts |
| --- | --- |
| **Tenant Total** or **Matching** | All sessions, or the current filter match count |
| **Visible Rows** | Rows on this page |
| **Tokens** | Sum from visible rows (**—** if telemetry is offline) |
| **File Warnings** | File-processing warnings on visible rows |
| **In Progress** | Sessions whose flow is still active |
| **Needs Attention** | Errors, failures, or pending issues on the **current page** |

### Session kind tabs

| Tab | What it includes |
| --- | --- |
| **All** | Every kind (channel filter is available here) |
| **Chat** | Interactive chat, Teams, email, and MCP host sessions |
| **Ambient** | Background workflow sessions |
| **Desktop** | Desktop agent sessions |

Each tab shows a count (or **—** when telemetry is degraded).

### Filters

| Filter | Placeholder / options | URL |
| --- | --- | --- |
| **Search** | *Session ID, title, or user* | `q` |
| **Status** | All statuses · In Progress · **Needs Attention** · Waiting · Completed · Cancelled | `status` |
| **User** | *Filter user* | (not in URL) |
| **Skill** | *All skills* | `skill` |
| **Agent / API key** | *All agents / keys* (includes AI Gateway keys) | (not in URL) |
| **Channel** | *All channels* — only when kind is **All** | (not in URL) |

Channel labels include Teams, Chat UI, Claude, ChatGPT, MCP, Yaa/If Desktop Agent, Ambient, Email, and AI Gateway.

Active chips read `{Label}: {value}`. **Reset all** / **Clear Filters** drops them. Footer: *Showing all session kinds across retained history* (or the chosen window).

Toolbar: **Refresh** · **Copy / Export** · **Clear Filters**.

### Table columns

| Column | What it shows |
| --- | --- |
| **Session** | Short id, ref, `{n} message(s)`. **Consent required** badge when payloads are hidden |
| **Status** | In Progress · Needs Attention · Waiting · Awaiting Approval · Completed · Cancelled, plus `{n} errors` |
| **User** | Owner id, or `unknown-user` |
| **Agent / API key** | Agent name and channel badges |
| **Processing** | Events, errors, LLM context / tool I/O, file warnings — or *Requires telemetry* / *No telemetry yet* |
| **Token Usage** | Total, in/out, call count, models, estimated USD — or *No token trace* |
| **Last Activity** | Timestamp and last event type |
| **Actions** | **Copy session data** · **Open details** |

**Copy / Export** copies page IDs or all filtered IDs, or downloads `llm-sessions-page.csv` / `llm-sessions-filtered.csv` (`session_id`, `session_channel`, `user_id`, `agent_name`, `status`, `title`, `last_event_at`). Title and preview are blank in the copy when consent is blocked.

**Example:** this tenant’s unfiltered catalog is thousands of rows. Start from **Needs Attention** or a 24h window, not from **All** + retained history.

---

## 2) Filter to work that needs you

Set **Status → Needs Attention**. Optionally set kind to **Chat**, **Ambient**, or **Desktop**.

A row is **Needs Attention** when status says so, `error_count > 0`, or the last event is `response_failed` / `workflow_step_failed`. **Awaiting Approval** is a workflow HITL wait — open `Workflow Runs` (`/admin/workflow-runs`) or `Approvals` (`/admin/approvals`) **Inbox**, not the Consent tab.

Pick the row with LLM context and tool I/O when you need Third Eye. A row with *No token trace* still opens; layers may be thin until telemetry catches up.

---

## 3) Open the session panel

Click the row, or **Actions → Open details** (*Inspect transcript and telemetry*).

The URL becomes shareable when the panel is open:

`/admin/llm-sessions?sp=session&sp_id={session_id}`

`?session_id=` alone does **not** open the panel. `?kind=`, `?status=`, `?hours=`, `?skill=`, `?q=` only filter the table.

Default tab is **Session Attributes**, not Third Eye. Header actions: **Copy session ID** · **Refresh data** · expand · **Full screen panel** · close.

### Session Attributes

| Section | What to read |
| --- | --- |
| **Session Snapshot** | Events, errors, requests, tool calls (completed/started), started / last activity, duration, LLM context count, tokens |
| **Identifiers & Routing** | Session id, channel, user, agent (plus email provider / sender / mailbox on email sessions) |
| **Funnel Breakdown** | Skill selected, tool started, tool failed, response failed |

Use this tab to confirm *which* session you have. Use Third Eye to see *what the agent did* on a request.

Side-panel tabs, in order:

| Tab | Caption |
| --- | --- |
| **Session Attributes** | *Session metadata and counters.* |
| **YAA\F Thrid Eye** | *Chronological agent vision and request-layer correlation for this session.* |
| **Files** | Registry attachments for this session |
| **Diagnostics** | Analysis status and linked `Desktop Runs` (`/admin/desktop-runs`) |

---

## 4) Open Third Eye

Click **YAA\F Thrid Eye**. Wait until **Request overlay** shows R1, R2, … . Full screen helps: the overlay is horizontal.

### Header

- Title: **YAA\F Thrid Eye**
- Description: *Chronological agent vision with request-layer correlation from channel to response.*
- **Memory** switch: badge **Visible** / **Hidden** (shows or hides the Memory layer)

### Request overlay

Select a slice to highlight its path on every level. Scroll horizontally for later requests.

| On the card | Meaning |
| --- | --- |
| **R1**, **R2**, … | Chronological user / ingress turns |
| **Healthy** / **Issue** | Whether that slice has errors |
| Events · turns | How much work attached to the slice |
| Optional footer | Tokens, model, latency |

Empty: *No correlated requests found for this session.*

**Analyse session** kicks diagnostics (*Analysing session…*). Use it when the overlay is thin and you need the Diagnostics tab.

### Request correlation (selected slice)

Title: **Request correlation · R\{n\}**. Badge: **Healthy** / **Has errors**.

| Block | What it lists |
| --- | --- |
| **Flow stats** / **Time window** | Event and turn counts, start → end |
| **Skills** | Skills used on this slice |
| **Tools** | Tool names (real registered MCP names) |
| **Models** | Router, assistant, memory-enrichment models |
| **Model credentials** | Credential id and rotation line when present |

**Example:** R1 on the shot above is Healthy, one skill, two tools, assistant + skill-router + memory-enrichment models, and a credential rotation line. That is the evidence pack for “what ran on this utterance.”

Click an **Issue** card (R3 in the example overlay) when **Needs Attention** pointed you here. Correlation then shows the failing tool or skill on that slice only — not the whole session.

---

## 5) Guardrails on the same request

Scroll to **Guardrails**. Description: *Policy checks and EU AI Act evidence labels for request R\{n\}.*

| Chip | Meaning |
| --- | --- |
| **Passed** / **Triggered** / **Shadow** / **Overrides** / **HITL** | Health of checks on this slice |
| **input** → **tool** → **output** | Stage pipeline with counts |
| **EU AI Act · \{n\} labeled** | Evidence labels from this request. Subtitle: *Not a conformity assessment.* |
| **Art. 50 disclosure on** | Disclosure automation ran |
| **All clear** | Checks ran and none triggered |
| Finding badges | **Pass**, **Block**, **Escalate**, **Shadow**, **Override**, **HITL submit failed** |

**Needs attention** groups triggered or overridden checks. **Show passes** expands passed checks by stage. Empty: *No guardrail telemetry for this scope.* Enable `GUARDRAILS_ENABLED` on agent-service and ambient-worker, then confirm `Control Center` (`/admin/control-center`) **Guardrail Policy Enforcement**.

After you edit a policy, confirm the **same request id** here. How-to: [Guardrails](./guardrails.md).

---

## 6) Walk the layers

Toggle **Layers** (not **Flow**) under **Layer correlation**. *Resource-layer correlation across channel, agent, skills, tools, models, memory, and response.*

**Flow** is the chronological desktop reasoning path for the selected turn. Use **Layers** for A2A hops and skill misses.

| Level | Title | What you confirm |
| --- | --- | --- |
| 1 | **Channel** | Ingress (Chat UI, Email, Desktop, Ambient, Teams, MCP). Input is the user / envelope; output is the channel response |
| 2 | **Agent** | Which agent orchestrated the slice |
| 3 | **Skills** | Skill router LLM + selected skill and match / reason. Empty or wrong skill = routing miss |
| 4 | **Tools** | Tool request / response. Failed tools show here with I/O |
| 5 | **Models** | Assistant chat, skill router, memory enrichment — model + credential |
| 6 | **Memory** | Working and procedural memory (only if **Memory** is **Visible**) |
| 7 | **Response** | Final completion attached to the same request id |

Each level is **Level \{n\} · \{Label\}**. Cards expand to **Summary · Input · Output** (plus **Events**, **Decisions**, **Context**, **Router LLM** where present). Empty: *No items are correlated to the selected request at this level.*

Input and output stay on the **same request id**. That is why Third Eye beats a log dump for desktop A2A: the hop stays on the slice.

---

## 7) User consent (required reading)

Third Eye can show **session identity** without consent. It will **not** show LLM payloads until the **session owner** grants access for the **entire session**.

This is **session LLM consent**. It is not:

- HITL / HOTL on `Approvals` (`/admin/approvals`) **Inbox**
- **Memory Admin Access Requests** (same Consent tab, different queue)
- MCP OAuth on **Approve MCP connection?** (`?request=` on the MCP consent page)

### When payloads are hidden

Blocked when consent is **required** and **not allowed**, **except**:

| Case | Payloads |
| --- | --- |
| You are the session owner | Visible |
| Owner already **Approved** | Visible |
| **Desktop-worker** owner (`desktop-worker`, `desktop_worker`, or `desktop-worker:*` / `desktop_worker:*`) **and** that owner has **no** users-table `user_id` | Visible (automation session) |
| **External email sender** — owner not in the users table, identity looks like an email | Visible. Banner: *External email sender — not a platform user. Ops can inspect this session without owner approval.* |

Otherwise the row shows **Consent required**, and Third Eye hides payloads.

### What stays visible when blocked

- Session id, channel, user, agent, status, error **counts**, timestamps
- Request overlay metadata (R1/R2 labels, event counts, Healthy / Issue)
- Guardrail **check names and stages** (not full LLM payloads)
- Session Attributes counters

### What is hidden when blocked

| Area | What you see instead |
| --- | --- |
| Catalog preview / copy | Title and transcript stripped |
| Session Attributes **Preview** | Hidden |
| Transcript | **ConsentPanel** instead of messages |
| Third Eye I/O | *\{Area\} hidden until consent is granted.* |
| Skill routing | *Skill routing details are hidden until session consent is granted.* |
| Tools / models / memory | **ConsentBlockedHint**: *\{area\} is hidden until the session owner grants consent. Use the session consent request at the top of Thrid Eye to unlock all requests in this session.* |
| Error banner | *Error details are hidden until the session owner grants consent for this session.* |

Error **counts** still show. Error **messages** do not.

### How the operator requests consent

On Third Eye (session **ConsentPanel**) or Session Attributes / transcript fallback:

| Field | Label |
| --- | --- |
| Scope | **Entire session** |
| Badge | **Consent Required** |
| Pending | **Approval pending — covers all requests** |
| Rejected | **Request rejected — submit a new session request** |
| Default reason | *LLM payloads are hidden until the session owner grants consent for this entire session.* |
| Helper | *One approval unlocks LLM payloads for all \{n\} request(s) in this session.* |
| **Owner** | Name, email, or `session_user_id` |
| Reason placeholder | *Why do you need access to this session's LLM data?* |
| Submit | **Request session approval** (loading: **Submitting...**) |

Write a real reason (incident id, what you need to see). Submit sends **one** request for the full session. `can_request` must be true on an authenticated admin account.

Do **not** submit a request just to “see if the button works.” That creates a pending item for the owner.

If you cannot request: *Approval is pending with the session owner. Payloads unlock for every request in this session once approved.* — or — *Request access from the session owner using an authenticated admin account.*

**Latest request** shows `status · requested_at` when a request already exists.

### How the session owner grants it

The **owner** (not the operator) opens `Approvals` (`/admin/approvals`) → lifecycle tab **Consent**.

Permission: `api.consent.read`.

| Queue | Title | Description |
| --- | --- | --- |
| Session | **Session Consent Requests** | *Approve or reject LLM I/O visibility requests for your session history.* |
| Memory | **Memory Admin Access Requests** | *Approve or reject administrator requests to view and manage your agent memory.* |

Tiles: **Consent Pending** (*Session consent awaiting action*) and **Memory Pending** (*Memory admin access awaiting action*).

Session table: **Session** · **Status** · **Requester** · **Reason** · **Requested** · **Actions**.

Status chips: **All** · **Pending** · **Approved** · **Rejected**. Empty: *No consent requests found for this filter.*

On a pending row the owner can add an **Optional decision note**, then **Approve** or **Reject**. Approve unlocks **every request** in that session for the requester. Reject leaves payloads hidden; the operator must submit a new session request.

**Example:** two ambient sessions in the shot are Pending. Requester is another admin; target is the session owner. The owner decides here. The operator then **Refresh data** on the session panel.

### After grant

1. Operator: session panel → **Refresh data**.
2. **Consent Required** disappears.
3. Third Eye Input / Output, skill routing, and error details load for all R-slices.

Consent is per **session**, not per request slice.

### Permissions

| Need | Permission |
| --- | --- |
| Open LLM Sessions | `agent.sessions.read` |
| See the Consent tab (owner inbox) | `api.consent.read` |
| See memory consent | `agent.memory.read` |
| Decide HITL inbox | `agent.approvals.decide` |
| Decide ambient runs | `agent.ambient.approve` |
| Ops API raw payloads | `ops.support.raw` (Admin UI still honors session consent) |

Requesting consent uses backend `can_request` on `llm_consent`, not a separate Admin UI checkbox.

---

## 8) Daily operator loop

1. `LLM Sessions` (`/admin/llm-sessions`) → time window **24h** (or **3d**).
2. **Status → Needs Attention**. Narrow kind if you already know chat vs ambient vs desktop.
3. Click the row (or **Open details**).
4. If **Consent required**: enter a reason → **Request session approval**. Ask the owner to open **Approvals → Consent → Session Consent Requests**. Stop until they **Approve**. Then **Refresh data**.
5. Open **YAA\F Thrid Eye**.
6. Select the **Issue** slice in **Request overlay** (or R1 if you are confirming a change).
7. Read **Request correlation** (skill, tools, model, credential).
8. Read **Guardrails** + EU AI Act rail.
9. Toggle **Layers** and walk Channel → Agent → Skills → Tools → Models → Memory → Response.
10. Desktop A2A: **Diagnostics** → linked `Desktop Runs` (`/admin/desktop-runs`) ([how-to](./desktop-runs.md)). Ambient: `Workflow Runs` (`/admin/workflow-runs`) ([how-to](./workflow-runs.md)). Spend: `Token Usage` (`/admin/token-usage`). How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).

---

## 9) Worked examples

### Empty or wrong skill

**Layers → Skills** shows no selected skill, or a skill that is not the one you mapped. Fix the skill / agent mapping, then confirm the **next** request id in Third Eye — the old slice stays as recorded.

### Tool failed

**Needs Attention** + Funnel **Tool Failed** ≥ 1. Open the **Issue** slice → **Tools**. Read Tool Request / Tool Response. Confirm the name is a real MCP tool, not `unknown tool`. Check `MCP Registry` (`/admin/capabilities`) and the credential profile on `Credentials` (`/admin/credentials`).

### Desktop A2A hop

Kind **Desktop**. Layers keep Channel → Agent → Tools on one request id. **Diagnostics** links the `Desktop Runs` (`/admin/desktop-runs`) row. How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md). Stack architecture: [Desktop Runtime Stack](./desktop-runtime-stack.md).

### Consent-blocked transcript

Row badge **Consent required**. Third Eye shows R-cards but I/O cells say hidden. Request session approval; owner uses the Consent tab. Do not use **Approve MCP connection?** for this.

### Guardrail fired

Third Eye **Guardrails** shows Block / Escalate / HITL. That is runtime evidence. Change the policy in `Guardrails` (`/admin/guardrails`), Dry Run, then confirm a **new** request. How-to: [Guardrails](./guardrails.md).

---

## If something looks wrong

| You see | What to do |
| --- | --- |
| Side panel opens on counters, not layers | Click **YAA\F Thrid Eye** — default tab is **Session Attributes** |
| `?session_id=` did nothing | Use `sp=session&sp_id=` or click the row |
| **Consent required** and empty I/O | Request session approval; wait for the **owner** on Approvals → **Consent** |
| **Approval pending — covers all requests** | Do not submit again. Ask the owner to decide |
| **Request rejected** | Submit a **new** session request with a clearer reason |
| **Approve MCP connection?** | Wrong consent. That is MCP OAuth scopes |
| Memory queue vs session queue | **Session Consent Requests** unlocks Third Eye. **Memory Admin Access** is agent memory |
| **Telemetry offline** / *Requires telemetry* | Tokens and processing insights need telemetry-service. Identity and consent still work. **Retry** |
| *Fetching flow telemetry and transcript from ClickHouse.* | Wait; then **Refresh data** |
| *No correlated requests found* | Session has no request overlay yet. Try **Analyse session** or a row with LLM context |
| *No guardrail telemetry for this scope* | Policy / `GUARDRAILS_ENABLED`. Confirm Control Center pulse |
| **Polling paused** | Tab hidden or a terminal status filter |
| Desktop session looks unblocked | Desktop-worker owners without a users-table id skip consent |
| Email session unblocked for ops | External sender exception — not a platform user |
| Expected block is only **Observed** | Policy is in Shadow. How-to: [Guardrails](./guardrails.md) |

---

## Related pages

- [Manage operations from an AI IDE](./operate-from-ide.md)
- [Getting Started](./getting-started.md) — daily start includes this inbox
- [Core Workflows](./core-workflows.md)
- [Product Navigation](./product-navigation.md)
- [Integrations and Observability](./integrations-and-observability.md) — Control Center and incident loop
- [Guardrails](./guardrails.md) — policy editor; confirm the same request here
- [Teams, token budgets, and usage](./teams-and-token-usage.md)
- [Desktop Runtime Stack](./desktop-runtime-stack.md)
- [Workflow Runs and ambient diagnostics](./workflow-runs.md)
- [Desktop Runs, workers, and session correlation](./desktop-runs.md)
- `Approvals` (`/admin/approvals`) — Consent tab (owner) and HITL Inbox (approver)
- `Desktop Runs` (`/admin/desktop-runs`) · `Workflow Runs` (`/admin/workflow-runs`)
- [Troubleshooting](./troubleshooting.md)
