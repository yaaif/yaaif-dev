import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancelBrowserLogin,
  completeBrowserLogin,
  createAuthorizationRequest,
  DEFAULT_OIDC_CLIENT_ID,
  DEFAULT_OIDC_SCOPE,
  keycloakTokenUrl,
  startBrowserLogin,
  type AuthorizationRequest,
  type BrowserLoginInput,
} from './keycloak';

const input: BrowserLoginInput = {
  baseUrl: 'https://platform.example.com/',
  realm: 'yaaif',
  clientId: DEFAULT_OIDC_CLIENT_ID,
  scope: DEFAULT_OIDC_SCOPE,
};

const store = new Map<string, string>();

function seedPending(request: AuthorizationRequest) {
  sessionStorage.setItem(
    `yaaif.dev.oidc.${request.state}`,
    JSON.stringify({ ...request, ...input, createdAt: Date.now() }),
  );
}

function idToken(nonce: string): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ nonce })}.signature`;
}

beforeEach(() => {
  store.clear();
  Object.assign(globalThis, {
    window: {
      location: { origin: 'http://127.0.0.1:3217' },
      open: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      setInterval: vi.fn(),
      clearInterval: vi.fn(),
      setTimeout: vi.fn(),
      clearTimeout: vi.fn(),
    },
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  });
});

describe('public OIDC authorization with PKCE', () => {
  it('builds a secret-free authorization request with S256, state, and nonce', async () => {
    const request = await createAuthorizationRequest(
      input,
      'http://127.0.0.1:3217/console/auth/callback',
    );
    const url = new URL(request.url);
    expect(url.origin).toBe('https://platform.example.com');
    expect(url.pathname).toBe('/auth/realms/yaaif/protocol/openid-connect/auth');
    expect(url.searchParams.get('client_id')).toBe(DEFAULT_OIDC_CLIENT_ID);
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).not.toBe(request.verifier);
    expect(url.searchParams.get('state')).toBe(request.state);
    expect(url.searchParams.get('nonce')).toBe(request.nonce);
    expect(url.searchParams.get('client_secret')).toBeNull();
    expect(url.searchParams.get('scope')).not.toContain('offline_access');
  });

  it('opens a same-origin popup and removes transaction data on cancellation', async () => {
    const popup = { close: vi.fn() };
    vi.mocked(window.open).mockReturnValue(popup as unknown as Window);
    const attempt = await startBrowserLogin(input);
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('/protocol/openid-connect/auth'),
      'yaaif-keycloak-login',
      'popup,width=520,height=760',
    );
    expect(store.has(`yaaif.dev.oidc.${attempt.state}`)).toBe(true);
    cancelBrowserLogin(attempt);
    expect(store.has(`yaaif.dev.oidc.${attempt.state}`)).toBe(false);
    expect(popup.close).toHaveBeenCalled();
  });

  it('reports a blocked popup without leaving a pending transaction', async () => {
    vi.mocked(window.open).mockReturnValue(null);
    await expect(startBrowserLogin(input)).rejects.toThrow('blocked');
    expect(store.size).toBe(0);
  });
});

describe('authorization-code callback', () => {
  it('exchanges the code with its verifier and no client secret', async () => {
    const request = await createAuthorizationRequest(
      input,
      'http://127.0.0.1:3217/console/auth/callback',
    );
    seedPending(request);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          access_token: 'user-access-token',
          expires_in: 3600,
          token_type: 'Bearer',
          scope: DEFAULT_OIDC_SCOPE,
          id_token: idToken(request.nonce),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const result = await completeBrowserLogin(`?code=one-time-code&state=${request.state}`, {
      fetcher,
    });
    expect(result.token.accessToken).toBe('user-access-token');
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe(keycloakTokenUrl(input.baseUrl, input.realm));
    const body = init?.body as URLSearchParams;
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('one-time-code');
    expect(body.get('code_verifier')).toBe(request.verifier);
    expect(body.get('client_secret')).toBeNull();
    expect(store.size).toBe(0);
  });

  it('rejects a nonce mismatch and prevents callback replay', async () => {
    const request = await createAuthorizationRequest(
      input,
      'http://127.0.0.1:3217/console/auth/callback',
    );
    seedPending(request);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ access_token: 'token', id_token: idToken('wrong-nonce') }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    await expect(
      completeBrowserLogin(`?code=code&state=${request.state}`, { fetcher }),
    ).rejects.toThrow('nonce');
    await expect(
      completeBrowserLogin(`?code=code&state=${request.state}`, { fetcher }),
    ).rejects.toThrow('unknown or has already been completed');
  });

  it('rejects Keycloak errors without issuing a token', async () => {
    const request = await createAuthorizationRequest(
      input,
      'http://127.0.0.1:3217/console/auth/callback',
    );
    seedPending(request);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ error: 'invalid_grant', error_description: 'Code verifier is invalid' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    await expect(
      completeBrowserLogin(`?code=wrong-code&state=${request.state}`, { fetcher }),
    ).rejects.toThrow('Code verifier is invalid');
  });

  it('rejects a mismatched or unknown state before making a token request', async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(completeBrowserLogin('?code=code&state=unknown', { fetcher })).rejects.toThrow(
      'unknown',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
