import { describe, expect, it, vi } from 'vitest';
import { findRequest } from './collections';
import {
  createDraft,
  executeRequest,
  formatBytes,
  formatResponseBody,
  generateCurl,
  interpolate,
  prepareRequest,
  redactHeaders,
  validateBaseUrl,
} from './request';
import type { ConnectionSettings, RequestDraft } from './types';

const settings: ConnectionSettings = {
  baseUrl: 'https://platform.example.com/',
  tenantId: 'development',
  authMode: 'bearer',
  credential: 'super-secret-token',
  sendTenantHeader: true,
};

function draftFor(id: string): RequestDraft {
  return createDraft(findRequest(id).definition);
}

describe('URL and variable resolution', () => {
  it('normalizes the base URL and interpolates known values', () => {
    expect(validateBaseUrl(settings.baseUrl)).toBe('https://platform.example.com');
    expect(interpolate('/agents/{{agentId}}', { agentId: 'agent-123' })).toBe('/agents/agent-123');
    expect(interpolate('/agents/{{agentId}}', {})).toBe('/agents/{{agentId}}');
  });

  it('rejects invalid and credential-bearing base URLs', () => {
    expect(() => validateBaseUrl('platform.example.com')).toThrow('complete platform URL');
    expect(() => validateBaseUrl('ftp://platform.example.com')).toThrow('HTTP or HTTPS');
    expect(() => validateBaseUrl('https://user:secret@platform.example.com')).toThrow(
      'Do not put credentials',
    );
  });

  it('builds a tenant-aware bearer request with query parameters', () => {
    const prepared = prepareRequest(draftFor('list-agents'), settings, {});
    expect(prepared.url).toBe('https://platform.example.com/api/agents?view=relations');
    expect(prepared.headers).toMatchObject({
      Authorization: 'Bearer super-secret-token',
      'X-Tenant-ID': 'development',
    });
  });

  it('resolves path and body variables', () => {
    const prepared = prepareRequest(draftFor('a2a-get-task'), settings, {
      publicationId: 'pub-123',
      taskId: 'task-456',
    });
    expect(prepared.url).toBe(
      'https://platform.example.com/a2a-gateway/a2a/v1/development/pub-123',
    );
    expect(prepared.body).toContain('"id": "task-456"');
    expect(prepared.headers['A2A-Version']).toBe('1.0');
  });

  it('blocks unresolved path and body variables', () => {
    expect(() => prepareRequest(draftFor('get-agent'), settings, {})).toThrow('agentId');
    expect(() =>
      prepareRequest(draftFor('a2a-get-task'), settings, { publicationId: 'pub' }),
    ).toThrow('taskId');
  });

  it('supports platform-key authentication and public requests', () => {
    const keyed = prepareRequest(
      draftFor('list-users'),
      { ...settings, authMode: 'platform-key' },
      {},
    );
    expect(keyed.headers['X-YAAIF-Platform-Key']).toBe('super-secret-token');
    expect(keyed.headers.Authorization).toBeUndefined();
    const publicRequest = prepareRequest(
      draftFor('platform-version'),
      { ...settings, credential: '' },
      {},
    );
    expect(publicRequest.headers.Authorization).toBeUndefined();
  });

  it('omits an unresolved optional MCP session header', () => {
    const prepared = prepareRequest(draftFor('mcp-tools-list'), settings, {});
    expect(prepared.headers['Mcp-Session-Id']).toBeUndefined();
  });
});

describe('secret-safe request exports', () => {
  it('redacts all sensitive header families', () => {
    expect(
      redactHeaders({
        Authorization: 'Bearer token',
        'X-YAAIF-Platform-Key': 'ymp-secret',
        'Content-Type': 'application/json',
      }),
    ).toEqual({
      Authorization: 'Bearer [redacted]',
      'X-YAAIF-Platform-Key': '[redacted]',
      'Content-Type': 'application/json',
    });
  });

  it('uses an environment placeholder instead of the entered credential in cURL', () => {
    const prepared = prepareRequest(draftFor('list-agents'), settings, {});
    const curl = generateCurl(prepared);
    expect(curl).toContain('Authorization: Bearer $YAAIF_TOKEN');
    expect(curl).not.toContain('super-secret-token');
    expect(curl).toContain("--url 'https://platform.example.com/api/agents?view=relations'");
  });

  it('does not leak platform-key credentials into cURL', () => {
    const prepared = prepareRequest(
      draftFor('list-users'),
      { ...settings, authMode: 'platform-key' },
      {},
    );
    const curl = generateCurl(prepared);
    expect(curl).toContain('X-YAAIF-Platform-Key: $YAAIF_TOKEN');
    expect(curl).not.toContain('super-secret-token');
  });
});

describe('response handling', () => {
  it('formats JSON and byte sizes', () => {
    expect(formatResponseBody('{"ok":true}', 'application/json')).toBe('{\n  "ok": true\n}');
    expect(formatResponseBody('{bad json', 'application/json')).toBe('{bad json');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });

  it('executes a request without browser credentials and formats the response', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('{"status":"ready"}', {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'X-Test': 'yes' },
      }),
    );
    const prepared = prepareRequest(draftFor('platform-version'), settings, {});
    const response = await executeRequest(prepared, { fetcher });
    expect(response.status).toBe(200);
    expect(response.body).toContain('"status": "ready"');
    expect(response.headers).toContainEqual(['x-test', 'yes']);
    expect(fetcher.mock.calls[0][1]).toMatchObject({ credentials: 'omit', cache: 'no-store' });
  });

  it('turns browser fetch failures into actionable CORS guidance', async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    const prepared = prepareRequest(draftFor('platform-version'), settings, {});
    await expect(executeRequest(prepared, { fetcher })).rejects.toThrow('CORS configuration');
  });

  it('aborts requests that exceed the timeout', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    const prepared = prepareRequest(draftFor('platform-version'), settings, {});
    await expect(executeRequest(prepared, { fetcher, timeoutMs: 5 })).rejects.toThrow(
      'exceeded the 1 second timeout',
    );
  });

  it('cancels an in-flight request through the caller signal', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    const controller = new AbortController();
    const prepared = prepareRequest(draftFor('platform-version'), settings, {});
    const pending = executeRequest(prepared, { fetcher, signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toThrow('cancelled');
  });

  it('rejects oversized responses', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('too large', {
        headers: { 'Content-Length': '100' },
      }),
    );
    const prepared = prepareRequest(draftFor('platform-version'), settings, {});
    await expect(executeRequest(prepared, { fetcher, maxResponseBytes: 10 })).rejects.toThrow(
      'console limit',
    );
  });
});
