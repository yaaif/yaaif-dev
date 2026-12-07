---
title: "Architecture"
---

# Architecture

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

This page is the map of YAA\F: what sits **inside** the platform, how work reaches an **ERP** (or any other system of record) through an **MCP server**, and how a **desktop agent** drives a UI on a machine when there is no API.

Read it two ways. The first half is for people who use chat, approvals, and the product UI. The second half is for the architect who has to place services, secrets, and workers. The diagrams below are the same system drawn from those two heights — branded YAA\F maps, not wireframes.

Screenshots elsewhere in this version are from an **example tenant**. This page stays generic — no named customer flow.

Related how-tos: [Agents](./agents.md), [Workflows](./workflows.md), [MCP](./mcp.md), [MCP deployments](./mcp-deployments.md), [Desktop Runs](./desktop-runs.md), [Desktop Runtime Stack](./desktop-runtime-stack.md). Source Mermaid: [Architecture (Mermaid)](./architecture-mermaid.md).

---

## Platform landscape

Same shape as a classic enterprise AI landscape: **customer side → YAA\F platform → external AI / systems of record**. Open the diagram fullscreen when you need to read every box.

![YAAIF platform landscape — customer landscape, platform layers, external AI and ERP via MCP](./images/architecture/05-platform-landscape.svg)

| Zone | What it is |
| --- | --- |
| **Customer landscape** | Users, enterprise apps, channels (Teams, Lark, Slack, web, desktop, email), customer data, desktop workers, identity provider |
| **YAAIF platform** | Traefik edge, Admin UI + API gateway + `api-server`, core services (agent, ambient, approval, control plane, notify, telemetry, docs, channels), MCP layer, observability, platform data (Postgres, Kafka, Redis, OpenBao) |
| **External AI / systems** | Private and public LLMs (often via AI Gateway), plus ERP / LOB APIs reached through MCP credential profiles |

Main flows on the map: channels enter through ingress; `api-server` reaches `agent-service`; agents call MCP tools (ERP) and models; desktop workers talk to the control plane (lease / heartbeat); core emits events to observability and platform data.

---

## The picture (end-user)

You never talk to an ERP or a desktop window directly. You talk to a **chat agent**, start a **workflow**, or watch a **desktop run**. YAA\F decides which path to take.

![End-user architecture — people, channels, YAA\F core, MCP/ERP and desktop](./images/architecture/01-end-user-map.svg)

Three exits from the platform:

| Exit | What the user sees | When you use it |
| --- | --- | --- |
| **MCP server → ERP** | A tool ran; a record was read or written | The system of record has an API |
| **Desktop app → UI** | A `Desktop Run` (`/admin/desktop-runs`) drives screens on a worker machine | The work only exists as a thick-client or browser UI |
| **Approvals** | A card on `Approvals` (`/admin/approvals`) | A human must decide before the next step |

Inbound clients (Claude, ChatGPT, custom MCP hosts) connect *into* YAA\F on `MCP Hosts` (`/admin/mcp-hosts`). That is the opposite of an MCP **server**. Do not mix the two pages. Details: [MCP](./mcp.md).

---

## End-user point of view

### You ask in chat

1. You open chat (product UI, Teams, or another channel) and talk to a **chat agent**.
2. The agent loads a **skill** — the playbook plus the tool names it is allowed to call.
3. When the model needs data or a write, it calls a named tool on an **MCP server**.
4. The server uses a **credential profile** (secrets in `Credentials` (`/admin/credentials`), not in the skill text) and talks to the ERP.
5. You see the answer, a confirmation, or a request to approve.

You do not paste ERP passwords into the prompt. You do not pick a worker. The skill names the tools; the server injects the secret.

### A workflow continues after you leave

Chat is a conversation. A [workflow](./workflows.md) is a durable **graph**: it can wait, branch, retry, and resume after a restart.

Typical path:

1. You (or a schedule / webhook / inbound signal) start the graph.
2. Steps call the same MCP tools the chat agent would call.
3. An **Approval** node pauses on `Approvals` (`/admin/approvals`). An approver decides; the graph continues.
4. You inspect the execution on `Workflow Runs` (`/admin/workflow-runs`).

The graph says *where* to pause. A published `Approval rules` (`/admin/approval-strategy`) strategy says *who* decides.

### A desktop agent drives a UI

Some ERP and line-of-business work has no safe API — only a Windows or browser screen. That is a **desktop agent**, not another chat skill.

1. The platform enqueues a run on `Desktop Runs` (`/admin/desktop-runs`).
2. A registered worker on `Workers` (`/admin/workers`) leases the run. Heartbeat must be live.
3. The **desktop app** on that machine drives the UI (clicks, forms, screenshots) through the local worker.
4. Progress, logs, and Third Eye sit on the run and the linked `LLM session` (`/admin/llm-sessions`).

You watch the queue. You do not RDP in to “help the agent” unless operations asks you to. If the worker is blocked or offline, the run waits — it does not silently jump to another machine.

