---
title: "Chat UI ⇄ Backend Communication Design"
---

# Chat UI ⇄ Backend Communication Design

Scope: the chat app (admin-ui, desktop-app) and the services it talks to. Sources: `packages/chat-session`, `packages/chat-workspace`, `admin-ui/src/lib`, `agent-service/internal/{api,chat,deeprun,fileingest}`, `notification-service`, `approval-service`, `control-plane-service`. Line numbers are as of 2026-10-14 and will drift. Part of this flow (code-execution progress, section 4.8) was built alongside this document; its contract file is the source of truth.

## 1. Big picture

Three independent channels carry everything. Keep them separate when debugging.

| Channel | Transport | Direction | Carries |
|---|---|---|---|
| **A. Turn stream** | HTTP POST, response is SSE (read with `fetch`, not `EventSource`) | UI → agent-service, then streamed back | One chat turn: text, progress, session context, file progress, errors, terminal frames |
| **B. Request/response REST** | HTTP JSON and multipart | UI → agent-service, api-server | Sessions, history, files, pins, memory, capabilities, commands, approvals inbox, settings |
| **C. Notification bus** | WebSocket (ticket auth) + REST inbox | notification-service → UI | Out-of-band events: approvals, ambient runs, desktop run lifecycle, Deep work finished while the tab was closed |

Plus three smaller SSE streams: Deep work run re-attach, file-extraction status, ambient run watch.

```mermaid
flowchart LR
  subgraph Client
    UI[ChatWorkspace UI] --> H[useChatSession hook]
    H --> AD[ChatSessionApi adapter]
    NB[AdminNotificationsRuntime] -->|window event yaaif:notification-event| H
  end
  AD -- "A. POST /api/chat/stream (SSE)" --> AS[agent-service :8086]
  AD -- "B. REST /api/chat/*" --> AS
  AD -- "B. REST /api/* (BFF)" --> API[api-server :8084]
  NB -- "C. WS /ws/notifications?ticket" --> NS[notification-service :8088]
  AS --> LLM[LLM providers]
  AS --> MCP[MCP tool servers]
  AS -- "A2A JSON-RPC" --> CP[control-plane :8085] --> DW[desktop worker]
  CP -- "POST /agent/api/desktop/runs/completed" --> AS
  CP -- "POST /api/notifications" --> NS
  AS -- "POST /api/notifications" --> NS
  AP[approval-service :8070] -- "POST /api/notifications" --> NS
  AS -. Kafka telemetry .-> TS[telemetry-service] --> API
```

## 2. Client architecture

- **Shared packages.** The logic is in `packages/chat-session/src` (`useChatSession.ts`, ~7.8k lines; `api.ts` defines the `ChatSessionApi` interface; `sseDecoder.ts`, `streamRetry.ts`, `streamSafety.ts`) and `packages/chat-workspace/src` (UI, `chatModes.ts`, `lib/deepRunLimit.ts`, `lib/chatProgressEvents.ts`). `admin-ui/src/components/chat/ChatWorkspace.tsx` and `useAdminChat.ts` are thin re-exports.
- **Host adapters.** Each host injects a `ChatSessionApi` through `ChatSessionApiProvider`: `admin-ui/src/lib/chatSessionApiAdapter.ts` and `desktop-app/src/lib/chatSessionApiAdapter.ts`. The desktop adapter re-implements the stream loop with its own `fetch` (4 resume attempts instead of 3) and has **no** notification WebSocket.
- **State.** No Redux for chat. `useChatSession` keeps `StoredChatSession[]` in `useState` plus refs, persisted to localStorage (`sap-ai-admin-ui.chat-sessions.v2`, debounced 750 ms, flushed on `pagehide`; caps 220 messages, 24 progress events per message). Redux/RTK is used only for agents, approvals inbox, harness settings and notifications.
- **Core types.** `AdminChatMessage {id, role, content, createdAt, progressEvents?, fileProcessing?, streaming?, error?, errorCode?, errorAction?, dataPolicyNotice?, metadata?}`; `AdminChatProgressEvent {id, status, eventType?, toolName?, toolStatus?, sequence?, metadata?}`; `AdminChatSendResult {outcome: completed|failed|cancelled|ignored, ...}`.
- **Session identity.** Session ids are client generated (`chat_<uuid>`, optional prefix). No create-session call exists; the server creates the session on the first stream turn. Channel (`chat_ui | teams | ambient | desktop_worker`) is inferred from the id prefix. Server-side ownership key is `tenant:<t>:user:<u>:agent:<a>` + session id, so the same id under another agent is a different session.
- **Concurrency.** Streaming is tracked per session (`streamingSessionIDs`). A send to a session that is already streaming returns `outcome:"ignored"`. One `AbortController` per session.

## 3. Routing, base URLs, auth

**Base URLs** (`admin-ui/src/lib/api.ts:288-308`): `API_BASE_URL` = `<basepath>/api`; `AGENT_RUNTIME_BASE_URL` = `<basepath>/agent-service`. Only `/api/chat*`, `/oauth*`, `/api/me/mcp*` go to agent-service (`isAgentRuntimePath`, `api.ts:1105-1123`). Everything else (for example `/api/commands`, `/api/agents`, `/api/harness/settings`, `/api/file-attachments/settings`) goes to api-server, which is a deny-by-default BFF proxy to agent-service, approval-service and others (`api-server/internal/api/catalog_bff.go`). The BFF forwards SSE when `Accept: text/event-stream` or the path contains `/events`, `/stream`, `/sse`.

**Dev proxy** (`admin-ui/vite.config.ts`): `/api/notifications` and `/ws/notifications` → :8088; `/api/desktop` → :8085; `/api` → :8084; `/agent-service` → :8086 (prefix stripped); also `/approval-service`, `/teams-service`, `/lark-service`, `/ai-gateway`, `/doc-service`. Order matters (specific before `/api`). Prod uses Traefik with the same prefixes (`charts/templates/ingressRoute.yaml`, `ops/traefik/dynamic.yml`); nginx only serves the SPA and `runtime-config.js`.

**Headers on every call** (`buildRequestHeaders`, `api.ts:758-801`): `Authorization: Bearer <OIDC token>`, `X-Tenant-ID`, `X-YAAIF-Tenant-Context` (grant from `POST /api/users/me/active-tenant`), `X-User-Email`, `X-Agent-ID`. `X-Session-ID` is never sent; the session id is in the body or path. The auth library is `oidc-client-ts` against Keycloak (CLAUDE.md says MSAL; it is stale for admin-ui).

**401 handling.** One retry with a forced token refresh, then `auth-invalid` window event. Request timeout default 15 s (`VITE_AGENT_REQUEST_TIMEOUT_MS`); streams have no client timeout.

