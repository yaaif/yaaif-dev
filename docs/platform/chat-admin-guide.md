---
title: "Chat admin guide"
---

# Chat admin guide

Routes: `Guardrails` (`/admin/guardrails`) → **Harness** (tenant defaults), `Agents` (`/admin/agents`) (per-agent override, starter prompts, chat models), `MCP Registry` (`/admin/capabilities`) (per-tool confirmation policy), `YAA\F Settings` (`/admin/settings/yaaif-settings`) → **Connectors**, `Token Budgets` (`/admin/token-budgets`), `LLM Sessions` (`/admin/llm-sessions`) (Third Eye). End-user view of the same features: [Chat user guide](./chat-user-guide.md).

This page is for tenant admins and platform operators running the general chat harness: the Claude-Desktop-style assistant in agent-service. It covers the switches, the tool approval rules, personal connectors, budgets and cost routing, prompt caching, dashboards and alerts, the eval pipeline, and starter prompts.

Operator rollout steps (schema revision, migration hook ordering, safe defaults per install) are in `agent-service/docs/RUNBOOK_general_harness.md`. The staged rollout plan (internal tenant → canary → all, signals to watch, rollback triggers) is `agent-service/docs/ROLLOUT_general_harness.md`. The security background, including findings still open, is in `agent-service/docs/SECURITY_REVIEW_general_harness.md`.

## Where each control lives

| Control | Scope | Where |
| --- | --- | --- |
| `CHAT_*` env kill switches | Process (every tenant on that agent-service) | Helm `backend.agentService.environmentsVars`, installer `.env`, compose |
| `general_harness_policy` | Tenant, agent | Guardrails → **Harness** → **Chat** or **Email** channel → **Assistant** tab; agent override panel |
| Per-turn token ceiling (`max_turn_tokens`) | Tenant, agent, mode | Same **Assistant** tab: **Per-turn token ceiling** |
| Chat data retention (`chat.data_retention`) | Tenant | Same **Assistant** tab (Chat channel, tenant level): **Data retention** |
| Per-tool confirmation policy | Tenant, per MCP tool | MCP Registry: **Automatic** / **Always allow** / **Always ask** / **Block** |
| Personal connector policy | Tenant | YAA\F Settings → **Connectors** (API: `/api/mcp-tools/user-connector-policy`) |
| Per-user token budgets | User, team | `Token Budgets` (`/admin/token-budgets`) |
| Tenant monthly cost budget | Tenant | API only: `/api/harness/cost-budget` |
| Simple-turn cost routing | Tenant, agent | API only: `model_selection_policy` in `/api/harness/settings` |
| Starter prompts | Agent, project | Agent panel **Starter prompts**; project settings |
| Chat model picker allowlist | Agent | Agent panel **Models users can pick in chat** |

---

## 1) Harness switches

### Process kill switches (env)

All are agent-service environment variables. Each is listed (commented, with its code default) in `agent-service/.env.example`, and set in both compose files and `charts/values.yaml`.

