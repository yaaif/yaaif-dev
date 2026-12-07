---
title: "Ambient workflow operations (Kafka control plane)"
---

# Ambient workflow operations (Kafka control plane)

Use-case-agnostic durable operations for ambient workflows. Domain tool names
and event types belong in skills / workflow JSON — never in kafkatypes or
agent-service ambient core.

## Process contract

**agent-service** owns Postgres schema (`AutoMigrate`) and the skills tree
(seed, git bootstrap, snapshot). **ambient-worker** consumes Kafka command
topics plus shared run-state tables (`ambient_runs`, step/operation/signal
outboxes, leases). It does not migrate or write the skills repo. Optional
S2S catalog reads use `AGENT_SERVICE_BASE_URL` →
`/api/internal/catalog/*` (workflow, agent, skill, skill-file tree/content,
workflow_design). When that URL is set and `AGENT_SKILLS_DIR` has no local
`SKILL.md` packs (typical Helm worker with no skills PVC), the worker
materializes tenant skill packs over HTTP into a process-local cache. Helm may
still set `AGENT_SKILLS_DIR`; a skills volume is not required. Step execution
stays in the worker (chat + MCP).

## What uses Kafka vs not

| Path | Kafka? |
|------|--------|
| In-graph node steps (async mode) | `ambient-workflow-step-command` |
| Signal start / wait resume | `ambient-signal-ingest-command` |
| Durable chat ops (mutate + resume) | `ambient-workflow-operation-command` |
| Approval gate decisions | `approval-decision-events` |
| Chat discovery / status reads | No — sync MCP/local tools |
| Timed wait park | DB (`next_attempt_at`) |

Kafka is a delivery bus, not the system of record. Command consumers persist
into Postgres within seconds; telemetry and user-audit consumers flush into
ClickHouse. Broker logs then expire (or compact) by **topic class** in
`scripts/kafka/create-topics.sh` (`KAFKA_TOPIC_CLASS_PROFILE=local|prod`):
latest-value (heartbeat/plugins), command-queue (12h local / 24h prod),
telemetry-buffer and audit-buffer (24h local / 48h prod), notifications (6h),
request-reply (2h), CDC replay and DLQs (7d). Long-term retention is
`USER_AUDIT_RETENTION_DAYS` and Telemetry Ops in ClickHouse — never Kafka.

Signal admission does not fall back to in-process execution when Kafka is
configured. It commits `ambient_signal_ingest_outbox` first and returns the
durable reference; the dispatcher publishes after a broker acknowledgement.
Direct synchronous ingestion remains only for deployments where Kafka is not
configured. Chat workflow operations retain their synchronous happy path, with
the operation outbox as the crash-recovery boundary.

## Durable choreography boundaries

| Boundary | Durable record | Completion rule |
|---|---|---|
| API/MCP signal → Kafka | `ambient_signal_ingest_outbox` | Broker acknowledged publish |
| Run → step command | `ambient_workflow_step_tasks` + `ambient_workflow_step_outbox` | Broker acknowledged publish; task deduplicates execution |
| Awaiting approval → approval-service | `ambient_approval_intent_outbox` | A scoped pending approval exists |
| Terminal run → notification/Teams | `ambient_run_delivery_outbox` | All configured channel deliveries complete |
| Chat operation → worker | `ambient_workflow_operation_outbox` | Operation phase and result are checkpointed |

Terminal run state, lifecycle event, state-machine terminal block, and delivery
intent are committed in one database transaction. Exhausted step publication
atomically fails the step task and either requeues or terminally fails its
fenced run, so a run cannot remain indefinitely `running` with an unpublished
step.

Kafka remains at-least-once. Consumer-side task/operation records and stable
provider idempotency keys turn redelivery into idempotent processing. A poison
control message is committed only after its DLQ publish is broker-acknowledged;
if the DLQ is unavailable, its source offset remains uncommitted.

## Execution model

1. **Chat `Submit`** enqueues outbox, executes synchronously (phase checkpoints),
   marks `delivered`. Happy path does not depend on Kafka.
2. **Crash recovery** leaves incomplete rows `pending`. Outbox dispatcher
   publishes once → `sent`. Worker consumer executes from
   `execution_phase` (`tool_done` / `resume_done`) so MCP mutate is not repeated.
3. **Permanent failure** (max attempts / invalid payload) → `failed` +
   `ambient-workflow-operation-dlq`.

