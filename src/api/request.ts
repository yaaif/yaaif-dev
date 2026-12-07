import type {
  ConnectionSettings,
  ConsoleVariables,
  HttpMethod,
  KeyValue,
  PreparedRequest,
  RequestDefinition,
  RequestDraft,
  RequestFailure,
  ResponseRecord,
} from './types';

const VARIABLE_PATTERN = /\{\{\s*([a-zA-Z][\w-]*)\s*\}\}/g;
const SENSITIVE_HEADER =
  /^(authorization|proxy-authorization|x-yaaif-platform-key|x-api-key|api-key|x-auth-token)$/i;

export function createDraft(definition: RequestDefinition): RequestDraft {
  return {
    definitionId: definition.id,
    name: definition.name,
    method: definition.method,
    path: definition.path,
    auth: definition.auth ?? 'inherit',
    headers: (definition.headers ?? []).map((item, index) => ({ ...item, id: `header-${index}` })),
    query: (definition.query ?? []).map((item, index) => ({ ...item, id: `query-${index}` })),
    body: definition.body ?? '',
  };
}

export function interpolate(value: string, variables: ConsoleVariables): string {
  return value.replace(VARIABLE_PATTERN, (match, name: string) => {
    const replacement = variables[name]?.trim();
    return replacement ? replacement : match;
  });
}

export function variableNames(value: string): string[] {
  return [...value.matchAll(VARIABLE_PATTERN)].map((match) => match[1]);
}

export function validateBaseUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) throw new Error('Enter your YAAIF platform URL.');
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error('Enter a complete platform URL, including http:// or https://.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('The platform URL must use HTTP or HTTPS.');
  }
  if (url.username || url.password) throw new Error('Do not put credentials in the platform URL.');
  if (url.search || url.hash)
    throw new Error('Remove query parameters and fragments from the platform URL.');
  return trimmed;
}

function enabledRows(rows: KeyValue[]) {
  return rows.filter((row) => row.enabled && row.key.trim());
}

function unresolved(value: string): string[] {
  return variableNames(value);
}

export function prepareRequest(
  draft: RequestDraft,
  settings: ConnectionSettings,
  variables: ConsoleVariables,
): PreparedRequest {
  const baseUrl = validateBaseUrl(settings.baseUrl);
  const resolvedVariables: ConsoleVariables = {
    ...variables,
    baseUrl,
    tenantId: settings.tenantId,
  };
  const resolvedPath = interpolate(draft.path.trim(), resolvedVariables);
  const missing = unresolved(resolvedPath);
  if (missing.length) {
    throw new Error(
      `Set the ${[...new Set(missing)].join(', ')} variable${missing.length > 1 ? 's' : ''} before sending.`,
    );
  }
  if (!resolvedPath.startsWith('/') && !/^https?:\/\//i.test(resolvedPath)) {
    throw new Error('The request path must start with / or be a complete HTTP(S) URL.');
  }

  const url = new URL(resolvedPath, `${baseUrl}/`);
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('Only HTTP(S) requests are supported.');
  for (const row of enabledRows(draft.query)) {
    const key = interpolate(row.key, resolvedVariables);
    const value = interpolate(row.value, resolvedVariables);
    if (unresolved(key).length || unresolved(value).length) {
      throw new Error(`Resolve every variable in the query parameter ${row.key}.`);
    }
    url.searchParams.append(key, value);
  }

  const headers: Record<string, string> = {};
  for (const row of enabledRows(draft.headers)) {
    const rawValue = row.value.trim();
    const onlyVariable = rawValue.match(/^\{\{\s*([\w-]+)\s*\}\}$/)?.[1];
    if (onlyVariable && !resolvedVariables[onlyVariable]?.trim()) continue;
    const key = interpolate(row.key, resolvedVariables);
    const value = interpolate(row.value, resolvedVariables);
    if (unresolved(key).length || unresolved(value).length) {
      throw new Error(`Resolve every variable in the ${row.key} header, or disable it.`);
    }
    headers[key] = value;
  }

  if (
    settings.sendTenantHeader &&
    settings.tenantId.trim() &&
    !Object.keys(headers).some((key) => key.toLowerCase() === 'x-tenant-id')
  ) {
    headers['X-Tenant-ID'] = settings.tenantId.trim();
  }
  const auth = draft.auth === 'inherit' ? settings.authMode : draft.auth;
  if (auth !== 'none') {
    if (!settings.credential)
      throw new Error('Enter a credential or change the request auth mode to None.');
    if (auth === 'bearer') headers.Authorization = `Bearer ${settings.credential}`;
    if (auth === 'platform-key') headers['X-YAAIF-Platform-Key'] = settings.credential;
  }

  const body = draft.body ? interpolate(draft.body, resolvedVariables) : '';
  if (unresolved(body).length) {
    const names = [...new Set(unresolved(body))];
    throw new Error(
      `Set the ${names.join(', ')} variable${names.length > 1 ? 's' : ''} in the request body.`,
    );
  }
  if (!['GET', 'DELETE'].includes(draft.method) && body) {
    if (!Object.keys(headers).some((key) => key.toLowerCase() === 'content-type')) {
      headers['Content-Type'] = 'application/json';
    }
  }

  return {
    url: url.toString(),
    method: draft.method,
    headers,
    ...(body && !['GET', 'HEAD'].includes(draft.method) ? { body } : {}),
  };
}

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      SENSITIVE_HEADER.test(key)
        ? value.startsWith('Bearer ')
          ? 'Bearer [redacted]'
          : '[redacted]'
        : value,
    ]),
  );
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'"'"'`)}'`;
}

