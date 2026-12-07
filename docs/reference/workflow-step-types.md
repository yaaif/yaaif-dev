---
title: "Ambient workflow step types"
---

# Ambient workflow step types

This guide explains when to use each orchestration step in the Workflow Designer palette. External REST/OData integrations stay at **Tool Call → MCP tool** — there is no raw HTTP step in core.

## Decision matrix

| Step (designer label) | Runtime `type` | Use when |
|----------------------|----------------|----------|
| **Set Context** | `action` | Copy or reshape workflow state (`signal.*` → `context.*`) without side effects |
| **Tool Call** | `tool_call` | Call a registered MCP tool (APIs, SAP, files, custom connectors) |
| **Trigger Workflow** | `trigger_workflow` | Start another ambient workflow from the graph (child run) |
| **Desktop Task** | `desktop_task` | Run a desktop-routable skill with explicit wait/fire-and-forget semantics |
| **Send Email** | `send_email` | Outbound email via configured mailbox + credential |
| **Send Teams** | `send_teams` | Proactive Teams text or adaptive card (non-blocking notify) |
| **Notify** | `notify` | In-app notification to a user (Admin UI bell / notification bus) |
| **Context Store** | `context_store` | CRUD/query/search_similar against tenant context-store (local tools) |
| **File Artifact** | `file_artifact` | Load, list, search, or share-link session files (local tools) |
| **Webhook** | `webhook_outbound` | HTTPS GET/POST/PUT/PATCH to an external URL (host allowlist + optional webhook-outbound credential) |
| **For Each** | `for_each` | Child workflow or sequential in-graph steps per collection item (capped iterations) |
| **Try / Catch** | `try` / `catch` | Structured retry region with catch routing (optional B2b) |
| **Skill** | `skill` | LLM/skill orchestration step (chat-style execution in ambient graph) |
| **IF / Switch** | `if` / `switch` | Branch on expression, legacy key path, or decision skill |
| **Approval / HOTL** | `approval` / `hotl` | Human-in-the-loop gate vs inform-only notify |
| **Wait / Merge / Error / Do Nothing** | `wait` / `merge` / `error` / `do_nothing` | Timing, join, failure path, terminal |

## Set Context vs Tool Call

- **Set Context** (`action`) only writes bindings into `context`. It does not call external systems.
- **Tool Call** invokes MCP with credential profiles and catalog-validated tool names.

Designer label **Set Context** replaces the legacy **Action** label; saved graphs still use `type: "action"`.

## Tool Call

- `tool_name` — catalog tool name, or `tool_name_from` — a state path (e.g. `context.claim.data.desktop_tool`) resolved at run time. Set exactly one. A resolved name must start with an entry of workflow policy `allowed_dynamic_tool_prefixes`; with no entries, dynamic names are rejected
- `arguments_from` — optional state path to an object used as the base arguments; `input_bindings` are applied on top of it
- `output_key` — receives `{ is_error, error, text, data, structured_content, metadata }`
- `tool_timeout_seconds` — default 120
- `wait_for_completion` — for desktop-worker tools. Ambient runs dispatch desktop tools asynchronously, so without this flag the node finishes with a `queued` placeholder. With it, the run waits (queued, `wait_external_resume`) until the worker's completion callback, then writes the real tool result to `output_key` before routing on. If no result arrives within `tool_timeout_seconds` plus 60 seconds, the node fails. Each desktop call uses two steps of the run's step budget
- `continue_on_tool_error` — when the tool returns `is_error`, write the result and route on instead of failing the node, so a later node (IF, a recording tool) can act on the failure. Transport errors still fail the node

## Expression branching (IF / Switch)

When no decision skill is linked, optional `expression` fields support comparator-only rules:

- IF: boolean — e.g. `context.invoice.total > 1000`
- Switch: route key — e.g. `signal.payload.status == "approved"`

Operators: `==`, `!=`, `>`, `<`, `exists`, `empty`, or a bare path (truthy).

Legacy `condition_key` / `switch_key` paths still work when `expression` is empty.

Designer **branch mode** (`decision_skill` | `expression` | `legacy_key`) controls which path the runtime evaluates. Expression mode ignores a linked decision skill even if one is configured.