## One topic per command type

**Do not** create a Kafka topic per node or per workflow. Node identity lives
in the message (`node_id`, `step_seq`). Parallelism uses partitions; per-run
ordering uses the partition key `ambient-run:<run_id>`.

## Operation kinds

Local tool: `ambient_workflow_operation`

| `operation_kind` | Behavior |
|------------------|----------|
| `tool_only` | Call MCP `tool_name` + `tool_arguments` |
| `resume_signal` | Ingest resume signal (wake wait) |
| `tool_then_resume_signal` | Mutate then resume |

Resume event resolution:

1. Explicit `signal_event_type`, else
2. Run context `workflow_pause_resume_event_type`, else
3. Wait node on the run's `workflow_pause_node_id`, else
4. Sole `resume_event_type` on the workflow graph (require override if multiple)

When `run_id` is set, wake **only that run** (parallel isolation).

Pass a stable `delivery_key` (e.g. `close:<run_id>:<entity_id>`) for OpenUI
idempotency.

## AuthZ

- Workflow `allowed_caller_agent_ids` (same as `trigger_ambient_workflow`).
- When a skill is active, `tool_name` must be in that skill's `allowed-tools`.
- `run_id` must belong to the tenant (and `ambient_workflow_id` when both set).

## Ops

- `GET /agent/api/ambient/operation-outbox?status=pending|sent|failed`
- `POST /agent/api/ambient/operation-outbox/retry` with optional `delivery_key`
- `GET /agent/api/ambient/step-outbox?status=pending|processing|failed|delivered`
- `POST /agent/api/ambient/step-outbox/retry` with body `{"id":"..."}`
- `GET /agent/api/ambient/signal-ingest-outbox?status=...`
- `POST /agent/api/ambient/signal-ingest-outbox/retry` with body `{"id":"..."}`
- `GET /agent/api/ambient/approval-intent-outbox?status=...`
- `POST /agent/api/ambient/approval-intent-outbox/retry` with body `{"id":"..."}`
- `GET /agent/api/ambient/delivery-outbox?status=...`
- `POST /agent/api/ambient/delivery-outbox/retry` with body `{"id":"..."}`
- Admin UI: Workflow Runs → **Operation outbox** tab (`?ar_view=outbox`)
- Replay DLQ: `scripts/kafka/replay-workflow-operation-dlq.sh`
- Metrics: `ambient_workflow_operation_outbox`,
  `ambient_workflow_operation_outbox_oldest_age_seconds`,
  `ambient_workflow_operation_dlq_total`,
  `ambient_durable_outbox_rows{outbox,status}`, and
  `ambient_durable_outbox_oldest_age_seconds{outbox}`
- Structured logs + DB table `ambient_workflow_operation_audit_events`
  (`event=ambient.workflow_operation`)
- Rate limit: in-process (+ optional Redis via
  `AMBIENT_OPERATION_REDIS_RATE_LIMIT_ENABLED`)

### Kafka isolation and DLQs

The configured base consumer group is split by workload:

- `<group>.ingest`: signal ingestion and approval decisions
- `<group>.operations`: durable workflow operations
- `<group>.steps`: workflow step commands

This prevents a hot data-plane step topic from delaying low-volume control
messages. Configure and provision these poison-message topics:

- `KAFKA_AMBIENT_SIGNAL_INGEST_DLQ_TOPIC` (default `ambient-signal-ingest-dlq`)
- `KAFKA_APPROVAL_DECISION_DLQ_TOPIC` (default `approval-decision-dlq`)
- Existing step and operation DLQs remain
  `ambient-workflow-step-dlq` and `ambient-workflow-operation-dlq` by default.

Run `scripts/kafka/create-topics.sh` during provisioning so all required topics
exist before consumers start.

### Payload protection and state ownership

Set `AMBIENT_OUTBOX_ENCRYPTION_KEY` in production to a 32-byte AES key (raw,
hex, or base64). Commands and operation results are stored as AES-256-GCM JSON
envelopes; legacy plaintext rows remain readable during rollout. An invalid
configured key fails closed.

Workflow engine cursor/orchestrator/approval keys live in
`ambient_runs.engine_state_json`; `context_json` is business context only.
Startup migration backfills legacy engine keys, strips their context copies,
and records `engine_state_version=1`. Reads retain a legacy fallback for rows
that have not yet passed through the migration.

