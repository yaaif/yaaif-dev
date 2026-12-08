import { validateBaseUrl } from './request';

export const DEFAULT_OIDC_CLIENT_ID = 'yaaif-dev-console';
export const DEFAULT_OIDC_SCOPE = 'openid profile email yaaif-platform-api';

export interface BrowserLoginInput {
  baseUrl: string;
  realm: string;
  clientId: string;
  scope: string;
}

export interface BrowserToken {
  accessToken: string;
  expiresIn: number;
  tokenType: string;
  scope: string;
}

export interface AuthorizationRequest {
  url: string;
  state: string;
  nonce: string;
  verifier: string;
  redirectUri: string;
}

interface PendingLogin extends AuthorizationRequest {
  baseUrl: string;
  realm: string;
  clientId: string;
  scope: string;
  createdAt: number;
}

export interface BrowserLoginAttempt {
  state: string;
  popup: Window | null;
}

const STORAGE_PREFIX = 'yaaif.dev.oidc.';
const LOGIN_TIMEOUT_MS = 5 * 60 * 1000;

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function randomValue(length = 32): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(length)));
}

function realmPath(baseUrl: string, realm: string): string {
  const origin = validateBaseUrl(baseUrl);
  const normalizedRealm = realm.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(normalizedRealm)) {
    throw new Error('Enter a valid Keycloak realm name.');
  }
  return `${origin}/auth/realms/${encodeURIComponent(normalizedRealm)}`;
}

export function keycloakTokenUrl(baseUrl: string, realm: string): string {
  return `${realmPath(baseUrl, realm)}/protocol/openid-connect/token`;
}

async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export async function createAuthorizationRequest(
  input: BrowserLoginInput,
  redirectUri: string,
): Promise<AuthorizationRequest> {
  if (!input.clientId.trim()) throw new Error('Enter the public OIDC client ID.');
  const callback = new URL(redirectUri);
  if (
    callback.origin !== window.location.origin ||
    callback.pathname !== '/console/auth/callback'
  ) {
    throw new Error('The OIDC callback must be on the developer portal origin.');
  }
  const state = randomValue(24);
  const nonce = randomValue(24);
  const verifier = randomValue();
  const challenge = await pkceChallenge(verifier);
  const url = new URL(`${realmPath(input.baseUrl, input.realm)}/protocol/openid-connect/auth`);
  url.searchParams.set('client_id', input.clientId.trim());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', input.scope.trim() || DEFAULT_OIDC_SCOPE);
  url.searchParams.set('state', state);
  url.searchParams.set('nonce', nonce);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return { url: url.toString(), state, nonce, verifier, redirectUri };
}

export async function startBrowserLogin(input: BrowserLoginInput): Promise<BrowserLoginAttempt> {
  const redirectUri = `${window.location.origin}/console/auth/callback`;
  const request = await createAuthorizationRequest(input, redirectUri);
  const pending: PendingLogin = {
    ...request,
    baseUrl: input.baseUrl,
    realm: input.realm,
    clientId: input.clientId,
    scope: input.scope,
    createdAt: Date.now(),
  };
  sessionStorage.setItem(`${STORAGE_PREFIX}${request.state}`, JSON.stringify(pending));
  const popup = window.open(request.url, 'yaaif-keycloak-login', 'popup,width=520,height=760');
  if (!popup) {
    sessionStorage.removeItem(`${STORAGE_PREFIX}${request.state}`);
    throw new Error('The sign-in window was blocked. Allow popups for this site and try again.');
  }
  return { state: request.state, popup };
}

export function cancelBrowserLogin(attempt: BrowserLoginAttempt): void {
  sessionStorage.removeItem(`${STORAGE_PREFIX}${attempt.state}`);
  attempt.popup?.close();
}