### What you operate day to day

| Question | Where you look |
| --- | --- |
| Did the agent answer? | `LLM Sessions` (`/admin/llm-sessions`) |
| Did the graph finish? | `Workflow Runs` (`/admin/workflow-runs`) |
| Did the desktop UI run finish? | `Desktop Runs` (`/admin/desktop-runs`) |
| Is a worker alive? | `Workers` (`/admin/workers`) |
| Did a tool fail against the ERP? | The run / session, then the MCP server on `MCP Registry` (`/admin/capabilities`) |
| Who must approve? | `Approvals` (`/admin/approvals`) and `Approval rules` (`/admin/approval-strategy`) |

Assemble a use case from a [Scenario](./scenarios.md) rather than creating an unbound agent first. Walkthrough: [Create catalog objects from a Scenario](./create-from-scenario.md).

---

## The picture (technical architect)

YAA\F core services stay generic. Domain verbs, ERP field maps, and UI locators live in **skills**, **MCP servers**, and **desktop skill packs** — not in `agent-service` or `api-server`.

![Technical runtime architecture — clients, YAAIF runtime, MCP/ERP, desktop edge, trust](./images/architecture/02-technical-runtime.svg)

### Two outbound paths, one inbound

![Sequence — Path A MCP to ERP, Path B control-plane to desktop UI](./images/architecture/03-outbound-paths.svg)

---

## All YAAIF services

This is the deployable platform map: every first-party process an architect places, plus shared infrastructure. Tenant MCP servers and channel bots sit at the edge; they are not core runtime.

![All YAAIF services — frontends, core platform, infrastructure, capability edge](./images/architecture/04-all-services.svg)

### Service catalog

| Service | Role | Typical local port |
| --- | --- | --- |
| **admin-ui** | Product UI for build, operate, and administer | Vite / ingress |
| **api-server** | Catalog, RBAC, users, skills, metrics, management APIs | `8084` |
| **agent-service** | Chat, skills, model calls, MCP tool dispatch, desktop bootstrap | `8086` |
| **ambient-worker-service** | Durable ambient workflow graph execution | process / heartbeat |
| **approval-service** | Deterministic HITL / HOTL tasks | `8070` |
| **control-plane-service** | Desktop worker provision, lease, heartbeat, telemetry relay | `8085` |
| **desktop-worker-service** | Edge daemon on the machine; leases and runs desktop work | `18085` |
| **desktop-app** | Local shell to register and control the desktop worker | Tauri / browser |
| **notification-service** | Real-time notification gateway (WebSocket + Kafka) | `8088` |
| **telemetry-service** | Session / run / Third Eye telemetry consumers | process |
| **doc-service** | Versioned product documentation API and reader | `8095` |
| **teams-service** | Microsoft Teams bot channel | Node |
| **lark-service** | Lark / Larksuite bot + native Approval v4 | Node |
| **email-service** | Mailbox routing and outbound mail | process |
| **MCP servers** | Tenant tool hosts (ERP and LOB APIs) | `8090`–`8101`+ |

Shared infrastructure (Compose / cluster, not YAA\F business logic): **PostgreSQL**, **Kafka**, **Redis**, **OpenBao**. Observability sidecars (OTel, Prometheus, Grafana, Loki, Phoenix) attach to the same runtime; see [Integrations and observability](./integrations-and-observability.md).

### Request paths (where traffic goes)

| Path | Entry | Through | Exit |
| --- | --- | --- | --- |
| Catalog / Admin | `admin-ui` or IDE plugin | `api-server` | Postgres catalog |
| Chat / inbound MCP host | Channel or host | `agent-service` | Model + MCP tools |
| Ambient run | Schedule, signal, or chat trigger | `ambient-worker-service` | MCP / approvals |
| HITL decide | Approvals inbox | `approval-service` | Resume ambient / chat |
| Desktop run | Agent or enqueue API | `control-plane-service` → `desktop-worker-service` | Desktop UI |
| Notify operator | Kafka events | `notification-service` | WebSocket clients |
| Docs | Docs button / `/admin/docs` | `doc-service` | Markdown tree |

Core stays use-case-free. Vertical copy and ERP field maps belong in tenant skills and MCP servers.

---

## Technical architect point of view

### What is “internal”

| Piece | Role | Do not put here |
| --- | --- | --- |
| **api-server** | Tenant catalog, RBAC, skills, bindings, Admin UI APIs | ERP business rules |
| **agent-service** | Chat, skill load, model calls, tool dispatch, desktop bootstrap | Named customer vocabularies |
| **ambient-worker-service** | Executes workflow graphs independently of a live chat | UI locators |
| **approval-service** | Deterministic HITL / HOTL | Approver policy copy that belongs in a strategy |
| **control-plane-service** | Desktop worker provision, lease, heartbeat, telemetry relay | ERP API clients |
| **desktop-worker-service** + **desktop-app** | Edge daemon and local UI; leases runs from the control plane | Tenant-wide secrets |
| **Guardrails** | Input / processing / output policy on agents | Use-case-specific block lists hardcoded in core |
| **OpenBao** | Secret store behind `Credentials` (`/admin/credentials`) | Secrets in `SKILL.md` or git |

