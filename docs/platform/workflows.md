---
title: "Workflows"
---

# Workflows

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Routes: `Workflows` (`/admin/workflows`), `Workflow Designer` (`/admin/workflow-designer`), `Triggers` (`/admin/triggers`). Operate executions on `Workflow Runs` (`/admin/workflow-runs`). HITL decide is on `Approvals` (`/admin/approvals`) → **Inbox**. Reusable strategies live on `Approval rules` (`/admin/approval-strategy`).

This is the Admin UI how-to for **why ambient workflows exist**, **what each piece does**, **how a run starts**, **how to control duplicate runs**, and **how to schedule work**. In the docs sidebar it sits under **Build objects** (after [Agents](./agents.md)). Executions are under **Operate**: [Workflow Runs and ambient diagnostics](./workflow-runs.md).

You need `agent.ambient.read` (or `agent.ambient.write` / `agent.agents.read`) to open the catalog. Saving graphs, signal rules, schedules, and enablement need `agent.ambient.write`.

Prefer creating the graph from a [Scenario](./scenarios.md) workflow slot and opening Designer from that binding. Create on the catalog only when an ambient (workflow) agent already exists.

Related: [Architecture](./architecture.md), [Agents](./agents.md) (workflow type), [Skills](./skills.md) (skill steps), [MCP](./mcp.md) (tool-call steps). Run operations: [Workflow Runs and ambient diagnostics](./workflow-runs.md). Day-2 graph edits from an IDE: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

Screenshots below are from an **example tenant**. Workflow names, agents, cron rows, and signal types on the cards are sample traffic, not platform defaults.

---

## Why workflows exist

A chat turn on `LLM Sessions` (`/admin/llm-sessions`) is interactive: a person asks, the agent answers, the session can end. Many jobs are not that shape.

Use an ambient **workflow** when the work must:

- Continue after the chat window closes
- Wait for time, an inbound event, or a human decision
- Retry or resume after a worker restart
- Fan out, branch, or call tools without a person sitting in the session
- Start from a schedule, webhook, email ingest, or another graph

The workflow is the durable **graph**. The chat skill (when you have one) is how a person *asks* to start that graph. The trigger is *when* it starts if nobody is chatting. The run on `Workflow Runs` (`/admin/workflow-runs`) is one execution of that graph.

![Workflow lifecycle — start, graph, run, optional HITL](./images/diagrams/workflow-lifecycle.svg)

Do not stretch a chat prompt to cover multi-step durable work. Do not put the “who must approve” policy inside a canvas node when a published `Approval rules` (`/admin/approval-strategy`) strategy already exists — the graph says *where* to pause; the strategy says *who* and *how*.

Harness agents on `Harness Agents` (`/admin/harness-agents`) are a different catalog. Do not use one instead of a Scenario workflow slot.

---

## The objects you will see

These are separate catalog objects. Mixing them is the usual source of “the graph exists but nothing starts.”

| Object | Route | What it is |
| --- | --- | --- |
| Workflow agent | `Agents` (`/admin/agents`) | Agent type `workflow`. Host for ambient graphs. **Create workflow** needs one |
| Ambient agent | mapped from that workflow agent | Runtime owner: enablement, rate limits, async default |
| Workflow | `Workflows` (`/admin/workflows`) | Named graph plus enablement, mapping, signal rules, schedules |
| Graph | `Workflow Designer` (`/admin/workflow-designer`) | The steps that run |
| Signal rule | Workflow panel → **Signal rules** | Which inbound signals may start a run, plus dedupe / cooldown |
| Schedule / trigger | Workflow panel → **Schedules**, or `Triggers` (`/admin/triggers`) | Cron, event, webhook, or manual fire that *creates* a start |
| Run | `Workflow Runs` (`/admin/workflow-runs`) | One execution |
| Approval strategy | `Approval rules` (`/admin/approval-strategy`) | Who decides at an **Approval** / **HOTL** node |

The graph is *what runs*. Signal rules decide *whether a matching inbound signal starts a run*. A schedule trigger is *when the platform fires* even if nobody sent a signal.

---

## 1) Open the catalog

