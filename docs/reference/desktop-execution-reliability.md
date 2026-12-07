---
title: "Desktop execution reliability"
---

# Desktop execution reliability

Desktop runs remain pinned to the authorized skill. The following controls are generic runtime capabilities; business-specific rules belong in skill frontmatter.

## Input preflight and tool contracts

A skill may declare this optional contract:

```yaml
desktop_execution:
  input_path: inputs
  input_schema:
    type: object
    required: [record_id]
    properties:
      record_id:
        type: string
        minLength: 1
  tool_contracts:
    records_read:
      success_field: valid
      success_equals: true
      operation_key_paths: [record_id]
      progress_paths: [revision]
```

`input_path` is a dot-separated path in the desktop run input payload. Omit it to validate the whole payload. Schema validation happens after the authorized skill bundle is fetched and before MCP startup or any model call. It never applies defaults or synthesizes inputs. External schema references are not fetched. Missing required fields return `needs_input`; invalid supplied values return `failed` with `invalid_business_input`. Missing-field paths are collected for object properties, arrays and `allOf`; other schema violations still fail validation without guessing a missing-field list.

Tool contract keys match invocation names exactly, including any server-qualified alias. `success_field` selects a field in structured tool output and compares it with `success_equals`. Explicit business failures and MCP errors always fail. Without a success contract, the runtime uses MCP error state plus explicit structured business-failure output for compatibility.

`operation_key_paths` projects stable arguments into an operation fingerprint. If omitted, all arguments are fingerprinted. `progress_paths` projects structured output fields that demonstrate progress; volatile response data is otherwise excluded. Repeating the same operation without declared progress cannot reset the no-progress limit. Argument values, output bodies and credentials are not written to the durable invocation table.

## Durable invocation journal

The worker commits a `tool_invocations` row with status `started` before calling the tool. If the insert fails, dispatch is prohibited. Tool returns are recorded as `completed`, `failed`, or `business_failed`. A crash, panic or completion-write failure can leave a `started` row; its external effect is unknown. Restart recovery preserves these rows and previous run diagnostics, fails the interrupted run and never replays an uncertain invocation.

Counters separate successful calls, failed calls, transport completions and business failures. `tool_execution_ms` remains a compatibility field for summed durations; `cumulative_tool_execution_ms` makes that meaning explicit. `tool_active_wall_ms` unions overlapping execution intervals. Model calls are ordered by start time.

## Durable terminal reporting

Local terminal state and a `terminal_report_outboxes` entry are committed atomically. The outbox sends a stable `terminal_report_id` with the saved result. Delivery retries only reporting, never model or tool execution. Claims expire after one minute and carry a unique fencing token. Only the current, unexpired token may finalize delivery, schedule a retry or emit a reconciliation audit; stale attempts leave the newer record untouched. Each report request is bounded to 30 seconds. Retry delay increases by two seconds per attempt, capped at 60 seconds. The dispatcher checks for due entries every two seconds.

After a lost response, the control plane accepts a duplicate only when the saved terminal report ID, worker and terminal status agree. A conflicting report or an expired/invalid lease produces `reconciliation_required` in the local outbox and a `run.terminal_report_reconciliation_required` audit event. These entries are not retried automatically, and historical control-plane outcomes are not rewritten. Authentication failures other than lease rejection remain retryable.

Leased runs use the durable control-plane path rather than separately forwarding chat completion while delivery is pending. The control plane remains responsible for downstream callbacks. Final HTTP reporting duration is retained locally after the request completes; the request cannot contain its own completed duration.

## MCP startup

At most three required MCP servers bootstrap concurrently. Results merge in catalog order, preserving deterministic tool-alias selection. Every initialization exit releases waiting callers; waiters can cancel independently. Sessions created before cancellation are closed.

## Rollout

Automatic worker database migration adds the journal and terminal-report outbox tables. Deploy control-plane report-id compatibility first, then the worker. Verify both build identities and run a synthetic, non-mutating canary. The local test suite covers startup cancellation/concurrency, journal persistence, restart recovery, terminal reporting retries/conflicts, preflight and declared tool outcomes.

No SAP skill changes, production SAP replays, model replacements, timeout increases or historical status rewrites are required.