| Variable | Code default | Helm / installer | Effect |
| --- | --- | --- | --- |
| `CHAT_GENERAL_HARNESS_ENABLED` | `true` | `true` | Master switch. `false` restores skill-routed chat with the earlier per-agent budgets, skills, memory and approvals |
| `CHAT_CODE_EXECUTE_AUTO_APPROVE` | `true` | **`false`** | Lets the no-network `code_execute` sandbox run without an approval card. Keep `false` until the sandbox is reviewed for your install |
| `CHAT_TOOL_CONFIRMATION_ENABLED` | `true` | `true` | Approval cards for tools that are not known read-only. Leave on |
| `CHAT_THINKING_STREAM_ENABLED` | `true` | `true` | Streams model reasoning to chat clients |
| `CHAT_PROMPT_CACHE_ENABLED` | `true` | `true` | Provider prompt-cache markers and stable tool order |
| `CHAT_PROMPT_CACHE_KEY_COMPAT_MODELS` | empty | empty | CSV (`*` globs) of OpenAI-compatible models that accept `prompt_cache_key` |
| `CHAT_TOOL_RESULT_SUMMARIES_ENABLED` | `true` | `true` | Condenses oversized tool results with one extra model call instead of cutting them |
| `CHAT_TOOL_RESULT_SUMMARY_MODEL_CONFIG_ID` | empty | empty | Optional cheaper `llm_model_configs` id for those summaries |
| `CHAT_SCHEDULED_TASKS_ENABLED` | `true` | `true` | Scheduled chat tasks |
| `CHAT_DESKTOP_LOCAL_TOOLS_ENABLED` | `true` | `true` | Desktop-app chats get the user's own desktop tools and run as general turns. `false` keeps the earlier desktop path |
| `CHAT_STREAM_TOOL_IO_PREVIEW` | `true` | `true` | Redacted tool input/output previews on the turn stream (the tool cards) |
| `CHAT_EVAL_FEEDBACK_EXPORT_INTERVAL` | empty (off) | empty | For example `6h`: turns new thumbs-down feedback into eval candidates (section 7) |
| `MODEL_PRICING_JSON` | empty | empty | Price overrides for the tenant cost ledger (section 4) |

To back the harness out quickly, set `CHAT_GENERAL_HARNESS_ENABLED=false` and restart agent-service. No schema change is involved.

### Tenant and agent switches (`general_harness_policy`)

Open `Guardrails` (`/admin/guardrails`) → **Harness**, pick the **Chat** (or **Email**) channel, then the **Assistant** tab (*Assistant features*). For one agent, open the agent and its **Agent Harness Override** panel; the same tab shows **Agent override** and an **Inherit tenant (on/off)** choice.

| Switch (UI title) | Key | What it controls |
| --- | --- | --- |
| **General assistant harness** | `enabled` | The general harness itself for this tenant or agent |
| **Run code without a confirmation card** | `code_execute_auto_approve` | `code_execute` auto-approval |
| **Show model reasoning** | `thinking_stream` | Thinking stream |
| **Provider prompt caching** | `prompt_cache` | Prompt caching |
| **Summarize large tool results** | `tool_result_summaries` | Tool result summaries |
| **Personal MCP connectors** | `user_connectors` | Whether users' connectors join their chats (the connector policy in section 3 still applies) |

Each switch is **Inherit** / **On** / **Off**, stored sparse (only what you set).

Resolution rules:

1. Precedence is request > agent > tenant > default (default = on).
2. The `CHAT_*` env flags are ANDed on top: a feature the operator switched off at process level stays off whatever a tenant or agent says. **Personal MCP connectors** has no env kill switch.
3. A request override (from a client or service principal) can only **switch features off**. It cannot lift an admin's "off". End-user tokens cannot send the policy at all; it is stripped from their request state.

When `enabled` is off for a tenant or agent, turns fall back to the earlier runtime budgets, unless the tenant stored explicit `chat_runtime_policy` values, which still win.

The resolved policy is recorded per turn, so Third Eye shows which features were on for a given request (section 6).

## 2) Tool confirmation tiers

Confirmation is secure by default: on an interactive channel, a tool call needs a human decision unless it is positively known to be read-only. Interactive channels are web/admin chat, the desktop app, Teams and Lark by default (`CHAT_TOOL_CONFIRMATION_CHANNELS` overrides the list). Email, MCP host connectors, ambient runs and internal jobs cannot answer a card, so "ask" policies do nothing there; **Block** still applies everywhere.

The gate decides in this order (first match wins):

1. Discovery tools (`skill_search`, `skill_load`, `tool_search`) never ask.
2. **Admin per-tool policy** on `MCP Registry` (`/admin/capabilities`):
   - **Block** — the tool is hidden and every call refused, on every channel.
   - **Always ask** — a card every time.
   - **Always allow** — no card, unless the active skill requires confirmation.
   - **Automatic** (default) — continue below.