**Server side auth** (`agent-service/internal/api/auth.go`, `tenant.go`, `chat_identity.go`): `Authn()` → `useraudit` → license gate → `TenantContext` (header vs token tenant mismatch rejected unless a valid grant) → `TenantStatusGate`. Turn endpoints add per-tenant rate limit (30 rps) and 2 MiB body cap. User identity comes from the JWT (email, then sub); body `user_id` is honoured only for service tokens. RBAC calls api-server `/api/rbac/check`; chat needs `agent.chat.use`, Deep work needs `agent.chat.deep_work`.

## 4. Channel A: the turn stream

### 4.1 Request

`POST /api/chat/stream` (`streamAgentChat`, `api.ts:2057-2242`; server `StreamChat` → `handleChatTurn`, `agent-service/internal/api/chat_turn_adapter.go:171`).

Headers: `Idempotency-Key: run:<runID>`, `X-Agent-ID`, `Accept: text/event-stream`.

```json
{ "channel": "chat_ui", "run_id": "<uuid>", "stream": true,
  "input": { "session_id": "...", "message": "...", "agent_id": "...", "session_channel": "chat_ui" },
  "state": { "...see below..." } }
```

State keys the UI sets: `application_context` (tenant, user, active page, locale), `ui` (OpenUI contract: `response_format:"openui-lang"`, library, prompt, session contract), `files[]` (`file_id, name, size_bytes, mime_type, source, extraction_*`) + `file_wait_policy:"until_ready"`, `chat_mode` (only when not `normal`), `web_search`, `persona_id`, `target_agent_id` (from `@agent`), `skill_routing_preference`, `mentioned_skill_files`, `detached_run:true` (Deep work only), `resume_run_id`, `approves_run_id`. The server strips privileged keys from end-user tokens (`desktop_local_execution`, `chat_mode_policy`, `prompt_policy`, `turn_timeout_ms`, `ui.openui_prompt`, …) and forces `__chat_mode_enforce=true` (`chat_turn_adapter.go:2095`). Unknown top-level or `input` keys fold into `state.client_context`.

### 4.2 Server pipeline per turn

1. `handleChatTurn`: decode/normalize → strip privileged state → idempotency check → Deep work resume/capacity → in-flight admission (192 total / 48 per tenant, 3 s queue, else 429) → `enforceChatCredits` (license 402, credit 402, token budget) → team access + persona checks → skill workspace/sandbox → harness prelude in parallel with file prep (`fileIngest.PrepareChatState`, which emits `file_processing`).
2. Policy resolution (`resolveChatHarnessPolicies`, `handlers.go:1260`): request override → agent → tenant defaults (DB) → built-in. Result stamped into `state` with `*_policy_source`.
3. `agentengine` (lifecycle middleware adds `run.started/completed/failed`) → `chatTurnEngineExecutor` → optional planner → `chat.Agent.ChatStream` (`chat/agent.go:1569`): input guardrails → PII vault redaction → ADK session get-or-create → resolve pending HITL (tool confirm, plan action) → persist user message → deterministic short-circuits → memory bundle read + `session_context` → compaction → `generateWithMCPTools` → output guardrails → persist assistant message → final frames.
4. `generateWithMCPTools` (`agent.go:3236`): skill routing (heuristic, LLM, Agent-SLM), tool scope layering (file, web, memory, chat-mode filter, admin rejects), data-class checks, provider driver (Anthropic / OpenAI-style / Gemini direct SDK; **ai-gateway is not on this path**), then `runProviderToolLoop`.
5. Tool loop: `maybeGateToolBatchForConfirmation` (channels `chat_ui`, `desktop_worker`, `teams`; read-only tools skip) then `executeToolCall` precedence: admin reject → chat-mode backstop → data-class ceiling → user clearance → arg schema → workflow scope → tool guardrails → circuit breaker → `mcp.ToolService.Call` (local tools first, else pooled external MCP session, else desktop-worker dispatch).

### 4.3 SSE frames emitted (server) vs handled (client)

Wire format: `event: <name>\ndata: <payload>\n\n`, flush per frame, no `id:` lines, an SSE comment heartbeat (`: keepalive`) only when `CHAT_STREAM_KEEPALIVE_INTERVAL` is set (default off). Every client parser ignores comment-only frames, and the Deep work log does not record them. Headers: `X-Accel-Buffering: no`, server write timeout cleared (`prepareStreamResponse`, `chat_turn_adapter.go:1879`).

