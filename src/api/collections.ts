import type { ApiCollection, RequestDefinition } from './types';

const jsonHeaders = [{ key: 'Content-Type', value: 'application/json', enabled: true }];
const jsonBody = (value: unknown) => JSON.stringify(value, null, 2);
const request = (value: RequestDefinition) => value;

export const collections: ApiCollection[] = [
  {
    id: 'getting-started',
    name: 'Getting started',
    shortName: 'Start',
    description:
      'Verify connectivity, discover the platform release, and confirm your tenant identity.',
    requests: [
      request({
        id: 'platform-version',
        name: 'Platform version',
        description:
          'Public release discovery. Use this first to verify the base URL before adding credentials.',
        method: 'GET',
        path: '/api/platform-version',
        auth: 'none',
        docsPath: '/docs/portal/connect',
      }),
      request({
        id: 'my-tenants',
        name: 'My tenants',
        description:
          'List tenants available to the authenticated user. Requires a user/OIDC bearer token.',
        method: 'GET',
        path: '/api/users/me/tenants',
        docsPath: '/docs/platform/getting-started',
      }),
      request({
        id: 'last-tenant',
        name: 'Last active tenant',
        description: 'Read the tenant most recently selected by the authenticated user.',
        method: 'GET',
        path: '/api/users/me/last-tenant',
        docsPath: '/docs/platform/getting-started',
      }),
    ],
  },
  {
    id: 'identity',
    name: 'Identity & access',
    shortName: 'Identity',
    description: 'Inspect tenant users and roles with the appropriate users:read permission.',
    requests: [
      request({
        id: 'list-users',
        name: 'List users',
        description:
          'List users in the selected tenant. Also available to ymp- keys with users:read.',
        method: 'GET',
        path: '/api/users',
        docsPath: '/docs/reference/platform-api-keys',
      }),
      request({
        id: 'get-user',
        name: 'Get user',
        description: 'Read one tenant user by ID. Replace the userId variable before sending.',
        method: 'GET',
        path: '/api/users/{{userId}}',
        docsPath: '/docs/reference/platform-api-keys',
      }),
      request({
        id: 'list-roles',
        name: 'List roles',
        description:
          'List roles available in the selected tenant. Requires users:read or equivalent RBAC access.',
        method: 'GET',
        path: '/api/roles',
        docsPath: '/docs/platform/role-management',
      }),
    ],
  },
  {
    id: 'catalog',
    name: 'Agents & skills',
    shortName: 'Catalog',
    description: 'Explore the live agent and skill catalogs exposed through the API server BFF.',
    requests: [
      request({
        id: 'list-agents',
        name: 'List agents',
        description:
          'List chat, workflow, and desktop agents, including their available chat-mode relations.',
        method: 'GET',
        path: '/api/agents',
        query: [{ key: 'view', value: 'relations', enabled: true }],
        docsPath: '/docs/platform/agents',
      }),
      request({
        id: 'get-agent',
        name: 'Get agent',
        description: 'Read an agent definition and its runtime mappings by agent ID.',
        method: 'GET',
        path: '/api/agents/{{agentId}}',
        docsPath: '/docs/platform/agents',
      }),
      request({
        id: 'list-skills',
        name: 'List skills',
        description: 'List skill packs available to the selected tenant.',
        method: 'GET',
        path: '/api/skills',
        docsPath: '/docs/platform/skills',
      }),
      request({
        id: 'list-skill-tools',
        name: 'List skill tools',
        description: 'Inspect tools linked to skills in the tenant catalog.',
        method: 'GET',
        path: '/api/skills/tools',
        docsPath: '/docs/platform/skills',
      }),
    ],
  },
  {
    id: 'workflows',
    name: 'Ambient workflows',
    shortName: 'Workflows',
    description:
      'Inspect durable workflow definitions and runs, or trigger a workflow deliberately.',
    requests: [
      request({
        id: 'list-workflows',
        name: 'List workflows',
        description: 'List ambient workflow graphs in the selected tenant.',
        method: 'GET',
        path: '/api/v1/ambient/workflows',
        docsPath: '/docs/platform/workflows',
      }),
      request({
        id: 'get-workflow',
        name: 'Get workflow',
        description: 'Read one workflow definition by workflow ID.',
        method: 'GET',
        path: '/api/v1/ambient/workflows/{{workflowId}}',
        docsPath: '/docs/platform/workflows',
      }),
      request({
        id: 'list-workflow-runs',
        name: 'List workflow runs',
        description: 'Inspect durable workflow execution history.',
        method: 'GET',
        path: '/api/v1/ambient/runs',
        docsPath: '/docs/platform/workflow-runs',
      }),
      request({
        id: 'get-workflow-run',
        name: 'Get workflow run',
        description: 'Read one run and its current execution state.',
        method: 'GET',
        path: '/api/v1/ambient/runs/{{runId}}',
        docsPath: '/docs/platform/workflow-runs',
      }),
      request({
        id: 'trigger-workflow',
        name: 'Trigger workflow',
        description: 'Start a real ambient workflow run with the supplied input variables.',
        method: 'POST',
        path: '/api/v1/ambient/workflows/{{workflowId}}/trigger',
        headers: jsonHeaders,
        body: jsonBody({
          source: 'developer-console',
          event_type: 'developer.console.trigger',
          entity_type: 'developer',
          entity_id: 'console-user',
          reason: 'Developer console test',
          input_vars: { message: 'Replace this synthetic test input.' },
        }),
        docsPath: '/docs/reference/workflow-step-types',
        mutationNote:
          'This starts a workflow and may run tools, send messages, or change external systems.',
      }),
    ],
  },
  {
    id: 'chat-mcp',
    name: 'Chat & MCP',
    shortName: 'Chat / MCP',
    description: 'Exercise agent runtime and Model Context Protocol JSON-RPC endpoints.',
    requests: [
      request({
        id: 'begin-chat',
        name: 'Begin chat session',
        description:
          'Register a chat session in telemetry before sending a turn. Use a unique session ID for each test.',
        method: 'POST',
        path: '/agent-service/api/chat/session-begin',
        headers: jsonHeaders,
        body: jsonBody({
          session_id: 'dev-console-001',
          session_channel: 'api',
          agent_id: '{{agentId}}',
          message: 'Hello from the YAAIF developer console.',
          state: {},
        }),
        docsPath: '/docs/reference/chat-ui-backend-communication',
        mutationNote: 'This creates a chat session and telemetry records.',
      }),
      request({
        id: 'send-chat',
        name: 'Send chat message',
        description:
          'Run a non-streaming chat turn. Model usage, tools, and approvals can incur cost or trigger side effects.',
        method: 'POST',
        path: '/agent-service/api/chat',
        headers: jsonHeaders,
        body: jsonBody({
          session_id: 'dev-console-001',
          session_channel: 'api',
          agent_id: '{{agentId}}',
          message: 'Reply with a short connection test confirmation.',
          stream: false,
          state: {},
        }),
        docsPath: '/docs/reference/chat-ui-backend-communication',
        mutationNote: 'This runs an agent turn and may invoke models or external tools.',
      }),
      request({
        id: 'mcp-initialize',
        name: 'MCP initialize',
        description:
          'Start an MCP handshake. Inspect Mcp-Session-Id and protocol metadata in the response.',
        method: 'POST',
        path: '/agent-service/mcp',
        headers: [
          ...jsonHeaders,
          { key: 'Accept', value: 'application/json, text/event-stream', enabled: true },
        ],
        body: jsonBody({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            capabilities: {},
            clientInfo: { name: 'yaaif-dev-console', version: '1.0.0' },
          },
        }),
        docsPath: '/docs/portal/protocols',
        mutationNote: 'This opens an MCP session on the selected installation.',
      }),
      request({
        id: 'mcp-tools-list',
        name: 'MCP tools/list',
        description:
          'List tools for an initialized MCP session. Copy its session response header into mcpSessionId when required.',
        method: 'POST',
        path: '/agent-service/mcp',
        headers: [
          ...jsonHeaders,
          { key: 'Accept', value: 'application/json, text/event-stream', enabled: true },
          { key: 'Mcp-Session-Id', value: '{{mcpSessionId}}', enabled: true },
        ],
        body: jsonBody({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
        docsPath: '/docs/portal/protocols',
        mutationNote: 'This uses an MCP session and may enumerate tenant-specific capabilities.',
      }),
    ],
  },
  {
    id: 'a2a',
    name: 'A2A partner agents',
    shortName: 'A2A',
    description: 'Discover published targets and run Agent2Agent JSON-RPC task flows.',
    requests: [
      request({
        id: 'a2a-publications',
        name: 'List A2A publications',
        description: 'List chat agents and workflows published for partner access.',
        method: 'GET',
        path: '/api/agents/a2a/publications',
        docsPath: '/docs/platform/partner-connections',
      }),
      request({
        id: 'a2a-card',
        name: 'Get published agent card',
        description:
          'Read an authenticated publication card. Use its supportedInterfaces URL for subsequent task calls.',
        method: 'GET',
        path: '/api/a2a/inbound/{{publicationId}}/card',
        docsPath: '/docs/platform/partner-connections',
      }),
      request({
        id: 'a2a-send-message',
        name: 'A2A SendMessage',
        description:
          'Submit a task to a published target using the JSONRPC interface advertised by its card.',
        method: 'POST',
        path: '/a2a-gateway/a2a/v1/{{tenantId}}/{{publicationId}}',
        headers: [...jsonHeaders, { key: 'A2A-Version', value: '1.0', enabled: true }],
        body: jsonBody({
          jsonrpc: '2.0',
          id: 1,
          method: 'SendMessage',
          params: {
            message: {
              messageId: 'dev-console-message-1',
              role: 'ROLE_USER',
              parts: [{ text: 'Reply with a short A2A connection test confirmation.' }],
            },
            configuration: { returnImmediately: true },
          },
        }),
        docsPath: '/docs/platform/partner-connections',
        mutationNote: 'This starts work on a published chat agent or workflow.',
      }),
      request({
        id: 'a2a-get-task',
        name: 'A2A GetTask',
        description:
          'Poll a task returned by SendMessage. Replace taskId with the returned task identifier.',
        method: 'POST',
        path: '/a2a-gateway/a2a/v1/{{tenantId}}/{{publicationId}}',
        headers: [...jsonHeaders, { key: 'A2A-Version', value: '1.0', enabled: true }],
        body: jsonBody({ jsonrpc: '2.0', id: 2, method: 'GetTask', params: { id: '{{taskId}}' } }),
        docsPath: '/docs/platform/partner-connections',
        mutationNote: 'This reads task state through the authenticated A2A interface.',
      }),
    ],
  },
];

export const allRequests = collections.flatMap((collection) =>
  collection.requests.map((definition) => ({ collection, definition })),
);

export function findRequest(id: string | null) {
  return allRequests.find(({ definition }) => definition.id === id) ?? allRequests[0];
}