3. A skill with `requires_confirmation` — card.
4. `CHAT_TOOL_CONFIRMATION_DENY_LIST` — card. Matches server-prefixed names too (`crm:send_email`).
5. `CHAT_TOOL_CONFIRMATION_ALLOW_LIST` — no card.
6. `CHAT_TOOL_CONFIRMATION_READONLY_TOOLS` (`*` globs) — no card.
7. Platform built-ins:
   - read-only platform tools — no card;
   - **general harness internal writes** — no card on general turns: `agent_memory_write`, `agent_memory_expire`, `memory_write`, `wiki_propose_edit`, `session_state_set`, `session_state_delete`, `workflow_state_set`, `generate_file`, `file_attach`;
   - `code_execute` — no card only when **Run code without a confirmation card** resolves on.
8. A read verb in the name with no mutating token (`get_`, `list_`, ...) — no card.
9. Everything else (unknown names, `run`, `execute`, `send`, `delete`, MCP tools on business systems, workflow triggers, share links, desktop dispatch) — card.

Extra rules:

- Platform tiers apply only to bare names or the `platform:` alias. An MCP server's tool named `x:code_execute` never inherits the platform tier.
- `web_fetch` asks when the URL has a query string that `web_search` did not return in the same turn (blocks exfiltration through query strings). Plain URLs and search results run without a card.
- Desktop-app chats: every call to the user's desktop tools gets a card, even for read-only names. Admin **Always allow** and the user's "Always allow in this chat" still work.
- Auto-approval tiers apply to general turns only. Strict workflows, pinned skill runs and desktop-local skill runs keep their cards.
- Plan, Ask and Research modes only expose read-only tools; MCP tool annotations (`readOnlyHint`) feed that classification.

**"Always allow in this chat" grants** are stored in session state, scoped to one conversation, cover the tool name for any arguments, and are reloaded from the server every turn (client copies are dropped). They never override **Always ask**, **Block**, the deny list, a skill's `requires_confirmation`, or data-classification escalations. Users revoke them in the session context panel (`GET`/`DELETE /api/chat/sessions/{id}/tool-grants`). Rewind and version restore clear them.

## 3) Personal connectors (user MCP connectors)

Users can add their own remote MCP servers in chat. This is **off by default**.

Open `YAA\F Settings` (`/admin/settings/yaaif-settings`) → **Connectors**:

- **Personal connectors**:
  - **Allow personal connectors** — turning it off hides every user's connector tools.
  - **Allowed domains** — exact match or any subdomain. IP addresses must match exactly. `https` only, no credentials in the URL.
  - **Allow API-token connectors** — users paste a static token. OAuth sign-in is always allowed.
  - **Connectors per user** — default 10.
  - **Save connector policy**.
- **Connector catalog** — pre-approved servers users connect with one click (**Server URL**, **Description**, **Authentication**, **Featured**, enable/disable).
- **Connectors in use** — who added what, and its status.

API (needs `agent.mcp_tools.read` / `agent.mcp_tools.write`):

| Endpoint | Purpose |
| --- | --- |
| `GET`/`PUT /api/mcp-tools/user-connector-policy` | `{enabled, allowed_domains[], allow_bearer_tokens, max_per_user}` |
| `GET`/`POST /api/mcp-tools/user-connector-catalog`, `PUT`/`DELETE .../{id}` | Catalog entries |
| `GET /api/mcp-tools/user-connectors` | Usage list |

How it behaves:

- The policy is re-checked on every turn. A connector whose domain is no longer allowed stops working (users see **Blocked by org policy**).
- Connector tools are added only for the user who owns the connector, and every call checks ownership again.
- API tokens are stored in the credential store as an MCP HTTP credential, not inline. Without a credential store they are refused. Deleting the connector deletes the credential.
- OAuth connectors need the user to enter a client ID and secret; there is no dynamic client registration.
- Connector tool calls go through the confirmation gate like any other tool.
- The **Personal MCP connectors** harness switch (section 1) can pause connectors for a tenant or agent without deleting them.

Before enabling for broad use, read the open connector findings in `SECURITY_REVIEW_general_harness.md`: private-network egress and unchecked OAuth URLs (high), OAuth callback not bound to the signed-in user (medium), and remote tool annotations trusted for read-only classification (medium). Keep **Allowed domains** tight until those are closed.

