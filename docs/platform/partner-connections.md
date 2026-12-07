---
title: "Connect partner agents and MCP tools"
---

# Connect partner agents and MCP tools

Use A2A when a partner performs a task that may take time, ask a question or return a result. Use MCP when an agent needs to discover and call tools. Publish a YAAIF target, register a partner and enable a connector separately. Start with a test tenant and identities that have access only to its pilot targets.

## Give a partner access to a YAAIF target

1. In **Agents → A2A publications**, select **Chat agent** or **Workflow**, choose an enabled target and select **Publish**. Workflow publication also requires permission to administer ambient workflows.
2. Copy the publication’s Agent Card URL and give it to the partner. A publication has its own URL even when its target is renamed. The caller needs a bearer token issued for this installation and tenant, with access to the underlying agent or workflow.
3. Fetch the card with the same identity that will send the task. Select its `JSONRPC` interface with protocol version `1.0` and use the absolute URL returned in `supportedInterfaces`. The published target accepts text and JSON. The existing `/a2a/invoke` endpoint serves earlier internal integrations.

A minimal first request follows. Send it over HTTPS to the interface URL with `Authorization: Bearer <token>`, `Content-Type: application/json` and `A2A-Version: 1.0`. Replace the example message ID with a unique ID for each logical message.

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "SendMessage",
  "params": {
    "message": {
      "messageId": "pilot-message-1",
      "role": "ROLE_USER",
      "parts": [{ "text": "Look up the sample record." }]
    },
    "configuration": { "returnImmediately": true }
  }
}
```

Omit `returnImmediately` for a blocking call. Store the returned task ID and context ID. Call `GetTask` with `{"id":"<task-id>"}` to poll. Use `ListTasks` to recover the same caller’s tasks. With `TASK_STATE_INPUT_REQUIRED`, send the answer in a new message with a new `messageId` and the returned `taskId` and `contextId`. Approvals go to the approver designated in YAAIF. Poll for the result after the decision. For a workflow question, configure its wait node with `resume_event_type=a2a_input`. The answer is saved under `context.a2a_input` on the same workflow run. To stop an unfinished task, call `CancelTask` and check its returned state.

A published workflow returns its native response by default. To choose a result explicitly, write the value to `context.a2a_output`. An action can bind a value to `a2a_output`, or a tool step can use it as its `output_key`. Strings produce A2A text parts. Objects, arrays, numbers, booleans and explicit nulls produce data parts. An empty string produces an empty text part. If the key is absent and the workflow has no native response, the completed task has no result artifact.

Reuse a message ID after losing its reply only with its original message and identity. To stop onboarding new calls, withdraw the publication. Keep the original caller credential and permissions available while accepted tasks drain. [A2A task and context semantics](https://a2a-protocol.org/latest/specification/#34-task-and-context-management)

## Delegate to a partner

1. In **Integrations → Partner agents**, supply the HTTPS Agent Card URL. For a protected card, supply the tenant discovery credential reference authorized for that URL. Discovery and task invocation have separate credential settings.
2. Select **Review card**, inspect the endpoint and authentication scheme, then choose the local chat agent or workflow. Supply its ID. For tenant authentication, supply the credential reference for that service identity. For personal OAuth, configure the partner’s client ID and register the installation’s `/oauth/partner-agent/callback` URI with the provider. Approve the registration after verifying its destination.
3. For personal access, the user chooses **Sources → Partner agents → Connect my account** in chat. A workflow acting for a user also needs that user’s run-as grant. Disconnecting the account removes the personal grant for future calls.
4. Use the partner with the bound chat agent, or choose **External agent** in the workflow designer. Keep the registered partner ID available when configuring the step. The local delegation task ID tracks subsequent polls, answers and cancellation. The partner’s remote task ID can differ.

If the partner changes its endpoint or authorization server, review the updated card and credential audience before registering the new destination. If a request loses its reply and the partner cannot establish what happened, check the partner’s task history before starting a new request. A cancellation request is complete when the partner confirms the terminal state.

## Connect a hosted MCP tool

In **MCP Tools → Catalog**, search the **Hosted MCP Registry servers** results. Review the published name, version, transport, endpoint and required headers. Select **Review for tenant catalog**, choose the authentication settings and save the connector in **Settings → Connectors**. The registry publishes metadata. Each user still needs the credentials and tool permissions for that connector. [Official MCP Registry](https://registry.modelcontextprotocol.io/) · [MCP registration and host configuration](./mcp.md)

For personal OAuth, explicitly classify the tool as read-only in the tenant’s tool settings if it may resume after sign-in. When a read stops before dispatch, web and desktop chat offer **Reconnect and continue** or **Cancel**. Complete sign-in as the same user and return to the conversation within 15 minutes. The platform checks the current permission and tool configuration and claims the saved call once. For a write or an operation whose delivery is uncertain, inspect the connector’s activity before issuing a new request.

## Troubleshoot a pilot

| Symptom | What to check |
| --- | --- |
| Card discovery returns 401 or 403 | Verify the discovery credential, tenant, issuer and target permissions. The gateway and agent-service both authenticate the caller. |
| No compatible interface during registration | Inspect the card’s absolute HTTPS interface URL, protocol version, binding and offered security schemes. Review the card again if it changed between preview and registration. |
| A previously accepted task cannot be found | Use the original tenant, publication and caller identity. Supply the returned task ID. For a delegation from YAAIF, distinguish the local task ID from the partner’s ID. |
| A task remains working | Inspect the underlying chat run or workflow in YAAIF. A pending approval needs the designated approver. An interrupted conversation can continue with the same task and context. |
| A registry search is empty or unavailable | Check whether that page has any hosted HTTPS transports and whether the registry returned a next cursor. Other catalog sources can still be used independently. |
| A reconnect does not resume a tool | Check the signed-in user, the original session, connector ownership, the tool’s current permission and its administrator-set read-only classification. An expired, cancelled or already claimed request requires a fresh call. |

For a pilot, record the publication ID, scoped caller, message ID, local and remote task IDs, native run ID and timestamps. Verify a normal completion, an input-required turn, an idempotent replay, a denied cross-user request and a confirmed cancellation. Use these identifiers with the workflow run record, chat telemetry and MCP Hosts audit log. Chat telemetry · [Workflow runs](./workflow-runs.md)

The platform repository includes `scripts/test/ecosystem_smoke.py` for these four deployment checks. Configure a published chat agent that echoes a test marker, a published workflow with a nonempty result, a local chat agent and a manual-signal workflow with partner bindings. The two outbound bindings should call the published chat agent. Pass short-lived tokens for the local caller and the partner invocation identity in private files. The runner checks the remote task history for the marker as well as checking the local result.

```sh
scripts/test/ecosystem_smoke.py \
  --origin "$PILOT_ORIGIN" --tenant "$PILOT_TENANT" \
  --caller-token-file "$PILOT_CALLER_TOKEN_FILE" --partner-token-file "$PILOT_PARTNER_TOKEN_FILE" \
  --published-chat "$PILOT_PUBLISHED_CHAT" --published-workflow "$PILOT_PUBLISHED_WORKFLOW" \
  --chat-agent "$PILOT_CHAT_AGENT" --chat-partner "$PILOT_CHAT_PARTNER" \
  --workflow "$PILOT_WORKFLOW" --workflow-partner "$PILOT_WORKFLOW_PARTNER"
```

## Upgrade an existing session database

The five Go modules using ADK Go v2.9.0 require Go 1.26.10 or later. Agent-service migrates its session tables on startup. For a large PostgreSQL events table, prebuild the SDK’s history index using `CREATE INDEX CONCURRENTLY` before starting the new replicas. Check the existing definition and index validity in the session database first. Run the command outside a transaction with the application schema in the search path.

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_events_app_user_session_ts_id
    ON events (app_name, user_id, session_id, "timestamp" DESC, id DESC);
```

The PostgreSQL regression test starts with a v2.1.0 writer, runs startup migration twice, appends with v2.9.0, then reads and appends with v2.1.0. To reproduce it from `services/agent-service`, set `ADK_TEST_POSTGRES_URL` to a disposable PostgreSQL database where the test role may create a schema, then run `go test ./internal/chat -run '^TestADKRollingPostgresUpgrade$' -count=1`. It creates and removes its own uniquely named schema. [ADK Go release notes](https://github.com/google/adk-go/releases/tag/v2.9.0)

