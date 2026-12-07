---
title: "trigger_ambient_workflow: firing ambient workflows from a skill"
---

# trigger_ambient_workflow: firing ambient workflows from a skill

Reference for skill authors who want a chat or desktop agent to hand off to
an ambient workflow mid-conversation or mid-task, instead of waiting for a
schedule/webhook/event signal.

## Tools

Both are `agent-service` local MCP tools — no separate setup, available in
every chat session and every desktop-worker task automatically.

- **`list_ambient_workflows`** — read-only. Returns `id`, `name`,
  `description`, `enabled`, `ambient_agent_id`, `requires_approval` for
  workflows in the caller's tenant (enabled-only by default; pass
  `include_disabled: true` to see disabled ones too, or `query` to
  substring-match name/description). Use this to look up a workflow's id;
  `trigger_ambient_workflow` takes an explicit id, not a name.
- **`trigger_ambient_workflow`** — starts a run. Required args:
  `ambient_workflow_id`, `reason` (why the run is being started — stored on
  the run for audit). Optional: `event_type`, `entity_type`, `entity_id`,
  `input_vars` (object, passed through as run inputs).

## What happens when you call it

The workflow's existing guardrails apply exactly as they do for
schedule/webhook triggers — nothing is bypassed:

- `requires_approval` on the workflow/ambient agent config still routes to
  the approval inbox instead of running immediately.
- Cooldown/dedupe windows on the workflow's trigger rules still apply.
- A skipped run (cooldown, dedupe, disabled workflow) is **not** an error —
  the tool returns `status: "skipped"` with a `reason` string so the agent
  can explain to the user why nothing happened.

A successful call returns `status: "ok"` and a `run_id`. Runs started this
way carry `signal_source = "agent"` (`trigger_origin = "agent"` in the admin
UI's Runs view), distinct from `schedule` / `webhook` / `manual` runs.

To **resume a timed wait** on an existing run (wait node's
`resume_event_type`), prefer the durable local tool
`ambient_workflow_operation` with `operation_kind=resume_signal` or
`tool_then_resume_signal` and an explicit `run_id`. You can still use
`trigger_ambient_workflow` with that event type and a correlation
`entity_id` / `input_vars` string. See
ambient-wait-resume.md and
[ambient-workflow-operations.md](./ambient-workflow-operations.md).

## Authorization

By default any agent in the tenant can trigger any enabled workflow it can
see. To restrict a specific workflow to a set of caller agents, set
`allowed_caller_agent_ids` in the workflow's policy — either via the
**Trigger Authorization** field on the workflow's Overview tab in Admin UI
(comma-separated agent ids), or directly through the workflow update API's
`policy` object:

```json
{ "allowed_caller_agent_ids": ["support-agent", "billing-agent"] }
```

An empty or absent list means unrestricted. A caller not on the list gets a
`trigger ambient workflow: ... not authorized ...` error instead of a run.
`list_ambient_workflows` also hides workflows the calling agent isn't
authorized for.

Setting `allowed_caller_agent_ids` is validated against the tenant's actual
agent ids at save time (both create and update) — a typo'd id is rejected
with a validation error rather than silently locking every caller out.

## Rate limit

`trigger_ambient_workflow` additionally enforces its own rate limit scoped to
(tenant, caller agent, target workflow) — default: 5 calls per minute per
triple — independent of the workflow's own cooldown. Scoping by workflow too
(not just tenant+agent) means a dispatcher agent legitimately triggering
several different workflows in a burst isn't penalized, while a runaway
prompt loop that varies `entity_id` on every call against the *same*
workflow to dodge its cooldown still gets caught.

By default this limit is in-process per agent-service replica. For an
accurate limit across all replicas, enable the Redis-backed counter:

| Env | Default | Notes |
|-----|---------|-------|
| `AMBIENT_TRIGGER_REDIS_RATE_LIMIT_ENABLED` | `false` | Uses the same `REDIS_ADDR` / `REDIS_PASSWORD` / `REDIS_DB` / `REDIS_TIMEOUT` as other Redis-backed guards |
| `AMBIENT_TRIGGER_REDIS_RATE_LIMIT_PREFIX` | `agent:ambient_trigger:ratelimit:v1` | Redis key prefix |

On any Redis error (timeout, connection failure) the limiter fails open to
the in-process counter for that call rather than blocking or erroring.

## Example skill usage

```
1. Call list_ambient_workflows with query="refund" to find the workflow id.
2. Call trigger_ambient_workflow with:
   ambient_workflow_id: "<id from step 1>"
   reason: "Customer requested refund escalation beyond agent's authority"
   entity_type: "order"
   entity_id: "<order id>"
   input_vars: { "order_id": "<order id>", "customer_id": "<customer id>" }
3. Report the returned status to the user: if "ok", reference the run_id;
   if "skipped", relay the reason plainly (e.g. "already escalated
   recently").
```

## Workflow graph steps vs this MCP tool

For **ambient workflow graphs** (Admin UI Workflow Designer), prefer platform step types over calling this tool from a `tool_call` node:

| Goal | Designer step | Notes |
|------|---------------|-------|
| Copy state only | **Set Context** (`action`) | No external calls |
| Start a child workflow | **Trigger Workflow** (`trigger_workflow`) | Calls ingest directly; optional `wait_for_completion` + `fail_on_child_failure`; restrict targets with `policy.allowed_child_workflow_ids` |
| Desktop automation | **Desktop Task** (`desktop_task`) | Explicit skill + wait/fire-and-forget dispatch |
| External APIs | **Tool Call** → MCP | Includes this tool when needed from chat/desktop skills |
| Email | **Send Email** (`send_email`) | Mailbox + outbound credential |
| Teams notify | **Send Teams** (`send_teams`) | Proactive text or adaptive card; non-blocking |
| In-app user notify | **Notify** (`notify`) | Platform user bell / notification bus; not Teams |
| Failure path | **Error** (`error`) | `fail_fast` (default) or `record_and_continue` |
| Context Store (today) | **Tool Call** → `context_*` local tools | Native `context_store` step planned — see workflow-advanced-steps-roadmap.md |
| Files / artifacts (today) | **Tool Call** → `files_*`, `file_load_context` | Native `file_artifact` step planned |

Example pack (Tool Call workaround): `examples/workflow-packs/context-file-toolcall-workflow-pack/`

See [workflow-step-types.md](./workflow-step-types.md) for the full decision matrix.

**Set Context** is the designer label for runtime type `action` — it maps workflow paths into `context.*` and does not call external systems.