Known gaps: the MCP Registry page lists connector servers like other MCP servers; do not map one user's connector to an agent. Two users' connectors that expose the same prompt name or resource URI collide.

## 4) Budgets and cost routing

Four independent controls:

| Control | Unit | Scope | What happens at the limit |
| --- | --- | --- | --- |
| Per-turn ceiling `max_turn_tokens` | Billable tokens (total minus cache reads) | Tenant / agent / request / mode | The turn stops running tools and writes the reply from what it has (`loop_abort_reason: turn_token_budget`) |
| User token budget | Total tokens | User / team (`Token Budgets` (`/admin/token-budgets`)) | Checked when a turn starts and during the loop; reason `user_token_budget`; a user already over budget gets a fixed notice with no model call. Fails open. Ambient steps exempt |
| Tenant monthly cost budget | Estimated USD | Tenant | `warn`, `route_cheap` or `block` |
| Simple-turn routing | Model choice | Tenant / agent | Short, tool-free turns go to a cheaper model |

### Per-turn token ceiling

Set it on the **Assistant** tab as **Per-turn token ceiling** (whole number 1,000–50,000,000; empty = profile default). Defaults: 500,000 for the balanced profile, 1,000,000 for capability_first, off for legacy and ambient. Daily per-user budgets are separate (Token Budgets; see [Teams, token budgets, and usage](./teams-and-token-usage.md)).

### Tenant monthly cost budget

agent-service keeps a monthly ledger of estimated spend per tenant and model (`tenant_cost_usage`), priced from the built-in model catalog plus `MODEL_PRICING_JSON`. It records every model call, even with telemetry off. It is an estimate for budgeting; billing-grade cost stays in telemetry-service.

There is no admin UI yet. Use the API (needs `agent.guardrails.read` / `agent.guardrails.write`):

```http
PUT /api/harness/cost-budget
X-Tenant-ID: <tenant>

{"monthly_limit_usd": 5000, "soft_limit_percent": 80, "over_limit_action": "route_cheap"}
```

| Field | Rule |
| --- | --- |
| `monthly_limit_usd` | 0–10,000,000. `0` deletes the budget |
| `soft_limit_percent` | 1–100, default 80 |
| `over_limit_action` | `warn` (default), `route_cheap`, `block` |

| Action | From the soft limit | At 100% |
| --- | --- | --- |
| `warn` | Nothing changes; the report shows the overrun | Same |
| `route_cheap` | Chat turns use the simple-turn model | Same |
| `block` | Chat turns use the simple-turn model | Chat turns are refused without a model call: *Your organization has reached its monthly AI usage budget…* |

Ambient workflow steps are never cut off. `route_cheap` only has an effect when `simple_turn_model_config_id` is set (below). Budget status is cached for 30 seconds per replica, so a change can take that long to reach every replica.

`GET /api/harness/cost-budget` returns the budget and its status (`no_budget`, `ok`, `soft_limit`, `exceeded`). `GET /api/harness/cost-report?month=YYYY-MM` returns per-model calls, tokens and cost, totals, and a monthly trend. Models with no known price are flagged `unpriced`.

### Price overrides (`MODEL_PRICING_JSON`)

USD per million tokens, keyed by model id:

```json
{"gpt-4o": {"input_per_mtok": 2.5, "output_per_mtok": 10, "cache_read_per_mtok": 1.25, "cache_write_per_mtok": 0}}
```

Same shape as telemetry-service. Set it when the catalog has no price for a model you use, or your contract price differs.

### Simple-turn cost routing

In the chat channel's `model_selection_policy` (tenant or agent harness settings):

| Key | Meaning |
| --- | --- |
| `simple_turn_model_config_id` | Cheaper `llm_model_configs` id for simple turns. Empty = routing off |
| `simple_turn_max_chars` | Maximum message length for a simple turn (20–4000, default 280) |