export function waitForBrowserToken(
  attempt: BrowserLoginAttempt,
  timeoutMs = LOGIN_TIMEOUT_MS,
): Promise<BrowserToken> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(popupTimer);
      window.clearTimeout(timeout);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== attempt.popup) return;
      const data = event.data as {
        type?: string;
        state?: string;
        token?: BrowserToken;
        error?: string;
      };
      if (data?.type !== 'yaaif-oidc-complete' || data.state !== attempt.state) return;
      cleanup();
      attempt.popup?.close();
      if (data.error) reject(new Error(data.error));
      else if (data.token?.accessToken) resolve(data.token);
      else reject(new Error('The sign-in callback did not return an access token.'));
    };
    const popupTimer = window.setInterval(() => {
      if (attempt.popup?.closed) {
        cleanup();
        reject(new Error('Sign-in was cancelled before Keycloak returned a token.'));
      }
    }, 500);
    const timeout = window.setTimeout(() => {
      cleanup();
      attempt.popup?.close();
      reject(new Error('Keycloak sign-in timed out. Start it again.'));
    }, timeoutMs);
    window.addEventListener('message', onMessage);
  });
}

function pendingLogin(state: string): PendingLogin {
  const key = `${STORAGE_PREFIX}${state}`;
  const raw = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  if (!raw)
    throw new Error(
      'This sign-in attempt is unknown or has already been completed. Start again from the console.',
    );
  const pending = JSON.parse(raw) as PendingLogin;
  if (Date.now() - pending.createdAt > LOGIN_TIMEOUT_MS) {
    throw new Error('This sign-in attempt expired. Start again from the console.');
  }
  return pending;
}

function nonceFromIdToken(idToken: unknown): string {
  if (typeof idToken !== 'string') return '';
  try {
    const part = idToken.split('.')[1];
    const normalized = part.replaceAll('-', '+').replaceAll('_', '/');
    const payload = JSON.parse(atob(normalized)) as { nonce?: unknown };
    return typeof payload.nonce === 'string' ? payload.nonce : '';
  } catch {
    return '';
  }
}

export async function completeBrowserLogin(
  search: string,
  options: { fetcher?: typeof fetch } = {},
): Promise<{ state: string; token: BrowserToken }> {
  const params = new URLSearchParams(search);
  const state = params.get('state');
  if (!state)
    throw new Error('The sign-in response is missing its state. Start again from the console.');
  const pending = pendingLogin(state);
  if (params.get('error')) {
    throw new Error(
      params.get('error_description') || params.get('error') || 'Keycloak sign-in failed.',
    );
  }
  const code = params.get('code');
  if (!code) throw new Error('The sign-in response is missing its authorization code.');
  const fetcher = options.fetcher ?? fetch;
  const form = new URLSearchParams();
  form.set('grant_type', 'authorization_code');
  form.set('code', code);
  form.set('redirect_uri', pending.redirectUri);
  form.set('client_id', pending.clientId);
  form.set('code_verifier', pending.verifier);

  let response: Response;
  try {
    response = await fetcher(keycloakTokenUrl(pending.baseUrl, pending.realm), {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      credentials: 'omit',
      cache: 'no-store',
    });
  } catch (error) {
    throw new Error(
      'The browser could not complete the Keycloak token exchange. Check TLS and Keycloak CORS settings.',
      { cause: error },
    );
  }
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const description = [payload.error, payload.error_description]
      .filter((value): value is string => typeof value === 'string' && Boolean(value))
      .join(': ');
    throw new Error(description || `Keycloak returned ${response.status} ${response.statusText}.`);
  }
  if (nonceFromIdToken(payload.id_token) !== pending.nonce) {
    throw new Error('The sign-in response nonce did not match. Start again from the console.');
  }
  if (typeof payload.access_token !== 'string' || !payload.access_token) {
    throw new Error('Keycloak did not return an access token.');
  }
  return {
    state,
    token: {
      accessToken: payload.access_token,
      expiresIn: typeof payload.expires_in === 'number' ? payload.expires_in : 300,
      tokenType: typeof payload.token_type === 'string' ? payload.token_type : 'Bearer',
      scope: typeof payload.scope === 'string' ? payload.scope : pending.scope,
    },
  };
}
