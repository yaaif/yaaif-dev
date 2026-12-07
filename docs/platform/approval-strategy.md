---
title: "HITL and approval strategies"
---

# HITL and approval strategies

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Routes: `Approval rules` (`/admin/approval-strategy`) (strategies, runtime, delegations), `Approvals` (`/admin/approvals`) (operator inbox). Bind strategies from a [Scenario](./scenarios.md) slot, then select them on `Workflow Designer` (`/admin/workflow-designer`) **Approval** / **HOTL** nodes. Graph how-to: [Workflows](./workflows.md).

This is the Admin UI how-to for **why approval strategies exist**, **what they configure**, and **which scenarios they support**. In the docs sidebar it sits under **Build objects** (after [Workflows](./workflows.md)).

You need approval-strategy read permission to open the catalog. Creating drafts, publishing, retiring, and saving delegations need write permission. Deciding tasks needs Approvals inbox access.

Screenshots below are from an **example tenant**. Strategy names, object types, and inbox cards are sample traffic, not platform defaults.

Related: [Architecture](./architecture.md), [Workflows](./workflows.md), [Create from Scenario](./create-from-scenario.md), [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md) (Consent ≠ HITL), [Guardrails](./guardrails.md) (`GUARDRAIL_BLOCK` strategies).

---

## Why approval strategies exist

An ambient graph can pause for a human, or notify a human and keep going. The canvas node says *where* that happens. The **approval strategy** says *who* must act, *how many* must agree, *what reject does*, and *which conditions* pick this strategy over another.

Use a published strategy when:

- A person must approve or reject before the next step (**HITL** — Human in the Loop)
- A person must be informed without blocking the run (**HOTL** — Human on the Loop)
- Several graphs share the same approvers and completion rules (reuse one strategy)
- Routing depends on payload fields (amount, workflow id, role) more than on a hard-coded node label
- You need draft → publish → retire versioning without editing every canvas

Do not put “who approves” only inside a skill prompt. Do not treat `Approvals` (`/admin/approvals`) **Consent** as a workflow gate — that is session consent, documented under [LLM Sessions](./llm-sessions-and-third-eye.md).

---

## Three surfaces (do not mix them up)

| Surface | Route | Role |
| --- | --- | --- |
| Strategy catalog | `Approval rules` (`/admin/approval-strategy`) | Define, version, publish, simulate, inspect runtime instances, manage delegations |
| Graph nodes | `Workflow Designer` (`/admin/workflow-designer`) | **Approval** pauses; **HOTL** informs and continues. Each node points at a published strategy |
| Operator inbox | `Approvals` (`/admin/approvals`) | Claim / Approve / Reject HITL tasks; open HOTL informs; also Consent, Ambient, Email queues |

The graph says *where*. The strategy says *who* and *how*. The inbox is where humans decide.

---

## 1) Open the HITL catalog

Open `Approval rules` (`/admin/approval-strategy`). Page title: **HITL**. Subtitle: *Design human-in-the-loop strategies, manage delegations, and run deterministic approval workflow simulations and runtime inspection*.

### Header KPIs

| Tile | Meaning |
| --- | --- |
| **Published** | Strategies with an active published version |
| **Drafts** | Strategies that have an unpublished draft |
| **Active Requests** | Runtime instances still awaiting a final action |
| **Resolved Requests** | Approved, rejected, cancelled, or completed instances |

### Workspace tabs

| Tab | What you do there |
| --- | --- |
| **Strategies** | Search, filter All / Published / Draft, open editor, **Simulator**, **New Strategy** |
| **Runtime** | Browse submitted approval instances and stage history |
| **Delegations** | Standing or temporary approver coverage |

Row menu (**Strategy actions**): **Edit strategy**, **Publish draft** (when a draft exists), **Retire** (published version). Prefer **Close** after a read-only look — do not **Save Draft**, **Publish**, or **Retire** unless you intend to change production routing.

---

## 2) What a strategy contains

Click a row (or **Edit strategy**) to open the **Strategy Editor**. Modes: **Visual designer** (conditions, stages, nodes) or **JSON editor**. Footer: **Close** / **Save Draft**.