Open `Workflows` (`/admin/workflows`). The page hero title is **Workflows**. Subtitle: *List ambient workflows, inspect mappings, and open workflow details*.

![Current 2.x Workflows catalog; customer mappings are masked](./images/admin-ui/05-workflows.png)
### Header

| Control | Meaning |
| --- | --- |
| **Ambient agent** dropdown | Owner for a new graph. Required before **Create Workflow** |
| **Create Workflow** | Creates an empty graph on the selected ambient agent. Prefer a Scenario slot instead |
| **Refresh** | Reload the table |

### Tiles

| Tile | What it counts |
| --- | --- |
| **Tenant Total** | Workflows in the current query scope |
| **Loaded Rows** | Rows on this page |
| **Enabled In View** | Enabled graphs in the current page |
| **Sync In View** | Graphs forced to synchronous execution |

### Filters

| Control | Options |
| --- | --- |
| **Search** | *Search workflow, ambient agent, or mapped agent…* |
| **Status** | All status, enabled, disabled |
| **Sort** | Recently updated and other sorts |
| **Group by** | **None** or **Scenario** |

**Clear Filters** drops the selection. Footer: *Showing 1 - N of M*. Row hint: *Select a row for details, or open Designer from Actions.*

### Table columns

| Column | What it shows |
| --- | --- |
| **Workflow** | Name, id, Scenario membership when grouped |
| **Mapped agent** | Workflow agent name and ambient agent |
| **Status** | **Enabled** / **Disabled** plus **Async** / **Sync** |
| **Approval** | Auto-run, required, or inherit |
| **Rules** | Count of **Signal rules** |
| **Updated** | Last save |
| **Actions** | **Designer**, **Runs** |

Click the row (not **Designer**) to open the side panel. **Designer** opens the canvas. **Runs** jumps to `Workflow Runs` (`/admin/workflow-runs`) filtered to that graph.

---

## 2) Workflow side panel — the graph’s settings

Click a row. The panel eyebrow is **Ambient workflow**. Header chips: **Status**, **Async**, **Dry run**, **Approval**, **Signal rules**, **Graph** (node and edge counts).

Tabs (live labels):

| Tab | What it is |
| --- | --- |
| **Overview** | Enablement, async, dry-run, mapping, who may start the graph from chat |
| **Signal rules** | Match inbound signals and throttle duplicates |
| **Schedules** | Cron, event, webhook, and manual triggers *for this graph* |

### Overview

The tab hint is *Runtime settings, metadata, and mapped agent*.

#### Execution Controls

| Setting | Live label | What it does |
| --- | --- | --- |
| Enablement | **Workflow Status** | **Enabled** = run intake active. **Disabled** = the graph will not start new runs |
| Async | **Async Execution Override** | Inherit the ambient agent, **Force Async**, or force sync. Effective mode shows as **Async** / **Sync** |
| Execution | **Dry Run Override** | Inherit, dry-run, or **Active**. Dry-run validates the path without committing side effects the same way as a live run |
| Approval | **Approval** chip | Inherit the ambient agent, require ingest approval, or auto-run |
| Harness | **Harness Memory Policy** | Inherit tenant ambient default, or override JSON for this graph |
| Runtime | **Ambient Runtime Policy** | Inherit agent tool-loop limits, or override for this graph |
| Callers | **Trigger Authorization** | Agent ids allowed to start this graph via `trigger_ambient_workflow`. Empty = any agent in the tenant |

Save buttons on this tab are **Save Mode**, **Save Dry Run**, **Save Harness**, **Save Runtime**, **Save Authorization**, **Save Metadata**, and **Save assignment**. Do not click them from this how-to.

#### Workflow Metadata

**Workflow Name** and **Description** are the labels used across Designer, Runs, and Triggers.

#### Agent Mapping

| Field | Meaning |
| --- | --- |
| **Ambient Agent** | The runtime owner. One workflow has one owner. Reassigning moves it; it is not shared |
| **Mapped Agent Name / ID / Type / Status** | The workflow agent that actually executes the graph |

New runs inherit the target agent’s mode, async, and rate limits. In-flight runs stay on the current parent.

