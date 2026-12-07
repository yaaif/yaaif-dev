---
title: "Desktop Runtime Stack"
---

# Desktop Runtime Stack

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

This page documents the desktop execution stack introduced in `v0.1.0`, including the `desktop-app`, `control-plane-service`, and worker services.

How desktop agents sit next to chat, workflows, and MCP-to-ERP: [Architecture](./architecture.md).

## Component Responsibilities

| Component | Role | Default Endpoint |
| --- | --- | --- |
| `desktop-app` | Desktop UI used to register and control local worker runtime | local UI (`npm run dev` / Tauri shell) |
| `desktop-worker-service` | Local worker daemon for desktop run execution and local tool orchestration | `http://localhost:18085` |
| `control-plane-service` | Central desktop control plane for provisioning, leasing, heartbeat, and telemetry relay | `http://localhost:8085` |
| `ambient-worker-service` | Independent worker service for ambient workflow execution | process/heartbeat service |

Admin UI surfaces for this stack: `Workers` (`/admin/workers`) and `Desktop Runs` (`/admin/desktop-runs`). Run-queue how-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md). Screenshots are from an **example tenant**.

## `desktop-app`

Use the desktop app to:

- View local daemon status.
- Register the desktop daemon with `control-plane-service`.
- Start/stop daemon runtime from the desktop shell.
- Enqueue and inspect local desktop runs.

The desktop app targets `desktop-worker-service` and can be configured with:

- `VITE_DAEMON_URL`
- `VITE_CONTROL_PLANE_BASE_URL`
- `VITE_CONTROL_PLANE_TENANT_ID`

For worker provisioning flows, `desktop-app` uses Microsoft auth and then requests worker provisioning/rotation via control-plane APIs.

## `control-plane-service`

`control-plane-service` is the desktop orchestration backend. It owns:

- Worker provisioning and one-time `connection_key` issuance.
- Internal worker APIs for register, heartbeat, lease, and run status reporting.
- Desktop run enqueue endpoints used by services and Admin UI.
- Telemetry relay endpoint that forwards desktop runtime events to Kafka.

Key behavior:

- Worker auth for `/internal/desktop/*` is based on per-worker key in `X-Internal-API-Key`.
- Provisioning/rotation returns plaintext key once; only hashed key is stored.
- Telemetry relay is used for `token_usage`, `skill_tool_flow`, `skill_decision`, `tool_call_io`, and `llm_context` events.

## `desktop-worker-service` (Desktop Worker)

`desktop-worker-service` is the worker daemon running on desktop systems. It is responsible for:

- Local `/v1/*` daemon APIs.
- Lease polling and heartbeat sync with `control-plane-service`.
- Run bootstrap from `agent-service` (`/agent/api/desktop/runtime/bootstrap`).
- Local skill/tool execution and runtime progress reporting.
- Telemetry publishing through `control-plane-service` relay endpoints.

Operational notes:

- The worker stores control-plane registration state locally in SQLite.
- Worker connection keys are provisioned during desktop registration and persisted in local SQLite state.
- Telemetry publish failures are fail-open (execution continues, warnings logged).

## `ambient-worker-service` (Worker)

`ambient-worker-service` is a separate worker process for ambient workflows:

- Runs ambient workflow worker logic only.
- Scales independently from API/control-plane services.
- Surfaces in service heartbeat and workers topology views.

Use this service when ambient workload concurrency needs to scale separately from desktop runtime.

## Desktop Run Lifecycle

1. Provision worker from Admin UI (`/admin/workers`) and capture one-time `connection_key`.
2. Register worker from desktop runtime (`desktop-app` or daemon register API).
3. Worker sends heartbeat and leases runs from `control-plane-service`.
4. Worker bootstraps run context from `agent-service` and executes tools locally.
5. Runtime status and telemetry are relayed back through control-plane and visible in Admin UI.

## Operator Checkpoints

- Use `Workers` (`/admin/workers`) to validate worker heartbeat, platform details, and block/unblock state.
- Use `Desktop Runs` (`/admin/desktop-runs`) to inspect queue state, retries, and per-run failures. How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md).
- Use `Control Center` (`/admin/control-center`) and `About` (`/admin/about`) to verify control-plane/worker liveness.
- Use `Token Usage` (`/admin/token-usage`) and `Credit Usage` (`/admin/credit-usage`) to monitor desktop workload cost patterns.