### Identity

| Field | Meaning |
| --- | --- |
| **Strategy name** | Human label in the catalog and on bindings |
| **Object type** | Matching key for requests (for example `AMBIENT_WORKFLOW_RUN`, `INVOICE`, `WORKFLOW_PAUSE`, `GUARDRAIL_BLOCK`, `SALES_ORDER`) |
| **Priority** | When several published strategies match the same object type and conditions, higher priority wins |

### Conditions

Optional field / operator / value rules (for example `ambient_workflow_id = <uuid>`). Empty conditions mean “any request of this object type,” subject to priority among other strategies.

### Stages and approval nodes

Stages are ordered approval levels. Each stage has a mode, completion rule, SLA, reject behavior, and one or more **approval nodes** (who can decide).

| Control | Options (UI labels) | When to use |
| --- | --- | --- |
| **Mode** | **Serial**, **Parallel** | Serial: stages/nodes in order. Parallel: peers can act together inside the stage rules |
| **Completion rule** | **Any One**, **All**, **Quorum** | One decision, every assigned approver, or a minimum count (**Min approvals**) |
| **Reject behavior** | **Reject Workflow**, **Continue**, **Send Back** | Stop the run, treat reject as a continue path, or return to an earlier stage |
| **Allow delegate** | On / off (stage and/or node) | Standing or temporary coverage from the **Delegations** tab |
| **Claim required** | On / off | Queue style: someone must **Claim** before Approve/Reject |
| **SLA hours** | Number | Overdue badges and escalation hooks in the inbox |
| **Approver source type** | **User**, **Role**, **Group**, **Request Field** | Named person, role, group, or a value from the request payload |

Channels (Teams, email, Slack, chat card) are tenant notification settings — not fields inside the strategy editor. The strategy decides *who*; channels deliver the task.

---

## 3) Scenarios the product supports

These are the common shapes you can build with stages, nodes, and Designer **Approval** / **HOTL** nodes. Strategy names in the table are examples only.

| Scenario | How you configure it | What the operator sees |
| --- | --- | --- |
| **Single approver gate** | One stage, one **User** (or **Role**) node, **Any One**, **Reject Workflow** | One HITL card; Approve continues, Reject stops (or follows reject behavior) |
| **Multi-stage serial (L1 → L2)** | Two+ stages, **Serial**; each stage its own approvers | Stage 2 opens only after stage 1 completes |
| **Parallel peers** | Stage **Mode** = **Parallel**, completion **All** or **Quorum** | Several assignees; stage completes when the rule is met |
| **Any one of a pool** | **Role** / **Group** source, **Any One**, optional **Claim required** | First claimer (or any member) can clear the gate |
| **Everyone must sign** | Completion **All** | Every node/assignee must approve |
| **Quorum / majority** | Completion **Quorum** + **Min approvals** | Enough approvals without requiring every assignee |
| **Payload-based routing** | Conditions on amount / workflow id / field; or **Request Field** approver | Different strategies or managers for different payloads |
| **Priority among strategies** | Same object type, different **Priority** and conditions | Highest matching published strategy wins |
| **Claim queue** | **Claim required** on | Inbox **Claimed** view; claim then decide |
| **Standing / temporary delegation** | Node **Allow delegate** + **Delegations** rule | Source sees **Delegated**; delegate sees **Assigned** |
| **Blocking HITL** | Designer **Approval** node → published strategy | Run waits on `Approvals` (`/admin/approvals`) until decide |
| **Non-blocking HOTL inform** | Designer **HOTL** node → published strategy | Inform card; run continues without Approve/Reject |
| **Guardrail block review** | Object type `GUARDRAIL_BLOCK` | Human review after a policy block ([Guardrails](./guardrails.md)) |
| **Condition dry-run** | **Simulator** with a sample JSON payload | Match status and resolved path before publish |

Reuse one published strategy on many graphs when the same people and rules apply. Create a second strategy when object type, conditions, or stages diverge.

---

## 4) Publish lifecycle