export function generateCurl(request: PreparedRequest): string {
  const lines = [`curl --request ${request.method}`, `  --url ${shellQuote(request.url)}`];
  for (const [key, value] of Object.entries(request.headers)) {
    if (SENSITIVE_HEADER.test(key)) {
      const expression =
        key.toLowerCase() === 'authorization' && value.startsWith('Bearer ')
          ? 'Bearer $YAAIF_TOKEN'
          : '$YAAIF_TOKEN';
      lines.push(`  --header "${key}: ${expression}"`);
    } else {
      lines.push(`  --header ${shellQuote(`${key}: ${value}`)}`);
    }
  }
  if (request.body) lines.push(`  --data-raw ${shellQuote(request.body)}`);
  return lines.join(' \\\n');
}

export function formatResponseBody(body: string, contentType: string): string {
  if (!body) return '';
  if (contentType.includes('json') || /^\s*(?:\[|\{)/.test(body)) {
    try {
      return JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      return body;
    }
  }
  return body;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface ExecuteOptions {
  fetcher?: typeof fetch;
  timeoutMs?: number;
  signal?: AbortSignal;
  maxResponseBytes?: number;
}

export async function executeRequest(
  prepared: PreparedRequest,
  options: ExecuteOptions = {},
): Promise<ResponseRecord> {
  const fetcher = options.fetcher ?? fetch;
  const timeoutMs = options.timeoutMs ?? 30_000;
  const maxResponseBytes = options.maxResponseBytes ?? 10 * 1024 * 1024;
  const controller = new AbortController();
  let timedOut = false;
  const abortFromParent = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', abortFromParent, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const startedAt = performance.now();

  try {
    const response = await fetcher(prepared.url, {
      method: prepared.method,
      headers: prepared.headers,
      body: prepared.body,
      signal: controller.signal,
      redirect: 'follow',
      cache: 'no-store',
      credentials: 'omit',
    });
    const declaredLength = Number(response.headers.get('content-length') ?? 0);
    if (declaredLength > maxResponseBytes) {
      throw new Error(`Response exceeds the ${formatBytes(maxResponseBytes)} console limit.`);
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxResponseBytes) {
      throw new Error(`Response exceeds the ${formatBytes(maxResponseBytes)} console limit.`);
    }
    const contentType = response.headers.get('content-type') ?? '';
    const isText =
      !contentType ||
      /json|text|xml|javascript|x-www-form-urlencoded|event-stream|yaml/i.test(contentType);
    const rawBody = isText
      ? new TextDecoder().decode(buffer)
      : `[Binary ${contentType || 'response'} omitted; ${formatBytes(buffer.byteLength)} received.]`;
    return {
      id: crypto.randomUUID(),
      requestName: '',
      method: prepared.method,
      url: prepared.url,
      status: response.status,
      statusText: response.statusText,
      durationMs: Math.round(performance.now() - startedAt),
      sizeBytes: buffer.byteLength,
      headers: [...response.headers.entries()],
      body: formatResponseBody(rawBody, contentType),
      contentType,
      receivedAt: Date.now(),
    };
  } catch (error) {
    const failure = new Error(
      timedOut
        ? `The request exceeded the ${Math.max(1, Math.round(timeoutMs / 1000))} second timeout.`
        : options.signal?.aborted
          ? 'The request was cancelled.'
          : error instanceof Error && error.message.startsWith('Response exceeds')
            ? error.message
            : 'The browser could not complete the request. Check the platform URL, TLS certificate, mixed-content rules, and CORS configuration.',
    ) as Error & { kind?: RequestFailure['kind'] };
    failure.kind = timedOut ? 'timeout' : options.signal?.aborted ? 'aborted' : 'network';
    throw failure;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abortFromParent);
  }
}

export function isMutation(method: HttpMethod): boolean {
  return method !== 'GET';
}