## Run queue, scaling and shutdown

Queued runs live in `ambient_runs` (`status = queued`); there is no fixed
queue size. Each worker has `AMBIENT_WORKER_MAX_CONCURRENT` claim slots and
claims only as many due runs as it has free slots, every
`AMBIENT_WORKER_POLL_INTERVAL`. A long run holds only its own slot. Claims
use `FOR UPDATE SKIP LOCKED`, so replicas take disjoint runs. Lease
recovery, approval sync (leader-locked) and the queue gauges run beside the
claim loop and never wait on a run.

Fairness and admission:

- Candidates are round-robined by tenant. `AMBIENT_WORKER_TENANT_MAX_INFLIGHT`
  optionally caps running runs per tenant across workers.
- A run held back by the credits or token-budget gate gets `next_attempt_at`
  pushed out by `AMBIENT_WORKER_GATE_BACKOFF` (jittered) and an error
  `claim deferred: ...`, so it stops occupying the scan window.
- Admission takes the per-agent advisory lock only when the agent has
  `max_runs_per_hour` or `max_tokens_per_day`; otherwise the open-run unique
  index arbitrates and a duplicate signal attaches to the existing run.

Claims are fair across tenants on Postgres: each pass lists the tenants with
queued runs (index skip-scan), starts from a tenant that rotates every pass,
and takes each tenant's oldest few due runs, so one tenant flooding the
queue cannot hold the whole scan window.

Scaling knobs: raise `AMBIENT_WORKER_MAX_CONCURRENT` (sync claims) or
`AMBIENT_WORKER_STEP_CONSUMERS` (async steps), or add replicas (KEDA on
step-topic lag). Watch `ambient_worker_oldest_queued_age_seconds`,
`ambient_worker_inflight_runs` and
`ambient_worker_claim_gate_rejected_total{reason}`.

Shutdown: on SIGTERM a worker stops claiming and lets runs finish within
`AMBIENT_WORKER_SHUTDOWN_TIMEOUT`. Runs still going at 90% of the budget are
aborted and requeued immediately **without spending an attempt**
(`ambient_worker_shutdown_released_total`). A pod killed before that write
leaves the run `running` until its lease expires
(`AMBIENT_WORKER_LEASE_DURATION`), when another worker recovers it. Keep
`terminationGracePeriodSeconds` above the shutdown timeout.

Parallel branches: a branch that reaches a terminal node, or a
wait/approval node, while sibling branches are still in flight ends or
parks only itself; the last branch to settle completes the run or applies
the parked pause (approvals first). In-flight branches are read from
`ambient_workflow_step_tasks`.

Tool servers: `AMBIENT_MCP_SERVER_MAX_INFLIGHT` caps concurrent `tool_call`
steps per MCP server per process, and `AMBIENT_MCP_SERVER_BREAKER_THRESHOLD`
opens a per-server breaker. A saturated or broken server requeues the step
with backoff instead of holding a consumer.

Step locks: the worker executing a step refreshes its task lock every 30s.
Another worker takes a step over once the lock has gone
`AMBIENT_WORKFLOW_STEP_TASK_TTL` (default 3m) without a refresh, so a crashed
worker's step is retried within minutes. A completed step whose successors
were never published (the worker died in between) is re-routed on retry
without re-running its effect. Claims from builds without the heartbeat keep
the old 35m takeover, so a rolling deploy cannot steal a live step.

Approval timeouts: an approval node may set `approval_timeout` (for example
`48h`, or seconds). A gate still pending past it is rejected as
`system:approval-timeout`, its approval-service instance is cancelled, and
the gate follows a `timeout` edge if it has one, else its rejected edge
(`ambient_approval_timeouts_total`).

Sync path: when the Kafka step runtime is not ready (and
`AMBIENT_SYNC_WORKFLOW=1`), the in-process walker also finishes sibling
branches before applying a pause, re-enters other paused branches on the
next walk, and does not re-run completed side-effecting nodes on resume.

Managing the knobs: YAAIF Settings > Platform > Ambient edits the queue,
execution and retention settings above (runs per worker, poll interval,
per-tenant cap, gate backoff, attempts, step timeout, step takeover, MCP
caps and breaker, retention, paused expiry, compaction). They apply to every
tenant, so only the platform tenant can change them; every replica picks
up a change within about 15 seconds without a restart. The environment
variables remain the defaults (an empty field uses them).