## Trigger Workflow

Config highlights:

- `target_workflow_id` — child workflow (cannot equal parent workflow ID)
- `input_bindings` — map parent context into child `input_vars`
- `wait_mode` — `fire_and_forget` (default) or `wait_for_completion` (parent pauses until child terminal state; event-driven resume when child completes)
- `fail_on_child_failure` — when waiting for completion, fail the parent if the child ends `failed` or `cancelled` (default false)
- `output_key` — writes `{ child_run_id, accepted, queued, ... }`

Optional workflow **policy** field `allowed_child_workflow_ids` restricts which child workflow IDs trigger nodes may target when the allowlist is non-empty.

## Error node

- `error_mode` — `fail_fast` (default, fails the run) or `record_and_continue` (writes error payload to `output_key` and continues)
- `message` — human-readable failure reason
- `output_key` — defaults to `context.workflow_error` when using `record_and_continue`

## Notify (in-app)

- `target_user_id` or `target_user_binding`
- `title`, `message`, optional `message_bindings`
- `notification_type` — optional; defaults to `{notification_type_base}.workflow_notify`
- `continue_on_error` (default true)

Requires notification-service connectivity (same client used for run-completion notifications).

## Desktop Task

Wraps skill dispatch with explicit desktop semantics:

- `skill_id` — desktop-routable skill
- `dispatch_mode` — `wait_for_completion` (default) or `fire_and_forget`
- `output_key` — includes `desktop_run_id` when dispatched

Equivalent to a Skill node with `desktop_dispatch_mode`, but clearer in the designer.

Prefer **Trigger Workflow** over MCP `trigger_ambient_workflow` inside ambient graphs — the executor calls `IngestSignalForTrigger` directly with parent run metadata.

## Send Teams

- `delivery_mode`: `text` or `adaptive_card`
- Target via static `conversation_id` or `conversation_id_binding`
- Message via `text`, `text_bindings`, or optional composer skill
- `continue_on_error` (default true) for non-blocking notifications

Requires Teams integration configured for the tenant.

## Context Store

Native step wrapping context-store local tools (`context_store_object`, `context_get_object`, etc.).

- `operation` — `store`, `get`, `update`, `query`, `search_similar`
- `entity_type`, `object_id` / `object_id_binding`, `query_bindings`, `payload_bindings`
- `output_key`, optional `continue_on_error`

Requires Context Store enabled for the tenant.

## File Artifact

- `operation` — `load_context`, `list`, `search`, `share_link`, `reply_origin`
- File refs via `file_id`, bindings, or `query_bindings` (search)
- `reply_origin` sends the `query_bindings` entry mapped to `message` back to where the file was uploaded (chat session,
  Teams conversation, Lark chat; other channels such as email are reported as `skipped`). Requires `file_id`/`file_id_binding`.
  Typical use: a workflow triggered by the `file.ready` signal (source `file`, see `agent-service/docs/file-extraction-pipeline.md`)
  whose last step replies with the result. The delivery appears on the file's processing timeline as `deliver:<channel>`.
- `output_key`, optional `continue_on_error`

## Webhook (outbound)

- `url` or `url_binding` (HTTPS only at runtime; SSRF guards apply)
- `method` — `GET`, `POST` (default), `PUT`, or `PATCH`
- `timeout_seconds` — 1–120 (default 15)
- `expected_status_codes` — optional comma-separated list (empty accepts 2xx/3xx). Response body is stored on `output_key` (capped at 8KB)
- `headers_bindings`, `body_bindings` (must not set auth/secret headers such as `Authorization`, `Cookie`, `X-Api-Key`)
- Optional `credential_id` (alias `credential_profile`) — OpenBao credential kind `webhook-outbound` with `bearer_token` and/or `hmac_secret` (kind is verified at runtime)
- Optional `hmac_header_name` (default `X-Webhook-Signature`)
- Context secret bindings (`bearer_token_binding`, `hmac_secret_binding`) are rejected — keep tokens out of workflow context
- Workflow policy `allowed_webhook_host_suffixes` restricts hosts when non-empty (edit on the designer **Policy** tab)
- Delivery dedup channel: `workflow_webhook`
- Optional per-step `retry_policy` on side-effect nodes