A turn is simple when no skill is active, the message is short, there are no files or card actions, it is not a continuation ("yes", "go ahead"), and nothing in it reads like it needs a tool or fresh data (search, files, mail, schedule, report, …). Tools stay in scope, so a misjudged turn still works on the smaller model.

A user's own model pick, an explicit skill model and a chat-mode model always win. A session whose data class is above the routed model's clearance is never routed. Ambient and sub-agent turns are never routed.

These keys are not in the admin UI yet. Read the tenant settings with `GET /api/harness/settings`, add the keys under `defaults.chat.model_selection_policy`, and send the chat block back with `PUT /api/harness/settings`.

## 5) Prompt caching

With **Provider prompt caching** on (and `CHAT_PROMPT_CACHE_ENABLED`):

- **Anthropic**: cache breakpoints on the last tool, the system prompt, and the newest message.
- **OpenAI**: a `prompt_cache_key` per tenant, agent and tool set. OpenAI-compatible servers get it only for models listed in `CHAT_PROMPT_CACHE_KEY_COMPAT_MODELS`, because unknown fields can return 400.
- **Gemini**: relies on implicit caching over the now-stable prefix.
- **All providers**: tool order is kept stable, and the system prompt puts stable sections first (core, agent goal, UI contract, always-active skills, reply language, user preferences, project instructions) before per-turn sections.

Measure it with the per-turn `prompt_cache_hit_ratio` (Third Eye, section 6) and the dashboard panels. In the harness evals (12 cases, one model), billable tokens with the cache on were about a fifth of cache-off. If the ratio drops, look for a change that reorders prompt sections or tools.

## 6) Dashboards, alerts, and Third Eye

### Grafana: "Chat General Harness"

File: `observability/grafana/dashboards/core-services/chat-general-harness.json` (uid `chat-general-harness`). In Kubernetes, set `observability.grafanaDashboards.enabled: true` in the chart to ship it as a sidecar ConfigMap (off by default).

Panels: rounds per turn, turn outcomes, deep-run handoff rate, approval card rate and tool confirmation decisions, prompt cache hit ratio (by provider and per turn), tool error rate, billable tokens per tenant per day, and billable token rate against the 7-day baseline.

Metrics behind it: `chat_harness_turns_total`, `chat_harness_turn_rounds`, `chat_harness_tool_calls_total`, `chat_harness_input_tokens_total`, `chat_harness_cached_tokens_total`, `chat_harness_billable_tokens_total`, `chat_harness_prompt_cache_hit_ratio`, `chat_harness_tool_confirmations_total`, `chat_harness_deep_run_handoffs_total`.

### Alerts

File: `observability/prometheus/alerts/chat-general-harness.yml`. Ship it with `observability.prometheusRules.enabled: true` (off by default). CI checks it with promtool.

| Alert | Fires when | Severity |
| --- | --- | --- |
| `ChatHarnessCostSpike` | A tenant's billable token rate runs above 3× its 7-day average for 30 minutes, with over 1M tokens in the last hour | warning |
| `ChatHarnessToolErrorRateHigh` | Over 20% of general-harness tool calls failed in 15 minutes (at least 50 calls) | warning |
| `ChatHarnessPromptCacheHitRatioLow` | Under 20% of input tokens served from cache for an hour (over 2M input tokens) | info |

### Third Eye: Harness section

In `LLM Sessions` (`/admin/llm-sessions`) → **YAA\F Thrid Eye**, each session and request has a **Harness** section: **General harness** or **Skill-routed**, **Rounds per turn**, **Prompt cache hit ratio**, **Tool error rate**, **Billable tokens**, **Approval cards**, **Auto-approved**, **Always-allow grants**, **Deep work handoffs**, plus loop-abort reasons. Approval waits and decisions, `ask_user` questions, generated files, citation sources and sub-agent calls appear as steps in the request flow. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

Users who can read sessions (`agent.sessions.read`) get **Open in Thrid Eye** on chat replies in the web chat.

## 7) Eval pipeline and CI gate

### Feedback to eval candidates

Thumbs-down feedback from chat (`chat_message_feedback`) can become candidate regression cases:

