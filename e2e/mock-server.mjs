import http from 'node:http';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers':
    'Authorization,X-Tenant-ID,X-YAAIF-Platform-Key,Content-Type,Accept,A2A-Version,Mcp-Session-Id',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id,X-Request-Id',
};

async function bodyOf(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8');
  if (request.headers['content-type']?.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  return text ? JSON.parse(text) : {};
}

let lastNonce = '';

function idToken(nonce) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ nonce })}.signature`;
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1:4100');
  const blocked = url.pathname.startsWith('/blocked/');
  const headers = blocked ? {} : corsHeaders;
  if (request.method === 'OPTIONS') {
    response.writeHead(204, headers).end();
    return;
  }

  const send = (status, value, extra = {}) => {
    response
      .writeHead(status, {
        'Content-Type': 'application/json',
        'X-Request-Id': 'mock-request-001',
        ...headers,
        ...extra,
      })
      .end(JSON.stringify(value));
  };

  if (url.pathname === '/auth/realms/yaaif/protocol/openid-connect/auth') {
    lastNonce = url.searchParams.get('nonce') || '';
    const redirectUri = url.searchParams.get('redirect_uri');
    if (
      url.searchParams.get('client_id') !== 'yaaif-dev-console' ||
      !redirectUri ||
      url.searchParams.get('code_challenge_method') !== 'S256'
    ) {
      send(400, { error: 'invalid_client' });
      return;
    }
    const callback = new URL(redirectUri);
    callback.searchParams.set('code', 'test-auth-code');
    callback.searchParams.set('state', url.searchParams.get('state') || '');
    response.writeHead(302, { Location: callback.toString(), ...headers }).end();
    return;
  }
  if (url.pathname === '/auth/realms/yaaif/protocol/openid-connect/token') {
    const body = await bodyOf(request);
    if (
      body.grant_type !== 'authorization_code' ||
      body.client_id !== 'yaaif-dev-console' ||
      body.code !== 'test-auth-code' ||
      !body.code_verifier ||
      body.client_secret
    ) {
      send(400, {
        error: 'invalid_grant',
        error_description: 'Authorization code or PKCE verifier is invalid',
      });
      return;
    }
    send(200, {
      access_token: 'test-secret-token',
      expires_in: 3600,
      token_type: 'Bearer',
      scope: 'openid profile email yaaif-platform-api',
      id_token: idToken(lastNonce),
    });
    return;
  }
  if (url.pathname.endsWith('/api/platform-version')) {
    send(200, { platform_version: '2.0.7', status: 'ready' });
    return;
  }
  if (url.pathname === '/api/users/me/tenants') {
    if (request.headers.authorization !== 'Bearer test-secret-token') {
      send(401, { error: 'invalid_token', message: 'The mock token is missing or expired.' });
      return;
    }
    if (request.headers['x-tenant-id'] !== 'development') {
      send(403, { error: 'tenant_context_required' });
      return;
    }
    send(200, { tenants: [{ id: 'development', name: 'Developer sandbox', role: 'ADMIN' }] });
    return;
  }
  if (url.pathname === '/agent-service/mcp') {
    const body = await bodyOf(request);
    if (body.method === 'initialize') {
      send(
        200,
        {
          jsonrpc: '2.0',
          id: body.id,
          result: {
            protocolVersion: '2025-03-26',
            capabilities: { tools: {} },
            serverInfo: { name: 'mock-yaaif', version: '2.0.7' },
          },
        },
        { 'Mcp-Session-Id': 'mock-mcp-session' },
      );
      return;
    }
    if (body.method === 'tools/list') {
      send(200, {
        jsonrpc: '2.0',
        id: body.id,
        result: { tools: [{ name: 'skill_search', description: 'Search skills' }] },
      });
      return;
    }
  }
  if (url.pathname.startsWith('/a2a-gateway/a2a/v1/')) {
    const body = await bodyOf(request);
    if (body.method === 'SendMessage') {
      send(200, {
        jsonrpc: '2.0',
        id: body.id,
        result: {
          id: 'task-mock-001',
          contextId: 'context-mock-001',
          status: { state: 'TASK_STATE_SUBMITTED' },
        },
      });
      return;
    }
    if (body.method === 'GetTask') {
      send(200, {
        jsonrpc: '2.0',
        id: body.id,
        result: {
          id: body.params.id,
          status: { state: 'TASK_STATE_COMPLETED' },
          artifacts: [{ parts: [{ text: 'Mock A2A response' }] }],
        },
      });
      return;
    }
  }
  if (url.pathname.includes('/api/v1/ambient/workflows/') && url.pathname.endsWith('/trigger')) {
    const body = await bodyOf(request);
    send(200, { id: 'run-mock-001', status: 'running', input: body.input_vars });
    return;
  }
  send(404, { error: 'not_found', path: url.pathname });
});

server.listen(4100, '127.0.0.1', () =>
  console.log('Mock YAAIF listening on http://127.0.0.1:4100'),
);