| Event | Payload | Client handling (`useChatSession.ts` `onEvent`, ~7227-7471) |
|---|---|---|
| `run.started` | `{run_id, session_id, session_channel[, cached]}` | Stores run id (needed for Stop/Pause on Deep work). May appear twice on plain streams (handler + engine). |
| `route.selected` | `{mode, skill_id, skill_name, reason}` | Stored as `message.metadata.route_selected`; a reply a skill handled shows "Skill · &lt;name&gt;" (`components/chat/ChatTurnRouteNotes.tsx`). The reply persists the skill as history metadata `selected_skill` `{skill_id, skill_name}`, so reloaded replies show it too |
| `run.progress` (legacy `progress`) | `{status, title, message, event_type, turn_index, tool_name, tool_status, error_message, skill_id, skill_name, sequence, metadata}` | `parseProgressEvent` + `mergeProgressEvents` (dedupe by id, order by sequence, cap 24 that always keeps the newest event of every execution job, `todo_updated` replaces in place); drives status line. Code-execution runs ride this event with typed metadata (section 4.8) |
| `model.chunk` (legacy `message`) | `{delta}` or raw text | Appended to pending buffer, flushed per animation frame |
| `model.replace` (legacy `message_replace`) | `{text}` (empty clears) | Authoritative replace; drops pending text; non-empty replace sets `ignoreStreamDeltas` (`streamReplaceGuard.ts`) |
| `model.thinking` | `{delta}` | Model reasoning, append-only and display-only (never part of the reply, never persisted). Sent when `CHAT_THINKING_STREAM_ENABLED` (default on) and the provider exposes reasoning: Gemini 2.5/3 thought summaries, OpenAI-compatible `reasoning_content`/`reasoning`, Anthropic `thinking_delta`. Clients that do not know the type ignore it |
| `artifact.delta` | `{stream_id, seq, delta, name, tool_call_id?, artifact?, done?, truncated?}` | `generate_file` content while the model writes it (`agent-service/internal/chat/artifact_stream.go`). OpenAI-compatible tool-call argument deltas and Anthropic `input_json_delta` are scanned as partial JSON and the decoded `content` is sent append-only, coalesced to about one frame per 100 ms or 2 KiB; Gemini returns calls whole, so it sends one `done` frame just before the tool runs. `name`/`artifact` are the arguments seen so far (they may arrive after the content; the `done` frame has the final values). Base64 content is never streamed; content stops at 2 MiB with `truncated`. `seq` increases per stream, so a client drops frames it already applied after a resume replay. Client: `parseArtifactStreamEvent` / `applyArtifactStreamFrame` (`chat-session/src/artifactStream.ts`) into `message.artifactStreams` (display-only, never in localStorage, cleared on resume). `ChatWorkspace` opens the artifact panel on a stream once its name is previewable (HTML/SVG/Mermaid, or Markdown/code with `artifact:true`) and renders it progressively (re-render throttled to 400 ms); the stored file from `file_processing` then replaces it. The same live mode follows a fenced `html`/`svg`/`mermaid`/`markdown` block the viewer opens with "Open in panel" |
| `sources.updated` | `{sources:[{n, kind, title, url?, file_id?, slug?, snippet?, tool?}]}` (the turn's full list so far on every frame) | Stored as `message.metadata.sources`; `ChatMarkdown` turns `[n]` into citation chips and `ChatSourcesFooter` lists the cited sources (`components/chat/ChatCitations.tsx`, `lib/citations.ts`). The same list is persisted on the reply's history metadata `sources`, so reloaded replies render alike. Sources come from `web_search`, `web_fetch`, `files_search`, `files_search_content`, `file_load_context`, `knowledge_get`, `knowledge_search`, `wiki_search`, `wiki_read`; numbers are turn-wide and shared with `task` sub-agents (`agent-service/internal/chat/citations.go`), max 40 per turn |
| `memory.suggested` | `{id, text, memory_type, memory_key}` | Stored as `message.metadata.memory_suggestion`; `ChatMemorySuggestionCard` (`components/chat/ChatMemorySuggestion.tsx`) offers Remember / Not now under the reply and saves through `PUT /api/chat/memories` with the given key. Sent on general-harness `chat_ui`/`desktop_worker` turns when the user stated a durable fact about themselves or their work, no memory tool saved it, and memory writes are allowed (`agent-service/internal/chat/memory_suggestion.go`). Nothing is written until the user accepts; also persisted on the reply's history metadata `memory_suggestion` |
| `tool.called`, `tool.result`, `tool.failed` | `{tool_name, tool_status, tool_call_id, tool_invocation_id, turn_index, sequence, duration_ms?, error_message?, input?, output?}`; `input`/`output` are redacted, size-capped previews `{preview, truncated?, size_bytes?, redacted_keys?, withheld?}` (`withheld` when the tool or session is secret-classified), never the raw tool output | `applyToolCallStreamUpdate` (`lib/toolCalls.ts`) keys calls by `tool_invocation_id` (else `tool_call_id`) into `message.toolCalls`; `ToolCallCards` renders them (arguments, result, duration, errors), open while the reply streams. Calls still running when the stream ends settle as completed. Display-only: cleared on a stream resume and never written to localStorage; `run.progress` still drives the status line |
| `file_processing` | `FileArtifact` map: `file_id, name, status, progress_pct, pipeline_status, stage_label, extraction_*, …` (item or array) | Merged into `message.fileProcessing` |
| `session_context` | memory policy, procedural/episodic/semantic memory, `context_window` (token budget, compaction), `memory_read/write`. Sent twice per turn, each complete | Replaces `liveSessionContext` (context panel) |
| `message_classification` | `{role, data_classification}` | Written to message metadata |
| `data_policy_notice` | `{message}` | `assistant.dataPolicyNotice` |
| `usage` | tokens, llm_turns, tool_calls, model, provider, latency | Ignored by the client |
| `session_clear` | `{action:"new_session"}` (from `/clear`, `/reset`, `/new`) | Once the turn completes, starts a fresh session, unless the user already moved to another chat |
| `session_compacted` | `{action:"refresh_session"}` (from `/compact`) | Once the turn completes, refreshes the session to pull the compacted transcript |
| `error` / `run.failed` | `{error, error_code, ui_action, failure_stage}` | Marks assistant error; `credential_ambiguous` / `credential_preference_invalid` with `ui_action.retry_after_event` arms a retry on `yaaif:mcp-credential-preference-saved` |
| `run.completed` | `{run_id, status, route, tool_loop, runtime_metrics, …}` | Terminal: completed |
| `stream.done` | `{ok[, run_id, error]}` | Terminal: completed, or failed if `ok:false` |
| `run.gap` | `{run_id, message}` (replay only) | Stored as `message.metadata.run_gap`; the reply shows a notice that some progress updates are gone and a reload shows the full result (`ChatRunGapNotice`) |

**Turn activity after a reload.** Live frames are not replayed by history, so the persisted reply carries compact summaries: `tool_calls` (per call `{id, tool_call_id?, tool_name, status completed|failed, input?, output?, error?, duration_ms?}`; previews use the stream redaction with a 600-character cap, secret payloads stay `{withheld:true}`, newest 40 calls; a call that never returned is stored as failed), `thinking_duration_ms` (how long the model reasoned; the reasoning text is never stored) and `selected_skill`. `parseBackendChatMessages` maps them to `message.toolCalls` (via `parseHistoryToolCalls`) and `message.thinkingDurationMs`, so `ToolCallCards` and the "Thought for 12s" label of `ThinkingBlock` render after a reload. Code: `agent-service/internal/chat/tool_call_summary.go`. `CHAT_STREAM_TOOL_IO_PREVIEW=false` turns off both the live previews and the persisted summaries.

Terminal ordering. Success: `usage` → `stream.done{ok:true}` → `run.completed`. Failure: `error` → `run.failed` → (compat `error`) → `stream.done{ok:false}`. `ensureStream{Success,Failure}Terminal` repairs missing terminals (`chat_stream_terminal.go`).

**Progress event types** the UI renders (`lib/chatProgressEvents.ts`, `chat/stream_progress.go`): `request_received`, `skill_selected`, `llm_call_started` (shown as "Thinking"), `llm_call_completed|failed`, `tool_call_started`, `tool_call_heartbeat` (every 30 s, desktop flows only), `tool_call_completed`, `awaiting_tool_confirmation` (metadata: `interrupt_id`, tools), `response_completed|failed`, `todo_updated`, and Deep work `deep_run_segment|limit|paused|resumed|awaiting_approval|interrupted|restarting` (`restarting`: the run's replica is shutting down and another one continues it). `turn_deadline_applied` is hidden. Progress frames only go to channels `teams`, `chat_ui`, `desktop_worker`.

**Reasoning text arrives only as `model.thinking`; there is no `parts` array in live streaming.** Structured UI (confirmation cards, plan cards, forms) is embedded in assistant text as OpenUI Lang and rendered by `OpenUIMessageRenderer`.

### 4.4 Cancellation, resume, detach, idempotency

- **Plain turn.** Request-bound. Closing the connection cancels the turn context (LLM and tool calls). Deadline: min 12 s, default max 2 min, 10 min guided skill creation, 45 min desktop flows. There is no stop endpoint for plain turns; Stop = `AbortController.abort()`.
- **Idempotency.** `Idempotency-Key` gives a 15-minute replay cache. A replay returns a synthetic stream: `run.started{cached}`, `route.selected`, one `model.chunk` with the full text, `run.completed`, `stream.done`. A duplicate while in flight returns 409 (`chat_turn_in_flight`).
- **Client resume loop** (`streamAgentChat`, `api.ts:2132-2242`): up to 3 attempts, backoff `min(2500, 300·2^(n-1))` ms. Triggers: retryable status, empty body, stream ended without terminal (`stream_missing_terminal`), network error. Not retried: 400, 401 (after refresh), 403, `deep_run_*`. The resume re-POSTs with the **same Idempotency-Key**. `onResumeAttempt` clears the bubble because the server replays the whole answer. A final missing terminal becomes "Connection lost before the response finished. Please retry." unless `run.completed` was seen.
- **Deep work (detached).** Client sets `state.chat_mode="deep_work"` and `state.detached_run=true`. Server: `detachDeepRunContext` (`WithoutCancel`, 15 min cap), `newSSETee` mirrors every frame to a run log; with a DB, `deep_runs` + `deep_run_events` rows (heartbeat 5 s, flush 300 ms, `model.chunk` coalesced to 4 KiB; memory-only fallback 6000 events / 8 MiB). Statuses `running|completed|failed|stopped|interrupted|paused|awaiting_approval`. Limits: 1 run per session (409 `deep_run_in_progress`), 3 per user / 20 per tenant (429 `deep_run_capacity`), multi-segment with `deep_run_max_segments|tokens`. Final assistant message is persisted to the session even if nobody is attached.
- **Deep work survives a restart.** A persisted Deep work run stores a checkpoint (channel, resolved state, identity; no token) and records every state-changing tool call in a ledger on its row before and after it runs; each tool round flushes the log and stores the round count. When its replica drains (SIGTERM) the run is handed over: the stream on that replica ends **without** a terminal frame, a `run.progress` `deep_run_restarting` frame is logged, and any replica's resume scan (every 5 s) claims it. When the replica dies, the run is claimed once its heartbeat is 30 s stale (a follower on another replica also triggers the claim). The run continues as the same run id and log: a `model.chunk` `"\n\n"`, then `run.progress` `deep_run_resumed` with `metadata.reason="server_restart"`, `resume_attempt`, `max_resume_attempts` and `unknown_tool_calls`, then the checklist again. A client that lost its stream re-attaches as usual and sees it continue; no `deep_run_interrupted` cue is sent unless the run has used its automatic resumes (`DEEP_RUN_MAX_RESUME_ATTEMPTS`, default 3), nobody took it within `DEEP_RUN_AUTO_RESUME_WINDOW` (10 min), or `DEEP_RUN_AUTO_RESUME_ENABLED=false`. Completed state-changing calls are never run again after a resume (a repeat gets the stored result); a call that was in flight is held back once so the model checks whether it took effect. Code: `agent-service/internal/api/deep_run_autoresume.go`.
- **Resumable plain turns (on by default: harness setting `resumable_turns`, env fallback `CHAT_RESUMABLE_TURNS_ENABLED`).** A client that sends `state.detached_run=true` on any chat mode gets the same detach-and-replay machinery for an ordinary turn: the turn runs on a detached context (45 min cap), every frame goes to the `deep_runs`/`deep_run_events` log with `kind='turn'`, and after a dropped connection the client re-attaches with `GET /chat/runs/:run_id/events` (any replica) and replays the stream; `POST /chat/runs/:run_id/stop` stops it. Turns keep none of Deep work's segments, limits, capacity, chats-list badge or notifications (all keyed on `kind='deep_work'`), and a `turn` run cannot be resumed as Deep work. Because "close the tab to stop" no longer holds, an orphan watch cancels a turn whose connection is gone when nobody has attached for `CHAT_RESUMABLE_TURN_GRACE` (default 60s, min 30s; followers refresh `last_attached_at` every 10 s). With the setting off (for the tenant or agent, or `CHAT_RESUMABLE_TURNS_ENABLED=false` where nothing is stored) the server ignores `detached_run` on plain turns, the attach returns 404, and clients fall back to the old re-POST under the same idempotency key. Finished turn runs are dropped from replica memory once their log is flushed and deleted from Postgres after `CHAT_RESUMABLE_TURN_RETENTION_HOURS` (default 6; Deep work keeps `DEEP_RUN_RETENTION_DAYS`). A session has one detached run at a time: starting Deep work beside a live turn (or the reverse race) returns 409 `deep_run_in_progress`. Code: `agent-service/internal/api/resumable_turn.go`.
  - Re-attach: `GET /api/chat/runs/{id}/events` (server supports `?since=` and `Last-Event-ID`, 15 s `: keepalive`, emits `run.gap` on loss).
  - Stop: `POST /api/chat/runs/{id}/stop` (202). Pause: `POST .../pause` (stream ends with a paused notice). Aborting the fetch does **not** stop a detached run.
  - List: `GET /api/chat/runs?session_id=` (feeds `deepRunStatus` badges in the history list).
  - Resume / approve: new turn with `state.resume_run_id` or `state.approves_run_id`.

### 4.5 In-band approvals and plans (no dedicated endpoints)

A tool batch that needs confirmation is held. The server stores `chat_pending_tool_confirmation` in session state with `interrupt_id = tool-confirm-<uuid>`, emits `run.progress{awaiting_tool_confirmation}`, and returns an OpenUI `InfoCard` as the assistant message (`chat/tool_confirmation.go:487`). Approve/Reject buttons call `handleOpenUIAction` and post a **normal** `/api/chat/stream` turn whose message embeds `Payload JSON: {"action_payload":{lifecycle_action:"tool_confirm_approve|tool_confirm_reject", interrupt_id}}`. A missing or mismatched `interrupt_id` is ignored. Plan cards use the same mechanism (`plan_execute`, `plan_edit`, `plan_discard`; plan stored in `chat_plan`). Deep work adds `approves_run_id` / `resume_run_id` and the `chat.deep_run.*` notifications.

### 4.6 Modes and slash commands

- No mode endpoint. `state.chat_mode ∈ normal|plan|ask|deep_work|research` is client state (localStorage `yaaif.chat-app.mode.v1:<scopeKey>`). Available modes: agent `chat_modes` (`GET /api/agents`) → harness `chat_mode_policy` (`GET /api/harness/settings`) → built-ins. Server enforcement: tool filter + backstop (`chat/chat_mode.go`, `harness/chat_mode_policy.go`). The server reports the effective mode in `message.metadata.chat_mode {requested, effective, downgraded_reason}`. `research` runs read-only research tools plus `task` sub-agents in parallel (5 parallel tools, Deep work budgets) and saves a cited Markdown report with `generate_file artifact:true`.
- Client-side slash: `/plan /ask /deep /deepwork /deep_work /research /normal`, `/compact`. Server-side slash (`chat/agent_fast_path.go:344`): `/clear /reset /new` → `session_clear`, `/compact` → `session_compacted`. Skill commands from `GET /api/commands` (needs `agent.commands.read`).

### 4.7 Desktop worker results (async, not on the stream)

Skill dispatch (`dispatchSkillRunViaA2A`, `agent.go:5203`) or MCP tool dispatch (`mcp/external_tools_desktop.go:32`) sends JSON-RPC `message/send` to control-plane (`POST {DESKTOP_A2A_GATEWAY_URL}/internal/desktop/a2a/invoke`, S2S bearer, 5 s timeout, 1 retry, watchdog). The turn finishes with a text acknowledgement ("I've started that for you…"). Return path: control-plane → `POST /agent/api/desktop/runs/completed` (durable outbox, deduped per tenant/session/run/status) → agent-service appends the assistant message to the session. Control-plane also publishes `desktop_worker.run.lifecycle` to notification-service. The UI hears that over channel C and re-hydrates `GET /api/chat/sessions/{id}` with delays `[250, 900, 2200, 5000, 10000, 20000, 45000, 90000]` ms until a new assistant message appears (`syncDesktopRunCompletionFromBackend`, `useChatSession.ts:4304`).

### 4.8 Code-execution progress (jobs and serial/parallel groups)

Code execution runs in `code-execution-service` as **jobs**; a job may belong to an **execution group** of 1-8 runners (`mode` = `sequential`: implicit chain, or `parallel`: explicit `depends_on` DAG). Chat shows every run like a tool call, with the **Execution ID** (`job_id`, the same id Runner Jobs shows) and live status per job event.

**Contract.** One golden file, `contracts/execution-chat-progress/v1.json`, defines the enums, the snapshot fields, the snapshot→metadata mapping and 32 example cases. It is asserted by Go tests in `code-execution-service/internal/jobs` and `agent-service/internal/codeexec` and by vitest in `packages/chat-workspace/src/lib/executionProgress.test.ts`. Change the file first, then the code.

**Pipeline** (feature flag `CODE_EXECUTION_CHAT_PROGRESS_ENABLED`, agent side):

```mermaid
sequenceDiagram
  participant U as UI
  participant A as agent-service
  participant S as code-execution-service
  participant K as Kafka
  U->>A: POST /api/chat/stream (turn calls code_execute)
  A->>A: register origin (tool invocation id, parent user message)
  A->>S: POST /api/code-executions (chat_origin_id, worker-update scope)
  S->>S: transition -> operation_job_events (+ chat_progress snapshot) and outbox, one transaction
  S->>K: yaaif.code-execution.lifecycle / .commands
  K->>A: ProgressService.Apply (validate, verify origin + session, idempotent by event_id)
  A-->>U: run.progress (live poll of the projection every 250 ms, plus a final drain on tool return)
  A->>A: notification outbox -> chat.execution.file_reply
  A-->>U: (turn ends; tool timeout is usually shorter than the job)
  U->>A: GET /api/chat/sessions/{id} on notification and on a bounded backoff while a run can still change
```

**Event shape** (`run.progress`, identical on live SSE and in history `progress_events`): `event_type` is `tool_call_started` (queued), `tool_call_heartbeat` (everything in flight) or `tool_call_completed` (terminal/released); `status` is `running|completed|failed`; `sequence` = ledger sequence + 1e12 (history id `seq:<n>`); `tool_name` is a unique per-runner label. Typed state is in `metadata`: `canonical_tool_name`, `job_id`, `group_id`, `runner_key`, `runner_position`, `group_mode`, `group_status`, `group_release_state`, `group_version`, `generation`, `job_version`, `attempt`, `code_sha256`, `runtime_state`, `dependency_state`, `release_state`, `reason_code`, `execution_event_id`, `depends_on` (runner keys the runner waits for; always an array), `progress` (0-100, worker-reported), `cancellation_requested` (a cancel is pending). The last three are additive: older producers omit them and both decoders ignore unknown fields. The UI derives labels from this metadata, never from backend titles, and renders unknown enum values verbatim.

**Client model** (`packages/chat-workspace/src/lib/executionProgress.ts`): `parseExecutionProgress` → `buildExecutionViews` groups events by `group_id`, keys runners by `job_id`, picks each runner's newest state by `(job_version, group_version, sequence)` so stale or replayed events never move it backwards, and keeps a per-runner status timeline. `hasActiveExecution` drives the refresh schedule. A one-runner group renders as a plain "Code execution" row; several runners render as a group card (numbered chain for sequential, concurrent lanes for parallel) with the group status taken from `group_status` + `group_release_state`.

**Rendering** (`ExecutionActivity.tsx`, used by `DesktopChatMessageRow`): per-runner status chip, attempt, reason and "Cancellation requested" chips, a progress bar while the worker is executing, the runners it depends on, elapsed time once terminal, expandable Execution ID with copy button, code hash, status timeline, a Cancel control (two-step confirm, only for users with `agent.agents.write`) while the run can still change, and an "Open job" link to `/admin/operation-jobs?job=<id>` only for users who can open Runner Jobs (`ExecutionJobLinkProvider`, wired in `ChatAppLayout` from `canAccessPage("operation-jobs")`). Execution events are excluded from the generic tool trail; the live "Tools:" status line keys them by `job_id` and uses names without `·`/spaces.

**Persistence and reload.** History carries the same events on the owning assistant message (`GetChatHistorySessionPaged` → `executionProgressHistory`), keeps the real assistant message id, and uses a virtual `execution-activity:<parentMessageId>` assistant message only until a reply exists. Local and backend copies merge with `mergeProgressEventLists` so a stale longer list cannot hide a newer runner state.

**After the turn.** The default tool timeout (9-25 s) usually ends the turn before the job does; by default nothing cancels the job (opt in with `CODE_EXECUTION_CANCEL_ON_TOOL_TIMEOUT`, which cannot be combined with detached completion and needs the `s2s.code-execution.cancel` scope). Updates continue through Kafka and the recovery feed (`GET /internal/v1/chat-progress`, consumed by `ProgressService.Reconcile` every second), reach the open chat through the `chat.execution.file_reply` notification and the UI's bounded backoff refresh (2 s → 15 s, 10 min cap, also on tab visibility), and, with `CODE_EXECUTION_DETACHED_COMPLETION_ENABLED`, a final assistant message `execution-result:<completionId>` (guarded summary and data, `data_classification` metadata).

**Not available yet.** agent-service submits only single jobs (`POST /api/code-executions`, wrapped into a one-runner group when the service multi-runner flag is on); it has no group tool, so serial/parallel groups reach chat only if another client submits them with a registered `chat_origin_id`. Nested tool calls made by sandbox code are not recorded (`tools.call()` always raises in the SDK); the UI has no row for them.

## 5. Channel B: REST surface

All via `agentRequest` (agent-service for `/api/chat*`, api-server otherwise). Server handlers in `agent-service/internal/api/router.go` (routes registered under `/chat`, `/api/chat`, `/agent/api/chat`).

| Area | Endpoints | Notes |
|---|---|---|
| Sessions | `GET /api/chat/sessions` (limit ≤200, keyset `updated_before`+`id_before`, `search`, `all_agents`, `session_channel`); `GET /api/chat/sessions/{id}` (`limit`, `before` message id); `DELETE` (soft delete + audit); `POST .../fork`; `POST .../compact`; `GET /api/chat/sessions/usage?ids=` (≤50, proxied to telemetry) | History messages `{id, role, text, metadata, error, progress_events}`; `parts[]` is returned but unused by the UI. Live tool progress is **not** in history; the UI back-fills from `GET /api/metrics/flow-sessions/{id}` (Third Eye) |
| Context & memory | `POST /api/chat/session-context`; `POST /api/chat/memory/clear`; `POST /api/agent-memory/semantic` | Same payload as the live `session_context` frame |
| Personal | `GET`/`PUT /api/chat/preferences` (`custom_instructions` ≤3000, `response_length` brief/balanced/detailed, `tone` neutral/friendly/formal/direct, `language`, `format` prose/bullets/structured; empty clears); `GET /api/chat/memories?agent_id=&q=&type=`, `PUT /api/chat/memories` `{agent_id, memory_key?, memory_type personal/semantic, title?, summary}`, `DELETE /api/chat/memories?agent_id=&type=&key=` | Caller-scoped (identity from auth). Preferences become the `user_preferences` prompt section (stable, after reply language, before project instructions). Memories reuse the agent memory search/upsert/expire endpoints with `source_event_type=user_edit`. UI: navigator ⋯ menu → Personalization / Memory (`chat-shell/src/components/navigator/ChatPersonalDialogs.tsx`), client `chat-session/src/chatPersonalApi.ts` |
| Files | `POST /api/chat/files/upload` (multipart, `defer_extraction`); `POST .../extract`; `GET .../limits`, `.../status`, `.../wait`, `.../status/stream` (SSE); list/original/extracted/timeline/tables/search; `POST .../cancel`, `.../reextract`, `.../review`; `DELETE` file/artifact | Upload happens at attach time; extraction starts inside the turn when a caption exists, else via `/extract`. Files reach the turn as `state.files[]` |
| Capabilities | `GET /api/chat/capabilities` (web search availability); `GET /api/chat/pins`, `PUT`, `POST .../import`, `DELETE` | Capabilities refetch on tenant change, tab visibility (15 s throttle), composer focus |
| Catalog | `GET /api/commands`, `/api/agents`, `/api/harness/settings`, `/api/file-attachments/settings`, `/api/skill-files/paths|content` | Via api-server BFF |
| Approvals inbox | `GET /api/approval/inbox/tasks`, `POST .../tasks/{id}/claim`, `.../decide`, `.../decide-batch` (channel `chat`); `GET /api/approvals/search|history-count|user-summary` | A 202 decide (guardrail blocks) is polled up to 6× at 800 ms |
| Admin | `/api/admin/chat/*` | Session review, data class |

Thumbs feedback: `POST /api/chat/feedback`, `GET /api/chat/sessions/{id}/feedback` (section 11, item 11).

Turn controls and conversation tools:

- **Versions.** `POST /api/chat/sessions/{id}/rewind`, `GET .../branches`, `POST .../branches/restore`. The ‹ n/m › arrows of a version group show on the prompt and on the first reply after it. "Regenerate with" (a chevron next to Regenerate, shown when the agent allows more than one model) re-runs the turn with `state.selected_model_config_id` for that turn only; the server validates it against the agent's allowlist (400 `model_not_allowed`).
- **Always-allow grants.** `GET /api/chat/sessions/{id}/tool-grants` → `{session_id, tools}` lists the session's `chat_tool_confirmation_grants`; `DELETE .../tool-grants?tool=<name>` (or `?all=true`) takes grants back and returns the rest. Owner-scoped like rewind. UI: "Allowed in this chat" in the session context panel (`ChatToolGrantsSection`, `hooks/useChatToolGrants.ts`).
- **Export.** `GET /api/chat/sessions/{id}/export?format=md|pdf` returns the whole visible transcript (user and assistant text, oldest first; hidden decision messages and file-processing markup dropped) as an attachment with the AI-generated notice. PDF uses the `file_convert` md → pdf path (generator markdown → HTML, then Gotenberg Chromium) and answers 503 where the deployment cannot render PDFs. UI: "Export as Markdown" in the conversation menu and palette; "Export conversation" downloads the server PDF and falls back to the browser print export.
- **Starter prompts.** Agents carry `harness_defaults.chat.starter_prompts` (≤6 strings, validated on agent create/update) and return them as `starter_prompts` on the `relations` agent list (and `/agent/api/desktop/agents`); chat projects carry `starter_prompts` (PATCH `/api/chat/projects/{id}`, schema 30). An empty chat shows the project's list, else the agent's, else four built-in localized suggestions; a click fills the composer.
- **Connector prompts with arguments** open a form (one field per argument; required ones gate "Run prompt") instead of `name=value` typing; the form then calls `POST /api/chat/connectors/{id}/prompts/get` like a typed command.
- **Command palette.** ChatWorkspace registers rows into the host's Cmd/Ctrl+K palette: recent chats (searchable by title), switch agent, new chat in a project, chat modes, and "Keyboard shortcuts" (also Cmd/Ctrl+/).
- **Desktop notifications.** The desktop app raises an OS notification (Tauri notification plugin) when a reply, a Deep work run (finished or awaiting approval) or a scheduled task run ends while its window is unfocused; scheduled tasks are polled with `GET /api/chat/scheduled-tasks` once a minute while unfocused. Gaps: no create-session endpoint exists (`POST /chat/session-begin` exists server-side for the email handoff only).

## 6. Smaller SSE streams

| Stream | Endpoint | Frames | Client |
|---|---|---|---|
| File extraction | `GET /api/chat/files/status/stream?file_ids=&session_id=` | `file_processing`, `stream.completed`, `error`; 20 s keepalive, 10 s server poll | `subscribeChatFileProcessingStream` (`lib/sse.ts:239`); only open while files are unsettled; re-subscribes after `stream.completed` if still unsettled |
| Deep work attach | `GET /api/chat/runs/{id}/events` | same frames as 4.3 plus `run.gap` | `streamAgentChat` resume path; **sends no `Last-Event-ID`/`since`** |
| Ambient run watch | `GET /api/ambient/runs/{id}/events?since=N` | `run.updated`, `run.terminal` (DB poll every 1.5 s, 20 s keepalive) | `subscribeAmbientRunEvents`, only while the workflow canvas is visible; triggers a debounced detail refetch |

`subscribeSSE` (`lib/sse.ts:42`) uses `fetch` + `SSEDecoder` so it can send the Authorization header. Reconnect: `streamReconnectDelay(attempt, 1000, 30000)` with jitter; terminal errors (401, 403, 404, `invalid_sse_response`) are not retried.

## 7. Channel C: notification bus

1. **Producers** POST `/api/notifications` (S2S token) to notification-service → Kafka `app-notifications` (key = `tenant:user` / `tenant:*` / `global:*`) → consumer (group `notification-service-consumers`) saves to Redis (`SET NX` + ZSET index; progress events collapse by id) → `Hub.Dispatch` writes the raw event JSON to matching sockets.
2. **Producers and types:**

| Producer | Types |
|---|---|
| approval-service | `approval.task_assigned`, `.task_informed`, `.task_delegated`, `.instance_status`, `.sla_reminder`, `.task_escalated`, `.clarification_answered` |
| agent-service ambient | `ambient.run_completed`, `.approval_requested`, `.workflow_notify`, `.file_reply`, `.run_blocked_clearance` |
| agent-service deep run | `chat.deep_run.completed|awaiting_approval|limit|failed` (only sent if the client already disconnected; never for stop/pause) |
| control-plane | `desktop_worker.run.lifecycle` (TENANT scope) |
| api-server, telemetry, email | credit and budget notices |

3. **Client connect** (`admin-ui/src/lib/notifications.ts`): `POST /api/notifications/ws-ticket` → `{ticket, ws_url}` (single use, Redis `GETDEL`, 90 s TTL) → `new WebSocket(.../ws/notifications?ticket=)`. Server read limit 4 KiB, ping every 25 s, 90 s read deadline. There are **no subscribe or ack frames**; inbound frames are discarded. Origin allow-list `WS_ALLOWED_ORIGINS`. Client validates the WS URL against an allow-list. Reconnect `min(30 s, 1 s·2^min(n,5)) + 0-400 ms jitter`, fresh ticket each time. Events batched per animation frame.
4. **Envelope:** `{event_id, tenant_id, scope: USER|TENANT|GLOBAL, target_user_id, type, title, message, payload{}, progress{id,status,percent,step,sequence}, published_by, published_at}`.
5. **Client fan-out** (`AdminNotificationsRuntime.tsx`): Redux `notificationsSlice` (bell + toasts) and `window` CustomEvent `yaaif:notification-event`. Chat listeners:
   - `useChatSession` (`:4344-4439`): `*.file_reply` with matching `payload.session_id` → `refreshSession`; `desktop_worker.run.lifecycle` terminal status (`completed|failed|canceled`) → re-hydrate loop. Dedupe key `session:run:status`.
   - `useApprovalSoftRefresh`: `approval.*`, `ambient.approval_requested`, `*.approval_requested` for the active tenant → 500 ms debounced inbox refresh; also on tab visible. `softRefreshIntervalMs=0` (no polling).
   - Admin pages (`ApprovalsPage`, `WorkflowRunsPage`, `DesktopRunsPage`) listen too.
6. **REST inbox:** `GET /api/notifications?state=`, `POST .../{id}/read`, `.../read-all`, `DELETE`, `POST .../mark-read-by-task` (approval-service settles chat cards after a decision).
7. **Approvals flow end to end:** approval-service writes `approval_channel_deliveries` → outbox → Kafka `approval-channel-chat-command` → worker → `/api/notifications` → WebSocket → bell card with inline Approve/Reject → `POST /api/approval/tasks/{id}/decide {channel:"chat"}` → decision outbox → Kafka `approval-decision-events` → agent-service ambient/guardrail/file-review handlers resume work.

## 8. Teams and Lark (same turn protocol)

teams-service (`/api/messages`) and lark-service (`/lark/events`, `/lark/card-callback`) call `POST /api/chat/stream` with `X-Session-Channel: teams|lark`, read the same SSE frames (`model.chunk`/`message`, `model.replace`, `run.progress`, `file_processing`, `error`/`run.failed`) and render as streamed text or cards. Proactive messages use their `/api/notify/*` routes. Teams approval cards come from approval-service; Lark uses native Approval v4.

## 9. Observability side-channel

During a turn agent-service publishes (through a Postgres outbox + async publisher) `agent-token-usage`, `agent-credit-usage`, `agent-skill-tool-flow`, `agent-skill-decision`, `agent-tool-call-io`, `agent-llm-context`, `agent-llm-session-event`, `agent-memory-event`, guardrail/redaction/classification telemetry, `user-audit-events`. telemetry-service writes them to ClickHouse and api-server serves them as `/api/metrics/*` (Third Eye, flow-sessions). Desktop workers send telemetry to control-plane `POST /internal/desktop/workers/:id/telemetry`, which relays to the same topics. The UI never reads Kafka directly.

## 10. Sequence diagrams

Normal turn with tool confirmation:

```mermaid
sequenceDiagram
  participant U as UI (useChatSession)
  participant A as agent-service
  participant L as LLM
  participant M as MCP tool
  U->>A: POST /api/chat/stream (Idempotency-Key, state.chat_mode, files)
  A-->>U: run.started
  A-->>U: run.progress request_received / skill_selected
  A-->>U: session_context (early)
  A->>L: prompt + tools
  A-->>U: run.progress llm_call_started
  L-->>A: tool call batch
  A-->>U: run.progress awaiting_tool_confirmation
  A-->>U: model.replace (OpenUI confirm card)
  A-->>U: usage, stream.done, run.completed
  U->>A: POST /api/chat/stream (Payload JSON tool_confirm_approve + interrupt_id)
  A->>M: call tool
  A-->>U: run.progress tool_call_started/completed
  A->>L: continue
  A-->>U: model.chunk ...
  A-->>U: stream.done, run.completed
```

Deep work with tab closed:

```mermaid
sequenceDiagram
  participant U as UI
  participant A as agent-service
  participant N as notification-service
  U->>A: POST /api/chat/stream (detached_run=true)
  A-->>U: run.started{run_id}
  U--xA: tab closes (run continues, events logged to deep_run_events)
  A->>N: POST /api/notifications chat.deep_run.completed
  N-->>U: WS event (next session)
  U->>A: GET /api/chat/sessions/{id} (final message already persisted)
  Note over U,A: or GET /api/chat/runs/{id}/events to replay
```

Desktop worker result:

```mermaid
sequenceDiagram
  participant U as UI
  participant A as agent-service
  participant C as control-plane
  participant W as desktop worker
  participant N as notification-service
  U->>A: POST /api/chat/stream
  A->>C: JSON-RPC message/send (/internal/desktop/a2a/invoke)
  A-->>U: "I've started that for you..." + stream.done
  C->>W: lease task
  W->>C: progress / complete
  C->>N: desktop_worker.run.lifecycle
  N-->>U: WS event
  C->>A: POST /agent/api/desktop/runs/completed
  U->>A: GET /api/chat/sessions/{id} (hydrate loop)
```

## 11. Known gaps and risks found while documenting

1. ~~UI ignores some server frames~~ **Fixed 2026-10-16:** `route.selected` and `run.gap` are handled (section 4.3), as are `tool.called`/`tool.result`/`tool.failed` (tool cards, persisted as `tool_calls` for reloads), `session_clear` and `session_compacted`.
2. **Deep work re-attach lacks `Last-Event-ID`/`since`**, so every resume replays the full log and the UI clears the bubble (a `run.gap` the server sends is shown on the reply). Not fixable client-side: the live POST stream carries no event ids, and the replay endpoint's ids come from either the in-memory log or the stored, coalesced log, which number frames differently. Resume needs the server to emit ids from one shared sequence first.
3. **SSE keepalive on `/chat/stream` is opt-in** (`CHAT_STREAM_KEEPALIVE_INTERVAL`, default off). Without it, idle proxies can cut long tool waits; only `tool_call_heartbeat` (desktop flows) and the 12 s+ progress events help. Enable it with an interval below the shortest idle timeout on the path.
4. ~~Duplicate `run.started`~~ **Fixed 2026-10-15:** the handler announces the run before preparation; the engine's lifecycle event is no longer forwarded to the stream (or the Deep work log).
5. ~~Failure persistence after disconnect~~ **Confirmed and fixed 2026-10-15:** a cancelled request context made `RecordSessionTurnFailure` fail ("create adk session: context canceled"), so a turn the client abandoned left no record. It now writes on a detached context with a 15 s bound.
6. **Desktop results are pull-only on the stream path**: they depend on the WebSocket event plus a hydrate loop; the desktop-app has no WebSocket and relies on its other triggers.
7. **notification-service scaling**: all replicas share one Kafka group, so with more than one replica only the consuming replica's sockets get the push (Helm runs 1). There is no catch-up on reconnect other than the REST inbox.
8. **UI listens for `ambient.run.lifecycle`, which no backend publishes**; it works through suffix and payload heuristics (`WorkflowRunsPage.tsx:621-660`).
9. **Idempotent replay is the only recovery for plain turns**; a stream cut mid-turn re-POSTs and gets a cached full answer only if the first attempt finished.
10. **Stale docs**: CLAUDE.md says MSAL (code uses `oidc-client-ts`); there is no dedicated doc for the WS protocol, ambient run watch, or `desktop_worker.run.lifecycle`.
11. ~~Feedback~~ **Exists (added with the chat turn controls):** `POST /api/chat/feedback` `{session_id, message_id, agent_id?, rating up/down/"" (clears), reason?, comment?, excerpt?, model_id?}` and `GET /api/chat/sessions/{id}/feedback`; the thumbs under assistant replies use them (`chat-session/src/chatTurnControlApi.ts`, `ChatTurnControls.tsx`).
12. **No chat path to real serial/parallel groups**: the agent has no group submission tool. It touches source guardrails, the tool-confirmation card, platform capabilities and skill routing (about 25 files reference `code_execute`), so it needs a security review rather than a drive-by change.
13. **`chat_origin_id` is part of the job idempotency fingerprint** (`api/jobs.go`, `api/groups.go`): a replay with a new origin gets 409 instead of silently attaching progress to the wrong turn. Deliberate fail-closed behavior to confirm, not a bug.
14. **Progress and publication feeds are cross-tenant for scoped S2S tokens** (empty tenant ⇒ all tenants): intended for the single global agent-service consumer; the legacy static internal token must not be used in production.
15. **Detached completion skips a turn that already has a reply** (`code_execution_completion.go:43-49`): a timeout apology can suppress the real result message.

## 12. Reference index

- Client: `packages/chat-session/src/useChatSession.ts`, `api.ts`, `sseDecoder.ts`, `streamRetry.ts`; `packages/chat-workspace/src/components/chat/ChatWorkspace.tsx`, `chatModes.ts`, `lib/deepRunLimit.ts`, `lib/chatProgressEvents.ts`; `admin-ui/src/lib/{api.ts,sse.ts,notifications.ts,chatSessionApiAdapter.ts,chatApprovalInboxApi.ts}`; `admin-ui/src/store/AdminNotificationsRuntime.tsx`; `desktop-app/src/lib/chatSessionApiAdapter.ts`.
- agent-service: `internal/api/{router.go,chat_turn_adapter.go,handlers.go,deep_run.go,chat_history.go,chat_files_upload.go,chat_files_status_stream.go,chat_stream_terminal.go,desktop_run_completion.go,deep_run_notify.go,auth.go,tenant.go}`; `internal/chat/{agent.go,stream_progress.go,tool_confirmation.go,plan.go,agent_tools.go,chat_mode.go}`; `internal/mcp/{tools.go,external_tools_desktop.go}`; `internal/deeprun`, `internal/fileingest`, `internal/desktopa2a`.
- Other: `notification-service/internal/{api/handlers.go,notification/hub.go,kafka/runtime.go,redis/store.go}`; `approval-service/internal/{service/runtime.go,service/channel_outbox.go}`; `control-plane-service/internal/api/{desktop_a2a_internal.go,desktop_run_completion_callback.go,desktop_worker_notifications.go}`; `api-server/internal/api/catalog_bff.go`; `teams-service/src/integrations/agent/agent-client.ts`; `lark-service/src/infrastructure/http/http-routes.ts`.
- Contract: `contracts/execution-chat-progress/v1.json`.
- Existing docs: `CHAT_MODES_REVIEW.md`, `docs/agent-service-chat-runtime-runbook.md`, `docs/guardrails-hitl-approvals.md`, `docs/operations/resume-on-approval.md`, `docs/v1.6.0/architecture.md`.

---