1. **Export.** Set `CHAT_EVAL_FEEDBACK_EXPORT_INTERVAL` (for example `6h`) to run it on a timer, or call `POST /api/harness/eval-candidates/export`. Each new thumbs-down row gets the user prompt behind it and a candidate case (status `candidate`, or `unresolved` when the prompt cannot be found).
2. **Review.** `GET /api/harness/eval-candidates?status=candidate`, then `PUT /api/harness/eval-candidates/{feedback_id}` with `{"status": "accepted" | "rejected", "case": {...}}`. Scrub and tighten the case before accepting: prompts come from real chats and can hold personal data.
3. **Pull.** `GET /api/harness/eval-candidates/download` returns accepted cases only. `scripts/evals/pull-feedback-candidates.sh` merges them into `agent-service/internal/chat/testdata/general_evals/feedback_candidates.json`. Review the diff before committing.

Reads need `agent.guardrails.read`; export and review need `agent.guardrails.write`.

### Runner and CI

The eval set is `agent-service/internal/chat/testdata/general_evals/` (`evals.json`, accepted `feedback_candidates.json`, fixtures, `README.md`, and the latest results in `RESULTS.md`). The runner is `agent-service/cmd/general-evals`: it sends each case to a live agent-service and grades the SSE frames (tools called, reply text, generated files, loop-abort reason). Useful flags: `-only`, `-skip`, `-min-pass-rate` (default 0.8), `-report`, `-assume-setup`, `-judge`.

`.github/workflows/general-evals.yml` runs it on pushes to `main` and pull requests that touch the chat runtime, the runner or the workflow, and on manual dispatch (optional model and case filter). The gate fails below a **0.8** pass rate (override with `GENERAL_EVALS_MIN_PASS_RATE`). It needs:

| Setting | Kind |
| --- | --- |
| `GENERAL_EVALS_AGENT_SERVICE_URL` | Repository or organization variable. The job is skipped while it is unset |
| `GENERAL_EVALS_TENANT_ID`, `GENERAL_EVALS_AGENT_ID` | Variable (repository or `evals` environment) |
| `GENERAL_EVALS_USER_EMAIL`, `GENERAL_EVALS_MODEL_CONFIG_ID` | Optional variables |
| `GENERAL_EVALS_TOKEN` | Secret |

It grades the build **deployed** in the eval environment, not the pull request checkout. Point that environment at the change under test to evaluate a pull request. Cases that need fixtures the target does not have (files, skills, memory, prior sessions, grants) are skipped unless `-assume-setup` says the target provides them.

## 8) Starter prompts and chat models

An empty chat shows up to a few clickable suggestions. The first list found wins:

1. The **project's** starter prompts (project settings, one per line).
2. The **agent's** starter prompts: open the agent in `Agents` (`/admin/agents`) and fill **Starter prompts**, one per line, at most 6 (stored as `harness_defaults.chat.starter_prompts`).
3. Four built-in, localized suggestions.

There is no tenant-level list.

In the same agent panel, **Models users can pick in chat** lists the models users may choose in the composer and in **Regenerate with**. The server rejects any other model (`model_not_allowed`).

## 9) Rollout and runbooks

- `agent-service/docs/RUNBOOK_general_harness.md` — switches and safe defaults, the forward-only schema revision and how to re-stamp it for a binary rollback, Helm migration hook ordering.
- `agent-service/docs/ROLLOUT_general_harness.md` — staged rollout by tenant with the per-tenant switch, the dashboard signals and thresholds to watch, and explicit rollback triggers.
- `agent-service/docs/RETENTION_chat_data.md` — retention periods and user offboarding (summary below).
- `scripts/loadtest/general-chat/` — load-test tool and recorded results, for sizing agent-service before the full rollout.
- `agent-service/docs/SECURITY_REVIEW_general_harness.md` — what was reviewed, what was fixed, and open findings.
- `docs/chat-ui-backend-communication.md` — the chat client and server protocol.

The fastest backout is `CHAT_GENERAL_HARNESS_ENABLED=false` plus a restart. For a narrower change, switch a single feature off on the **Assistant** tab for the affected tenant or agent.