Schema upgrades: every service migrates its database on boot. One replica
applies the DDL under a database lock while the others wait; a newer stamped
revision is accepted so older pods keep serving during a rolling deploy. Set
`YAAIF_SCHEMA_MIGRATE_ON_BOOT=false` to rely only on the Helm migrate Job.
Docker Compose and the Linux installer no longer ship one-shot `*-migrate`
containers: each service migrates its own database when it starts.

One-time rollout note (agent-service schema revision 39): pods built before
migrate-on-boot require an exact revision match. When the first release with
migrate-on-boot rolls out, old agent-service and ambient-worker pods turn
not-ready once the new revision is stamped, and only for that rollout. Roll
agent-service with `maxUnavailable: 0` (the chart default) so new pods are
ready before old ones drain, and expect old ambient workers to stop claiming
until they are replaced. Later upgrades keep old pods ready.

The Helm migrate Jobs (`*-migrate`) take the same database lease as booting
pods, so a Job and a new pod never run DDL at the same time; the Job always
re-applies migrations to repair drift and never touches a newer revision.
Pods migrate before they listen, so each migrating service (and the ambient
worker, which waits for the revision) has a `startupProbe` allowing 15
minutes; raise `failureThreshold` for very large tables. Watch
`yaaif_schema_boot_total{outcome="failed"}`, `yaaif_schema_boot_migrate_seconds`
and `yaaif_schema_boot_lease_takeovers_total` (alerts in
`observability/prometheus/alerts/schema-boot.yml`).

Settings drift: `ambient_runtime_settings_version` is the settings version
each agent-server and ambient-worker process applies.
`AmbientRuntimeSettingsDrift` fires when replicas disagree for 5 minutes.
YAAIF Settings > Ambient Workers also lists each live replica (by
`SERVICE_INSTANCE_ID`) with the version it applies, and the recent changes
(who changed which setting from what to what); the tenant panel shows that
tenant's override history. API: `GET /api/ambient/runtime-settings/status`
and `/history` (`?scope=tenant`).

Run retention reloads the stored settings at the start of every pass and
skips the pass if they cannot be read, so a tenant that keeps runs longer
than the platform never loses them to a replica that has not loaded the
overrides yet.

Workflow state blocks store each block's change from the previous block,
with a full snapshot (keyframe) every 20 blocks or sooner when a delta would
exceed half the state; node outputs copied into both context and metadata
are stored once. A run with an 8 KB trigger payload stores about 1.2 KB per
block instead of 6.8 KB. Reads return the full
state. Block retention now removes a run's chain only once every block in
it is past the cutoff.

### Stuck runs

`GET /api/ambient/stuck-runs?limit=100` (ambient read permission) lists
runs with a reason:

| Reason | Meaning | Action |
|---|---|---|
| `running_past_lease` | Worker died; the lease expired | Recovered automatically on the next housekeeping pass; if it persists, check that a worker is up (`AmbientWorkerDown`) |
| `queued_overdue` | Due over 15 minutes and not claimed | Workers saturated or gated; scale or inspect `claim deferred` errors |
| `paused_long` | Paused (external/desktop wait) over a day | Resume via the integration, `heal-resume`, or stop. Runs paused beyond `AMBIENT_PAUSED_RUN_MAX_DAYS` are cancelled (`paused_expired`) |
| `awaiting_approval_without_request` | No pending approval request row | The approval sync heals these; check approval-service |

### Retention

A leader-locked hourly job deletes terminal runs older than
`AMBIENT_RUN_RETENTION_DAYS` (default 90) together with their deliveries,
approval requests, step tasks/outbox and state blocks. Operation audit
events and the lifecycle outbox keep their own retention.
`AMBIENT_RUN_COMPACT_AFTER_DAYS` (default off) drops trace and definition
snapshots of older terminal runs. Set a knob to `0` to disable it.

### Control DLQs

Poison signals and approval decisions are dead-lettered to
`ambient-signal-ingest-dlq` and `approval-decision-dlq` (alert
`AmbientControlDLQMessages`). Fix the cause, then:

```bash
scripts/kafka/replay-ambient-control-dlq.sh --dlq-topic ambient-signal-ingest-dlq --dry-run
scripts/kafka/replay-ambient-control-dlq.sh --dlq-topic approval-decision-dlq
```