Footer: **Delete Workflow**, **Open in IDE**, **Open Mapped Agent**. Prefer Scenario **Open in IDE** when the graph is bound.

---

## 3) Designer — each step type

Open **Designer** from the catalog or **Open workflow designer** on the panel. Route: `/admin/workflow-designer/<workflow_id>?wf_agent=…&wf_id=…`.

Author **step-only** graphs. Canvas badges read ACTION, MESSAGE, BRANCH, WAIT, HUMAN, or TERMINAL. Do **not** add watcher / evaluator / guardian / orchestrator / recorder nodes — those are engine phases, not business steps.

### Chrome

| Control | What it does |
| --- | --- |
| **Workflows** | Back to the catalog |
| **Open in IDE** | Cursor / Codex / Claude Code with workflow + `spec_id` when bound |
| Undo / redo | Canvas history |
| **More actions** | Canvas vs JSON, reload from saved, child-workflow allowlist, webhook host allowlist, max for-each |
| **Test** | Fire a test ingest without leaving the designer. Do not click it from this how-to |
| **Full screen** | Expand the canvas |
| **Save** | Persist the graph (`⌘S`). Disabled until the canvas differs from the last save |
| Engine **Required** / **Auto-run** / **Inherit** | Pre-run ingest approval. This is a workflow setting, not a canvas node |
| Palette **Steps** / **Skills** | Step toolbox, or drag a mapped skill onto the canvas |
| Zoom / **Fit canvas** / **Auto layout** | View only (auto layout needs write) |

Async vs sync shows as a badge next to the workflow name.

### Engine strip (not a palette group)

The strip under the header reads **Engine** · **Signal admitted** · **Policy** · **Running steps** · **Recorded**. Those stages wrap every graph:

1. **Signal admitted** — the inbound start was accepted
2. **Policy** — ingest approval and confidence
3. **Running steps** — your canvas
4. **Recorded** — the run is persisted for `Workflow Runs` (`/admin/workflow-runs`)

They are not authorable business steps.

### Palette — Logic

| Step | Canvas label | When to use it |
| --- | --- | --- |
| **IF** | BRANCH | Yes/no split. Use a comparator expression when you do not need a decision skill |
| **Switch** | BRANCH | Several named routes from one value |
| **Merge** | BRANCH | Join paths back together |
| **Wait** | WAIT | Pause until a clock time or a resume event (`resume_event_type`). A later matching signal wakes *this* run instead of starting a new graph |
| **Try** | TERMINAL | Start a retry region |
| **Catch** | TERMINAL | Handle errors from the paired **Try** |

### Palette — Actions

| Step | Canvas label | When to use it |
| --- | --- | --- |
| **Skill** | MAPPED SKILL / AVAILABLE SKILL | Run a connected skill. Drag from the **Skills** tab after the skill is mapped to the workflow agent |
| **Set Context** | ACTION | Copy bindings into `context.*` only. No external call |
| **Tool Call** | ACTION | Call a registered MCP tool plus credential profile. External HTTP stays here — there is no raw-HTTP action besides **Webhook** |
| **Trigger Workflow** | ACTION | Start a child ambient graph. Prefer this over MCP `trigger_ambient_workflow` inside a graph. Optional wait-for-completion. Restrict targets with **Child-workflow allowlist** |
| **Desktop Task** | ACTION | Dispatch a desktop skill (`skill_id` + `dispatch_mode`) to a mapped worker |
| **Context Store** | ACTION | Create, read, update, query, or search-similar context objects |
| **File Artifact** | ACTION | Load, list, search, or share session files |
| **For Each** | ACTION | Fan-out: child workflow (default) or sequential body steps. Cap with **Max for-each** on the graph policy |

### Palette — Messages

| Step | When to use it |
| --- | --- |
| **Send Email** | Mailbox + outbound credential |
| **Send Teams** | Microsoft Teams conversation. `continue_on_error` defaults on |
| **Notify** | In-app bell for a platform user. Does not pause the run |
| **Webhook** | HTTPS GET/POST/PUT/PATCH. Hosts must be on the **Webhook host allowlist**. Do not put bearer secrets in context — use a `webhook-outbound` credential |