## For Each

- `collection_binding` — must resolve to an array
- `child_workflow_id` — child triggered per item
- `mode` — `child_workflow` (default) or `sequential` (run `body_node_ids` in this graph per item; a step cannot belong to two sequential For Each bodies)
- `wait_mode` — `fire_and_forget` (default) or `wait_for_completion` (sequential; parent pauses until each child completes)
- `max_concurrency` — optional in-flight child cap (1–50). Fire-and-forget defaults to unlimited; wait mode defaults to 1
- `child_wait_timeout_seconds` — 30–86400 (default 3600). Fails the parent if children are still running after this timeout, including `wait_for_completion`
- `checkpoint_every` — sequential mode only; pause/resume after N items (default 1, `0` disables)
- `fail_on_child_failure` — fail parent if a child ends `failed` or `cancelled`. In fire-and-forget the parent pauses until remaining children are terminal, then applies the policy
- `max_iterations` — default 50, hard cap 200; workflow policy `max_for_each_iterations` can lower the cap further
- `item_key`, `index_key`, `input_bindings`, `output_key`
- Respects `allowed_child_workflow_ids` policy

## Try / Catch

- **Try** — `catch_node_id`, `max_attempts` (≤ 5); marks a retry region
- **Catch** — records error payload (`record_and_continue` semantics) and continues

Designer warns when a catch node is orphaned or when try has no graph path to catch (catch is still invoked on failure).

## Step retry policy

Side-effect nodes (`tool_call`, `send_email`, `send_teams`, `notify`, `webhook_outbound`, `context_store`, `file_artifact`) support optional:

```json
"retry_policy": {
  "max_attempts": 3,
  "backoff_seconds": [5, 30, 120],
  "retry_on": ["timeout", "5xx", "rate_limit"]
}
```

Async worker re-queues the same step with backoff (does not restart the whole run).

## Non-goals (unchanged)

- Raw HTTP API step for arbitrary APIs — use Tool Call + MCP
- Inbound webhook step — use trigger rules
- Unbounded for-each — iteration caps enforced

See workflow-advanced-steps-roadmap.md for history and workaround patterns.

## Related docs

- [Ambient workflow trigger tool](./ambient-workflow-trigger-tool.md)
- Example packs:
  - `examples/workflow-packs/child-trigger-workflow-pack/` (includes fire-and-forget and wait-for-completion parent samples)
  - `examples/workflow-packs/send-teams-workflow-pack/`
  - `examples/workflow-packs/context-store-workflow-pack/`
  - `examples/workflow-packs/file-artifact-workflow-pack/`
  - `examples/workflow-packs/webhook-outbound-workflow-pack/`
  - `examples/workflow-packs/webhook-outbound-auth-workflow-pack/` (bearer + HMAC via `webhook-outbound` credential)
  - `examples/workflow-packs/for-each-workflow-pack/`
  - `examples/workflow-packs/context-file-toolcall-workflow-pack/` (Tool Call workaround)

## Load example workflow packs (local)

From the repo root, import a pack JSON through the Admin UI **Workflow Designer** or via the ambient workflow API. Quick smoke with curl (replace tenant, token, and agent IDs):

```bash
PACK=examples/workflow-packs/for-each-workflow-pack/ambient-workflows/for-each-child-parent-wait.json
curl -sS -X POST "$YAAIF_API_BASE/api/v1/ambient/workflows" \
  -H "Authorization: Bearer $YAAIF_TOKEN" \
  -H "X-Tenant-ID: $YAAIF_TENANT_ID" \
  -H "Content-Type: application/json" \
  --data-binary @"$PACK"
```

Use `yaaif_ambient_workflow_create` from the Cursor plugin when developing against a live tenant catalog.

Bulk import with the helper script (requires `YAAIF_API_BASE`, `YAAIF_TOKEN`, `YAAIF_TENANT_ID`):

```bash
chmod +x scripts/ambient/load-workflow-pack.sh scripts/ambient/for-each-wait-load-test.sh
./scripts/ambient/load-workflow-pack.sh examples/workflow-packs/webhook-outbound-auth-workflow-pack/ambient-workflows/webhook-outbound-auth-sample.json
```