1. **New Strategy** or **Edit strategy** → edit Visual or JSON → **Save Draft**.
2. From the row menu, **Publish draft vN** so new requests use that version.
3. **Retire** a published version when it must stop matching (after a replacement is published).
4. Versions appear as chips on the row: Draft, Published, Retired.

Only **published** versions are safe to select on Designer **Approval** / **HOTL** nodes. Binding a draft leaves runs without a reliable gate.

---

## 5) Simulator

On **Strategies**, open **Simulator** (**Routing Simulator**). Subtitle: *Dry-run strategy matching against a request payload before production use.*

Pick an **Object type**, edit the JSON payload, then **Simulate Route** when you intend to dry-run. Use **Close** to dismiss without running. Simulation does not create Approvals inbox tasks.

---

## 6) Runtime tab

**Runtime** lists approval instances: object, status, current stage, requester, submitted time. Open a row for stage history in the side panel.

This is inspection for builders and admins. Day-to-day decide happens on `Approvals` (`/admin/approvals`), not here.

---

## 7) Delegations

**Delegations** maps temporary or standing coverage (source → delegate, mode, optional date window). Empty state: *No delegation rules defined.*

Delegation only applies when the strategy node (or stage) has **Allow delegate** enabled. Do not confuse this with Approvals inbox **Delegated** view — that view shows tasks already rewritten to a delegate.

---

## 8) Approvals inbox (where humans decide)

Open `Approvals` (`/admin/approvals`). Page title: **Approvals**. Subtitle covers HITL gates, HOTL informs, consent, ambient, and email queues.

![Current 2.x Approvals inbox; customer tasks are masked](./images/admin-ui/09-approvals.png)
| Area | Meaning |
| --- | --- |
| **Inbox** | HITL and HOTL tasks |
| **Consent** | Session consent — not a workflow Approval strategy |
| **Ambient** / **Email** | Other operator queues on the same page |
| Assignment views | **Assigned**, **Delegated**, **Group**, **Claimed** |
| Status scope | **All**, **Open**, **History** |

HITL cards need a decision (Claim / Approve / Reject as shown). HOTL items are informational — open for context; no Approve/Reject. Card metadata often shows SLA and completion text from the strategy (for example *SLA 24h · Any one approver*).

Decide here, not on `Workflow Runs` (`/admin/workflow-runs`). Runs show **Awaiting Approval**; the inbox clears the gate.

---

## 9) Bind from Scenario and Designer

1. Prefer a Scenario **approval strategy** slot so coverage and drift stay visible ([Create from Scenario](./create-from-scenario.md)).
2. Publish the strategy on `Approval rules` (`/admin/approval-strategy`).
3. In Designer, add **Approval** (blocking) or **HOTL** (notify, continue) and select the published strategy id.
4. Trigger a run; confirm a pause or inform on `Approvals` (`/admin/approvals`).

Ingest-time **Approval** on the workflow engine strip (**Required**) is a different gate: it can hold the run before the first canvas step. That is not a replacement for a strategy-backed **Approval** node.

IDE plugins can create or update strategies with `yaaif_approval_strategy_*` tools after session/auth — see [Create from an AI IDE](./create-from-scenario-ide.md).

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Designer cannot select a strategy | No **Published** version — publish the draft |
| Wrong people get the task | Approver source type/ref, conditions, **Priority**, active **Delegations** |
| Run sits on **Awaiting Approval** | Open `Approvals` (`/admin/approvals`) **Inbox** → **Open**; claim if required |
| Two strategies seem to fight | Same object type — compare **Priority** and conditions; use **Simulator** |
| HOTL still seems to wait | Confirm the canvas node is **HOTL**, not **Approval** |
| Consent tab has items | Session consent — not this strategy ([LLM Sessions](./llm-sessions-and-third-eye.md)) |
| Guardrail block with no reviewer | Publish a `GUARDRAIL_BLOCK` strategy and wire the policy path |

---

## Related

- [Workflows](./workflows.md) — Approval / HOTL nodes on the graph
- [Workflow Runs and ambient diagnostics](./workflow-runs.md) — run status while waiting
- [Create catalog objects from a Scenario](./create-from-scenario.md)
- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md)
- [Architecture](./architecture.md)
- [Guardrails](./guardrails.md)
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