Chat and ambient share the **same MCP tool names**. Desktop runs share **sessions** with chat so Third Eye can correlate. Internals of Kafka, leasing, and telemetry: [Ambient workflow operations](../reference/ambient-workflow-operations.md), [Desktop execution reliability](../reference/desktop-execution-reliability.md), [Desktop Runtime Stack](./desktop-runtime-stack.md).

### MCP is the ERP contract

An MCP **server** is a process (compose, Kubernetes, or a URL you already run) that exposes **tools**. Agents never hold the ERP password.

1. Register or [deploy](./mcp-deployments.md) the server on `MCP Registry` (`/admin/capabilities`).
2. Create a **credential profile** on that server. Map OpenBao fields into tool arguments (`field_map` / arg injection).
3. Import tools. Skill frontmatter `tools` / `allowed-tools` must use those **registered names**.
4. Bind the server (and later the skill and agents) to a [Scenario](./scenarios.md) slot.

Transport is `STREAMABLE_HTTP`, `SSE`, or `COMMAND`. Desktop-attached MCP is for tools that must run on the worker host; it is still MCP, not a second integration style.

**Inbound MCP hosts** (`MCP Hosts` (`/admin/mcp-hosts`)) are clients that call *into* YAA\F (Claude, ChatGPT, custom). Public hosts use PKCE; confidential hosts are pre-registered. Sessions, per-agent grants, and the audit log live on that page. That path does not replace an ERP MCP server.

### Desktop is UI automation at the edge

Desktop is for **UI over desktops**: thick-client ERP screens, other desktop apps, or a browser that is not exposed as MCP.

1. Provision a worker on `Workers` (`/admin/workers`); capture the one-time `connection_key`.
2. The desktop app registers the local daemon with the control-plane URL and tenant.
3. The worker heartbeats and **leases** runs. Auth to `/internal/desktop/*` is the per-worker key.
4. On lease, the worker bootstraps run context from `agent-service` and executes the desktop skill locally.
5. Telemetry relays through the control plane (fail-open: a publish miss does not stop the run).

A **desktop agent** in `Agents` (`/admin/agents`) is the catalog object (skill-to-worker routing). A **worker** is the machine. Mapping them is required; an enabled desktop agent with no live worker will queue and stall.

Service endpoints and lifecycle: [Desktop Runtime Stack](./desktop-runtime-stack.md). Queue how-to: [Desktop Runs](./desktop-runs.md).

### Placement rules

- **One Scenario per use case.** Slots bind chat agent, workflow agent, MCP server, approval strategy, and skills so drift is visible.
- **Skills name tools; MCP owns I/O; credentials own secrets.** If a builder asks to put an ERP password in the skill pack, refuse.
- **Prefer MCP when an API exists.** Desktop is the exception for UI-only surfaces, not the default ERP path.
- **HITL is a strategy**, not a node label. The graph has an Approval / HOTL step; `Approval rules` (`/admin/approval-strategy`) binds who and how. How-to: [HITL and approval strategies](./approval-strategy.md).
- **Core stays use-case-free.** Vertical copy, risk vocabularies, and plant/buyer language belong in the tenant skill or the MCP server.
- **IDE plugins** mutate the same catalog through the MCP bridge. They do not bypass RBAC or OpenBao. See [Create from an AI IDE](./create-from-scenario-ide.md).

### Trust and blast radius

| Concern | Default posture |
| --- | --- |
| ERP credentials | OpenBao → credential profile → tool injection; model never sees the secret |
| Inbound hosts | Per-host registration, per-agent grants, revocable sessions |
| Desktop workers | Per-worker key, hashed at rest; plaintext shown once at provision |
| Guardrails | Tenant default or per-agent; blocking vs shadow |
| Token spend | `Token Budgets` (`/admin/token-budgets`) on the team tree |
| Audit | LLM Sessions + Third Eye, workflow / desktop run logs, MCP host audit |

---

## Where to go next

| If you need to… | Open |
| --- | --- |
| Assemble a use case | [Create catalog objects from a Scenario](./create-from-scenario.md) |
| Author a graph | [Workflows](./workflows.md) |
| Register or deploy tools | [MCP](./mcp.md), [MCP deployments](./mcp-deployments.md) |
| Stand up a worker | [Desktop Runtime Stack](./desktop-runtime-stack.md), [Getting Started](./getting-started.md) |
| Triage a failure | [Workflow Runs](./workflow-runs.md), [Desktop Runs](./desktop-runs.md), [Operate from an IDE](./operate-from-ide.md) |
| Find a screen | [Product Navigation](./product-navigation.md) |