**Notify** vs **HOTL** vs **Send Teams:** notify is the Admin UI bell. HOTL uses an approval-strategy channel and continues. Send Teams is a Teams conversation.

### Palette — Human

| Step | Canvas label | Behavior |
| --- | --- | --- |
| **Approval** | HUMAN | Pause. Approved vs rejected traffic leave on different handles. Point the node at a published strategy |
| **HOTL** | HUMAN | Inform and continue. Does not wait for a decision |

The canvas node is not the same object as a reusable strategy on `Approval rules` (`/admin/approval-strategy`). Bind the strategy from a Scenario slot, then select it on the node.

### Palette — Terminal

| Step | When to use it |
| --- | --- |
| **Error** | Failure path. Fail-fast (default) or record-and-continue |
| **Do Nothing** | End this path cleanly |

Side-effect steps (**Tool Call**, **Send Email**, **Send Teams**, **Notify**, **Webhook**, **Context Store**, **File Artifact**) can carry a per-step retry policy in the inspector.

---

## 4) How a run starts

Four start paths hit the same ingest:

| Start | Where you configure it | Needs a matching **Signal rule**? |
| --- | --- | --- |
| Chat / desktop skill calls `trigger_ambient_workflow` | Skill frontmatter + **Trigger Authorization** on Overview | No — the tool names the workflow. Rate limits still apply if a rule matches |
| Schedule, event, webhook, or **Fire** | **Schedules** tab or `Triggers` (`/admin/triggers`) | No — the trigger names the workflow. Rate limits still apply if a rule matches |
| Inbound ambient signal (email ingest, platform event, another producer) | **Signal rules** | Yes — no matching enabled rule means *no matching workflow trigger rule* |
| Designer **Test** or Workflow Runs **Test Trigger** | Designer / Runs (filter a workflow first) | Same as a targeted trigger |

A **Wait** resume signal is different: it wakes an existing waiting run and does not need a “start” rule.

If a run for the same workflow + entity is already **Queued**, **Running**, **Awaiting Approval**, or **Paused**, ingest **reuses** that run instead of minting a second Approvals item. That is separate from the dedupe window below.

---

## 5) Signal rules — what may start the graph

Open the workflow → **Signal rules**. The tab hint is *Match inbound ambient signals to start this workflow*.

The helper copy on the tab: *When an ambient signal arrives, these rules decide whether this workflow should start. Match on source / event / entity, then optionally throttle repeats and override approval.*

Toolbar: **Test trigger**, **Add rule**, **Save rules**. Save before testing — the test panel uses the **saved** set. Do not click **Test trigger**, **Add rule**, **Remove**, or **Save rules** from this how-to.

A rule with empty **Event types** and **Entity types** shows **Broad match** and evaluates every signal for the selected source.

### Match criteria (step 1)

| Field | Live helper | What to set |
| --- | --- | --- |
| **Rule name** | Example placeholder `price-master-resolve-manual` | Operator-facing name |
| **Source type** | Use `any` or `*` to match every source | `manual`, `schedule`, `event`, `webhook`, `email`, `agent`, or a custom source |
| **Event types** | Leave blank to match any event type | Tags such as `add_working`, `workflow_blocked`, or your producer’s event name |
| **Entity types** | Leave blank to match any entity type | The kind of business object the signal is about |
| **Payload must contain** | Optional, case-insensitive | Substring filter on the payload. Blank = skip |

Enabled switch: **On** / **Off** per rule.

---

## 6) Control deduping

Scroll the same rule to **Rate limits & confidence** (step 2). Helper: *Control how often matching signals create new runs.*

These three numbers are the tenant-facing controls. They apply **per matching rule**, for **this workflow**, keyed by the signal’s **event type + entity type + entity id**.