Step and operation DLQs keep `replay-workflow-dlq.sh` and
`replay-workflow-operation-dlq.sh`. Alert rules for the queue live in
`observability/prometheus/alerts/ambient-queue-stability.yml`.

## agent-service vs ambient-worker-service

Same ambient package. API/chat submits; ambient-worker consumes
ingest, operation, and step topics and runs the outbox dispatchers.

Chat `SubmitAmbientWorkflowOperation` executes the MCP `tool_name` phase
**synchronously on agent-service** (so the chat turn gets `ambient_resumed`).
Both entrypoints must call `SetToolService(NewMCPToolCallerAdapter(toolSvc))`:

- **agent-server** — required for the chat happy path and local outbox re-exec
- **ambient-worker** — required for Kafka crash recovery and in-graph `tool_call` nodes

If agent-server omits that wiring, tool-bearing operations fail with
`tool service is unavailable`.

## Mid-chain orchestrator failure (Gate reopen)

When an **orchestrator-internal** step fails (e.g. `nfa-note`), the engine
stores `orchestrator_resume_node_id` and retries that node instead of
replaying from the step-graph entry. Older builds restarted from the entry
and could reopen an already-approved gate (second RFP-release card) while
`workflow_async_last_error` still pointed at the mid-chain tool.

### Heal a run stuck on a spurious second Gate 1 (example `3207e471`)

Symptoms: run `awaiting_approval` at `approve-rfp-release` with
`approval_gate_visits.approve-rfp-release >= 2`, canvas shows a later node
`FAILED` (e.g. `nfa-note`), and a new Gate 1 inbox card (new Draft Doc id).

1. **Do not approve** the second Gate 1 card — that republishes RFP.
2. Deploy agent-service / ambient-worker with the resume-cursor + NFA binding
   fixes; re-seed
   `procurement-sourcing-rfp-to-vendor` if the DB workflow graph is stale
   (`scripts/ambient/seed-procurement-workflows.sh`).
3. Cancel or reject the spurious pending Gate 1 approval instance in
   Approval Inbox (leave the earlier approved Gate 1 alone).
4. In Admin → Workflow Runs, set context
   `orchestrator_resume_node_id` to the failed internal node (`nfa-note`) if
   missing, clear `workflow_pause_*` / `approval_pending_node_id` for the
   bogus gate, then **Retry step** (orchestrator) — not full **Retry run**.
5. Confirm the run pauses at Gate 2 (`approve-vendor` /
   `procurement.vendor_selection`).

## Heal resume (stuck cursor)

Use **Heal Resume** when Retry Step is the wrong tool: the run is
`failed` / `paused` / `queued` / `skipped` / `cancelled` /
`awaiting_approval`, the snapshot still has the target node, and you
want to re-queue from that node without wiping try-stack /
approval-visit history the way a full retry does.

1. Open Admin → Workflow Runs → the run → Overview.
2. Click **Heal Resume**.
3. Confirm the resume node (defaults to `orchestrator_resume_node_id`,
   then the last failed command, then the pause node).
4. The API writes that id into `orchestrator_resume_node_id`, clears
   pause bookkeeping, and transitions the run to `queued`. Heal does
   **not** approve, reject, or delete a pending inbox card — cancel or
   reject that card yourself. A later Approve/Reject on that leftover
   card closes the inbox row only; it does not re-queue or yank the
   healed run.
5. Watch the canvas: the worker should claim the run and resume at the
   chosen node. Do not approve a second copy of an earlier gate.

API: `POST /api/ambient/runs/:id/heal-resume` with
`{"resume_node_id":"<node>"}`.

If Kafka consumers are up and `AMBIENT_WORKFLOW_ASYNC_ENABLED=true`,
the in-process walker is quarantined unless `AMBIENT_SYNC_WORKFLOW=1`.
A missing async runtime then fails closed instead of silently executing
the whole graph on agent-service.

## Skill mapping example

Domain close maps to a single operation call (see sourcing-console). Do not
LLM-sequence separate mutate + trigger tools for OpenUI close buttons.

## Related

- resume-on-approval.md — approval-gate pause/resume + email deep-link redeem
- hotl-notify.md — HOTL read-only notify without pausing the run
- approval-delegate-claim.md — Delegated / Claimed / Group inbox samples
- ambient-wait-resume.md
- [ambient-workflow-trigger-tool.md](./ambient-workflow-trigger-tool.md)