## Data retention and offboarding

The harness stores data that older chat did not: tool-call previews and thinking time on replies, share links, archived edit/regenerate versions, scheduled task runs, eval candidates and feedback. Each has an enforced retention period (days; `0` keeps forever):

| Key | Data | Default |
| --- | --- | --- |
| `tool_call_summary_days` | Tool-call previews (`tool_calls`) and `thinking_duration_ms` on replies; the reply text stays, old replies lose their tool cards | 90 |
| `share_link_days` | Share links, counted from expiry or revocation | 30 |
| `branch_archive_days` | Inactive edit/regenerate versions | 180 |
| `scheduled_task_run_days` | Finished runs of scheduled tasks, and disabled scheduled tasks | 30 |
| `eval_candidate_days` | Eval case payload of rejected or unresolved candidates | 90 |
| `feedback_days` | Thumbs ratings with comment and excerpt (candidates waiting for review are kept) | 365 |

Operators set process defaults with `CHAT_RETENTION_*` env vars (`CHAT_RETENTION_SHARE_LINK_DAYS`, …; `CHAT_RETENTION_INTERVAL` default `12h`, `CHAT_RETENTION_ENABLED`). Tenant admins override any period in `Guardrails` (`/admin/guardrails`) → **Harness** → **Chat** channel → **Assistant** tab → **Data retention**. Each field shows the platform default as its placeholder and the period that applies below it; enter whole days (`0` keeps forever, at most 3650), leave a field empty to follow the platform default, or click **Use platform defaults** to clear every override, then **Save**. The section exists only at tenant level on the Chat channel (agents and the Email channel do not have their own periods). A **Pruning paused** badge means the operator set `CHAT_RETENTION_ENABLED=false`.

The same setting is stored under `chat.data_retention` in the harness settings, so the API works too:

```http
PUT /api/harness/settings
X-Tenant-ID: <tenant>

{"defaults": {"chat": {"data_retention": {"share_link_days": 7, "feedback_days": 180}}}}
```

An empty object (`"data_retention": {}`) returns to the process defaults. `GET /api/harness/retention` shows the defaults, the tenant's overrides and the effective periods. Every Deep work run is also capped by `DEEP_RUN_RETENTION_DAYS` (default 30).

User memories are kept by api-server and follow `MEMORY_RETENTION_WORKING|EPISODIC|PROCEDURAL|SEMANTIC|PERSONAL` (Go durations, default keep).

**Offboarding.** Deleting a user in [User management](./user-management.md) also deletes, in that tenant: their agent memories, share links, archived versions, tool-call previews on their replies, feedback and eval candidates, personal preferences, scheduled tasks and Deep work runs, personal connectors (with stored tokens), project memberships and projects only they used. Projects they owned that others still use are kept for an ownership transfer. Chat transcripts and files are not deleted by offboarding. If the agent-service part fails (logged by api-server), repeat it safely under **Data retention** → **Re-run offboarding purge**: enter the user's id and/or email (both catch more), confirm, and the result lists what was removed and any projects that still need a new owner. The API is `POST /api/harness/retention/purge-user` with `{"user_id": "...", "email": "..."}` (needs `agent.guardrails.write`). Deactivating a user deletes nothing.

Deleting a tenant removes all of this data with the rest of the tenant.

Full detail, including what is not deleted and the job's metrics: `agent-service/docs/RETENTION_chat_data.md`.

## Known limitations

- Several controls have no admin UI yet: the tenant cost budget and cost report, simple-turn routing, and eval candidate review. Use the APIs above.
- Scheduled task runs have no user sign-in token, so tools that need the user's own OAuth sign-in can fail. The admin Triggers UI also lists `chat_task` triggers and may try to resolve them as workflows.
- `web_fetch` can still reach any public URL without a query string after a prompt injection (accepted risk, documented in the security review).
- Artifact **Run scripts** does not appear under the production web and desktop content security policies, so **Ask to fix** is effectively unavailable there.
- Memory suggestions use an English-only heuristic.