| Control | Default | What it does | Set to `0` |
| --- | --- | --- | --- |
| **Dedupe window (seconds)** | `300` | If a run already exists for the same workflow + event + entity inside this window, skip (*dedupe window matched existing run*). Counts queued, running, completed, awaiting approval, and paused | Disables the window |
| **Cooldown (seconds)** | `300` | After a **completed** run for the same entity, wait this long before another (*cooldown active for this entity*) | Disables cooldown |
| **Minimum confidence (0–1)** | `0.5` | Skip low-confidence signals (*rule confidence below threshold*). `0` accepts all | Accepts all |

**Approval override** (per rule): **Use workflow default**, **Always require approval**, or **Never require approval**.

### How to choose values

| Situation | Suggested starting point |
| --- | --- |
| Same entity retried by a noisy producer (webhooks, email ingest) | Keep **Dedupe window** at `300` or raise it to the longest burst you see |
| Daily or hourly **Schedule** | Defaults are fine. A completed 8:00 run does not block tomorrow’s 8:00 |
| Cron every minute, but you only want one run per five minutes | Keep **Dedupe window** at `300` (or match the period) |
| You need a new run immediately after the last one completed | Set **Cooldown** to `0` |
| Chat **Test** / `trigger_ambient_workflow` looks “ignored” | Check skipped reasons on the run or ingest result — a 300s window on the same entity will skip |
| Two open Approvals for the same entity | You usually want the open-run reuse (automatic). Tighten the window if a second run still appears |

Dedupe does **not** key on the trigger’s display name. Two different schedule triggers that start the same workflow with the same default entity (the workflow id) and the same event type still share one window.

Inbound signals that omit a trigger key are stored as `{source}:{event_type}:{entity_id}`. Schedule fires use a trigger key of `trigger:<trigger_id>:<workflow_id>` and default entity type `ambient_workflow` / entity id = the workflow. Optional **Signal event type** on the trigger (see below) changes the event type used in that match.

If a start is skipped, `Workflow Runs` (`/admin/workflow-runs`) will not show a new row. The ingest result records a skipped reason. Filter the workflow and look at recent **Completed** / **Skipped** rows before raising the window to `0`.

---

## 7) Schedule a workflow

You can attach a schedule on the graph or manage every trigger in the tenant from one page.

### On the workflow — **Schedules** tab

The tab hint is *Time-based and webhook schedules that start this workflow on a cadence.* Helper: *Triggers initiate runs on a schedule (cron), inbound event, webhook, or manual fire.*

Columns: **Name**, **Kind**, **Status**, **Last run**, **Next run**, **Actions**. Empty state: *No triggers configured.*

**Add trigger** opens **New trigger** (cancel without creating):

| Field | Live label / default | What it does |
| --- | --- | --- |
| **Kind** | **Schedule (cron)**, **Manual (run now only)**, **Event (Kafka)**, **Webhook** | How the start is produced |
| **Name** | Placeholder *e.g. Weekday morning run* | Shown on `Triggers` (`/admin/triggers`) |
| **Schedule** | **Every hour**, **Every day**, **Weekdays**, **Specific days**, **Monthly**, **Advanced cron** | Builds the cron. Default draft is weekdays at 09:00 |
| Time | **Hour (24h)** / **Minute** | Local to the timezone you pick |
| **Timezone** | Browser zone (IANA, for example `Asia/Kuala_Lumpur`) | Next-run math uses this zone, not the browser clock alone |
| **Signal event type (optional)** | Defaults to the trigger kind (`schedule`, `event`, `webhook`, `manual`) | The event type on the synthesized start signal — matters for signal-rule match and the dedupe key |
| **Enabled** | On | Pause without deleting |
| Event-only | **Kafka topic** | Topic the event trigger listens to |
| Webhook-only | **Webhook secret** | HMAC signing secret. Do not put this in a skill |

Footer: **Cancel** / **Create trigger**. Close with **Cancel** if you were only inspecting the form.

### Tenant catalog — `/admin/triggers`

Open `Triggers` (`/admin/triggers`). Hero: **Triggers**. Subtitle: *Manage schedules, events, and webhooks that initiate harness and ambient runs.*

| Tile | Meaning |
| --- | --- |
| **Total** | All triggers in the tenant (workflow and harness) |
| **Enabled** | Currently active |
| **Schedules** | Cron-driven triggers |
| **Failing** | Recent fire errors |

Filters: **Search** (*name, target, cron, or last error*), **Target**, **Kind**, **Status**, **Sort** (default **Next run**). View: **Table** / **Cards**.

| Column | What it shows |
| --- | --- |
| Trigger | Name plus cron hint (`0 8 * * * · Asia/Kolkata`) |
| **Target** | **Workflow** and the graph name (link) |
| **Kind** | **Schedule**, **Event**, **Webhook**, **Manual** |
| **Status** | **Enabled** / paused |
| **Last run** | Relative and absolute last fire |
| **Next run** | Relative and absolute next fire |
| **Actions** | **View run**, **Fire**, pause/resume, **Delete** |

Do not click **Fire**, pause/resume, or **Delete** from this how-to. **View run** opens the last produced run on `Workflow Runs` (`/admin/workflow-runs`) (read-only).

### After you create a schedule

1. Leave the trigger **Enabled**.
2. Confirm **Next run** on `Triggers` (`/admin/triggers`).
3. Keep **Signal rules** in mind: a matching rule’s **Dedupe window** / **Cooldown** can skip a fire.
4. Confirm the first run on `Workflow Runs` (`/admin/workflow-runs`) filtered to that **Workflow**.
5. Pause the trigger if you need to stop the cadence without deleting it.

A schedule does not replace **Wait** inside the graph. Use a schedule to *start* a run; use **Wait** to *pause mid-graph* until a time or resume event.

---

## HITL and Approvals

Full how-to: [HITL and approval strategies](./approval-strategy.md).

Three related surfaces:

| Surface | Role |
| --- | --- |
| Designer **Approval** / **HOTL** nodes | Where the graph pauses or informs |
| `Approval rules` (`/admin/approval-strategy`) | Reusable strategies: create/edit, publish/retire, simulate |
| `Approvals` (`/admin/approvals`) | Operator inbox: HITL decide, HOTL inform, consent, ambient, email queues |

Bind an approval strategy from a Scenario slot, then point the canvas **Approval** node at that strategy. Ingest-time approval (engine strip **Required**) is a different gate: it holds the run before the first canvas step.

Decide on `Approvals` (`/admin/approvals`) **Inbox**, not on `Workflow Runs` (`/admin/workflow-runs`).

---

## When to use which surface

- Author the graph: Designer.
- Turn the graph on, set async/dry-run, map the ambient agent, restrict chat callers: Workflows catalog → **Overview**.
- Decide which inbound signals start work, and throttle duplicates: **Signal rules**.
- Cron, Kafka, webhook, or operator **Fire**: **Schedules** on the graph, or `Triggers` (`/admin/triggers`) for the whole tenant.
- A run is stuck or gated: [Workflow Runs](./workflow-runs.md), then Approvals if HITL is waiting.

## If something looks wrong

| What you see | What to check |
| --- | --- |
| **Create Workflow** disabled | No ambient agent in the dropdown — create a workflow-type agent first (prefer a Scenario slot) |
| Designer opens empty / **Save** stays disabled | You are on the wrong `wf_id`, or the canvas matches the last save |
| Schedule **Next run** is empty | Trigger is paused, cron/timezone is invalid, or the row is **Manual** |
| Cron fired but no new run | **Dedupe window** / **Cooldown** on a matching signal rule; or an open run was reused |
| Chat `trigger_ambient_workflow` rejected | **Trigger Authorization** on Overview; skill must include the exact local tool names |
| **Broad match** badge | Empty event and entity filters — every signal for that source is evaluated |
| Two Approvals for one entity | Open-run reuse did not see the same entity id — align entity type/id on the producer and the rule |
| Run sits on **Awaiting Approval** | Engine ingest policy or an **Approval** node — decide on `Approvals` (`/admin/approvals`) |

## Related

- [Create catalog objects from a Scenario](./create-from-scenario.md)
- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md)
- [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md)
- [HITL and approval strategies](./approval-strategy.md)
- [Workflow Runs and ambient diagnostics](./workflow-runs.md)
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
- [Agents](./agents.md) · [Skills](./skills.md) · [MCP](./mcp.md)
