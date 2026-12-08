import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import {
  AlertTriangle,
  BookOpen,
  Braces,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  Eye,
  EyeOff,
  Globe2,
  History,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Play,
  Search,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { collections, findRequest } from '@site/src/api/collections';
import {
  createDraft,
  executeRequest,
  formatBytes,
  generateCurl,
  isMutation,
  prepareRequest,
  variableNames,
} from '@site/src/api/request';
import type {
  AuthMode,
  ConnectionSettings,
  ConsoleVariables,
  RequestDraft,
  ResponseRecord,
} from '@site/src/api/types';
import KeyValueEditor from './KeyValueEditor';
import TokenDialog from './TokenDialog';
import styles from './styles.module.css';

const defaultSettings: ConnectionSettings = {
  baseUrl: 'https://platform.yaaif.com',
  tenantId: 'default',
  authMode: 'bearer',
  credential: '',
  sendTenantHeader: true,
};

const emptyVariables: ConsoleVariables = {
  agentId: '',
  workflowId: '',
  runId: '',
  userId: '',
  publicationId: '',
  taskId: '',
  mcpSessionId: '',
};

type RequestTab = 'params' | 'headers' | 'body' | 'auth';
type ResponseTab = 'body' | 'headers' | 'history';
type MobilePane = 'collections' | 'request' | 'response';

export default function ApiConsole() {
  const location = useLocation();
  const initial = findRequest(new URLSearchParams(location.search).get('request'));
  const [selected, setSelected] = useState(initial);
  const [draft, setDraft] = useState<RequestDraft>(() => createDraft(initial.definition));
  const [settings, setSettings] = useState<ConnectionSettings>(defaultSettings);
  const [variables, setVariables] = useState<ConsoleVariables>(emptyVariables);
  const [requestTab, setRequestTab] = useState<RequestTab>('params');
  const [responseTab, setResponseTab] = useState<ResponseTab>('body');
  const [mobilePane, setMobilePane] = useState<MobilePane>('request');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(collections.map((collection) => collection.id)),
  );
  const [response, setResponse] = useState<ResponseRecord | null>(null);
  const [history, setHistory] = useState<ResponseRecord[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmMutation, setConfirmMutation] = useState(false);
  const [showCredential, setShowCredential] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tokenDialogOpen, setTokenDialogOpen] = useState(false);
  const [tokenExpiresAt, setTokenExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const abortRef = useRef<AbortController | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  const chooseRequest = (
    collection: typeof selected.collection,
    definition: typeof selected.definition,
  ) => {
    setSelected({ collection, definition });
    setDraft(createDraft(definition));
    setResponse(null);
    setError('');
    setRequestTab('params');
    setResponseTab('body');
    setMobilePane('request');
    window.history.replaceState({}, '', `${window.location.pathname}?request=${definition.id}`);
  };

  useEffect(() => {
    const syncFromLocation = () => {
      const id = new URLSearchParams(window.location.search).get('request');
      if (!id || id === selected.definition.id) return;
      const match = findRequest(id);
      setSelected(match);
      setDraft(createDraft(match.definition));
      setResponse(null);
      setError('');
    };
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, [selected.definition.id]);

  useEffect(() => {
    if (!confirmMutation) return;
    confirmButtonRef.current?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirmMutation(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [confirmMutation]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!tokenExpiresAt) return;
    const interval = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, [tokenExpiresAt]);

  const activeVariables = useMemo(() => {
    const source = [
      draft.path,
      draft.body,
      ...draft.headers.map((row) => `${row.key} ${row.value}`),
      ...draft.query.map((row) => `${row.key} ${row.value}`),
    ].join(' ');
    return [...new Set(variableNames(source))].filter(
      (name) => !['baseUrl', 'tenantId'].includes(name),
    );
  }, [draft]);

  const filteredCollections = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return collections;
    return collections
      .map((collection) => ({
        ...collection,
        requests: collection.requests.filter((request) =>
          `${request.name} ${request.description} ${request.method} ${request.path}`
            .toLowerCase()
            .includes(query),
        ),
      }))
      .filter((collection) => collection.requests.length > 0);
  }, [search]);

  const send = async () => {
    setConfirmMutation(false);
    setCopied(false);
    let prepared;
    try {
      prepared = prepareRequest(draft, settings, variables);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The request is not ready.');
      setMobilePane('request');
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError('');
    setResponse(null);
    setMobilePane('response');
    try {
      const result = await executeRequest(prepared, { signal: controller.signal });
      const record = { ...result, requestName: draft.name };
      setResponse(record);
      setHistory((items) => [record, ...items].slice(0, 20));
      setResponseTab('body');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The request failed.');
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const requestSend = () => {
    if (isMutation(draft.method)) {
      setConfirmMutation(true);
      return;
    }
    void send();
  };

  const copyCurl = async () => {
    try {
      const prepared = prepareRequest(draft, settings, variables);
      await navigator.clipboard.writeText(generateCurl(prepared));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not copy cURL.');
    }
  };

  const closeTokenDialog = useCallback(() => setTokenDialogOpen(false), []);
  const handleToken = useCallback((token: { accessToken: string; expiresIn: number }) => {
    setSettings((current) => ({
      ...current,
      authMode: 'bearer',
      credential: token.accessToken,
    }));
    setTokenExpiresAt(Date.now() + token.expiresIn * 1000);
    setTokenDialogOpen(false);
  }, []);

  const clearSession = () => {
    abortRef.current?.abort();
    setSettings(defaultSettings);
    setVariables(emptyVariables);
    setHistory([]);
    setResponse(null);
    setError('');
    setShowCredential(false);
    setTokenExpiresAt(null);
    setTokenDialogOpen(false);
  };

  const setAuthMode = (authMode: AuthMode | 'inherit') =>
    setDraft((current) => ({ ...current, auth: authMode }));
  const currentDefinition = selected.definition;
  const visibleResponseHeaders = response?.headers ?? [];
  const tokenMinutes = tokenExpiresAt
    ? Math.max(0, Math.round((tokenExpiresAt - now) / 60_000))
    : null;

  return (
    <div className={styles.console}>
      <header className={styles.consoleHeader}>
        <div className={styles.consoleTitle}>
          <span className={styles.consoleMark}>
            <Braces size={18} />
          </span>
          <div>
            <h1>API console</h1>
            <span>WORKSPACE / {selected.collection.name.toUpperCase()}</span>
          </div>
        </div>
        <div className={styles.headerActions}>
          <span className={styles.directBadge}>
            <i /> Direct browser connection
          </span>
          <Link to="/docs/portal/connect" className={styles.headerGuide}>
            <BookOpen size={15} /> Guide
          </Link>
          <button type="button" className={styles.clearButton} onClick={clearSession}>
            <Trash2 size={14} /> Clear session
          </button>
        </div>
      </header>

      <section className={styles.environmentBar} aria-label="Connection settings">
        <div className={styles.environmentLabel}>
          <Globe2 size={16} />
          <span>ENVIRONMENT</span>
        </div>
        <label className={styles.baseUrlField}>
          <span>Platform URL</span>
          <input
            value={settings.baseUrl}
            onChange={(event) => setSettings({ ...settings, baseUrl: event.target.value })}
            placeholder="https://platform.example.com"
            spellCheck={false}
            autoComplete="url"
          />
        </label>
        <label className={styles.tenantField}>
          <span>Tenant ID</span>
          <input
            value={settings.tenantId}
            onChange={(event) => setSettings({ ...settings, tenantId: event.target.value })}
            placeholder="default"
            spellCheck={false}
          />
        </label>
        <label className={styles.authModeField}>
          <span>Authentication</span>
          <select
            value={settings.authMode}
            onChange={(event) =>
              setSettings({ ...settings, authMode: event.target.value as AuthMode })
            }
          >
            <option value="bearer">Bearer token</option>
            <option value="platform-key">Platform key header</option>
            <option value="none">No authentication</option>
          </select>
        </label>
        {settings.authMode !== 'none' && (
          <div className={styles.credentialField}>
            <div className={styles.credentialWithButton}>
              <label>
                <span>
                  Credential{' '}
                  <small>
                    {tokenMinutes !== null ? `OIDC · ${tokenMinutes}m left` : 'memory only'}
                  </small>
                </span>
                <div className={styles.secretInput}>
                  <LockKeyhole size={13} />
                  <input
                    type={showCredential ? 'text' : 'password'}
                    value={settings.credential}
                    onChange={(event) => {
                      setSettings({ ...settings, credential: event.target.value });
                      setTokenExpiresAt(null);
                    }}
                    placeholder={
                      settings.authMode === 'bearer' ? 'Access token or bearer key' : 'ymp-…'
                    }
                    autoComplete="off"
                    data-lpignore="true"
                    spellCheck={false}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCredential(!showCredential)}
                    aria-label={showCredential ? 'Hide credential' : 'Show credential'}
                    title={showCredential ? 'Hide credential' : 'Show credential'}
                  >
                    {showCredential ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>
              {settings.authMode === 'bearer' && (
                <button
                  type="button"
                  className={styles.getTokenButton}
                  onClick={() => setTokenDialogOpen(true)}
                  title="Sign in with Keycloak using the public developer-console OIDC client and PKCE"
                >
                  <KeyRound size={13} /> Get token
                </button>
              )}
            </div>
          </div>
        )}
        <label
          className={styles.tenantToggle}
          title="Automatically add X-Tenant-ID when a tenant is set"
        >
          <input
            type="checkbox"
            checked={settings.sendTenantHeader}
            onChange={(event) =>
              setSettings({ ...settings, sendTenantHeader: event.target.checked })
            }
          />
          <span>Tenant header</span>
        </label>
      </section>

      <div className={styles.mobileTabs} role="tablist" aria-label="Console pane">
        {(['collections', 'request', 'response'] as MobilePane[]).map((pane) => (
          <button
            key={pane}
            type="button"
            role="tab"
            aria-selected={mobilePane === pane}
            className={mobilePane === pane ? styles.mobileActive : ''}
            onClick={() => setMobilePane(pane)}
          >
            {pane === 'collections' ? 'Collections' : pane === 'request' ? 'Request' : 'Response'}
          </button>
        ))}
      </div>

      <div className={styles.workspace}>
        <aside
          className={`${styles.collectionsPane} ${mobilePane === 'collections' ? styles.mobilePaneActive : ''}`}
          aria-label="Request collections"
        >
          <div className={styles.paneHeading}>
            <span>COLLECTIONS</span>
            <span>{collections.reduce((sum, item) => sum + item.requests.length, 0)}</span>
          </div>
          <label className={styles.collectionSearch}>
            <Search size={14} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a request…"
              aria-label="Search requests"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear request search">
                <X size={13} />
              </button>
            )}
          </label>
          <div className={styles.collectionTree}>
            {filteredCollections.map((collection) => {
              const isExpanded = expanded.has(collection.id) || Boolean(search);
              return (
                <section key={collection.id} className={styles.collectionGroup}>
                  <button
                    type="button"
                    className={styles.collectionToggle}
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpanded((current) => {
                        const next = new Set(current);
                        if (next.has(collection.id)) next.delete(collection.id);
                        else next.add(collection.id);
                        return next;
                      })
                    }
                  >
                    {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    <span>{collection.name}</span>
                    <small>{collection.requests.length}</small>
                  </button>
                  {isExpanded && (
                    <div className={styles.requestList}>
                      {collection.requests.map((definition) => (
                        <button
                          type="button"
                          key={definition.id}
                          className={
                            definition.id === selected.definition.id ? styles.requestSelected : ''
                          }
                          onClick={() => chooseRequest(collection, definition)}
                        >
                          <span
                            className={`${styles.method} ${styles[`method${definition.method}`]}`}
                          >
                            {definition.method}
                          </span>
                          <span>{definition.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
            {filteredCollections.length === 0 && (
              <p className={styles.noResults}>No requests match “{search}”.</p>
            )}
          </div>
          <div className={styles.sidebarSafety}>
            <ShieldCheck size={16} />
            <p>
              <strong>Private by design</strong>Credentials and history disappear when this session
              ends.
            </p>
          </div>
        </aside>

        <form
          className={`${styles.requestPane} ${mobilePane === 'request' ? styles.mobilePaneActive : ''}`}
          onSubmit={(event) => {
            event.preventDefault();
            requestSend();
          }}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
              event.preventDefault();
              requestSend();
            }
          }}
        >
          <div className={styles.requestHeading}>
            <div>
              <span className={styles.requestBreadcrumb}>
                {selected.collection.shortName} <ChevronRight size={11} />
              </span>
              <h2>{currentDefinition.name}</h2>
            </div>
            <Link
              to={currentDefinition.docsPath}
              className={styles.docsLink}
              title="Read the related documentation"
            >
              <BookOpen size={14} /> Docs
            </Link>
          </div>
          <p className={styles.requestDescription}>{currentDefinition.description}</p>

          <div className={styles.urlEditor}>
            <select
              value={draft.method}
              onChange={(event) =>
                setDraft({ ...draft, method: event.target.value as RequestDraft['method'] })
              }
              aria-label="HTTP method"
              className={styles[`method${draft.method}`]}
            >
              {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((method) => (
                <option key={method}>{method}</option>
              ))}
            </select>
            <input
              value={draft.path}
              onChange={(event) => setDraft({ ...draft, path: event.target.value })}
              aria-label="Request path or URL"
              spellCheck={false}
            />
            {loading ? (
              <button
                type="button"
                className={styles.stopButton}
                onClick={() => abortRef.current?.abort()}
              >
                <Square size={13} fill="currentColor" /> Stop
              </button>
            ) : (
              <button type="submit" className={styles.sendButton}>
                <Send size={14} /> Send<span>⌘↵</span>
              </button>
            )}
          </div>
          {isMutation(draft.method) && (
            <div className={styles.mutationNotice}>
              <AlertTriangle size={13} /> Live operation — confirmation required
            </div>
          )}

          <div className={styles.requestTabs} role="tablist" aria-label="Request editor">
            {(['params', 'headers', 'body', 'auth'] as RequestTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={requestTab === tab}
                className={requestTab === tab ? styles.tabActive : ''}
                onClick={() => setRequestTab(tab)}
              >
                {tab === 'params'
                  ? 'Params'
                  : tab === 'headers'
                    ? 'Headers'
                    : tab === 'body'
                      ? 'Body'
                      : 'Authorization'}
                {tab === 'headers' && draft.headers.length > 0 && (
                  <small>{draft.headers.length}</small>
                )}
              </button>
            ))}
          </div>

          <div className={styles.requestEditor} role="tabpanel">
            {requestTab === 'params' && (
              <>
                {activeVariables.length > 0 && (
                  <section className={styles.variablesSection}>
                    <div className={styles.editorSectionTitle}>
                      <span>REQUEST VARIABLES</span>
                      <small>Not persisted</small>
                    </div>
                    <div className={styles.variableGrid}>
                      {activeVariables.map((name) => (
                        <label key={name}>
                          <span>{name}</span>
                          <input
                            value={variables[name] ?? ''}
                            onChange={(event) =>
                              setVariables({ ...variables, [name]: event.target.value })
                            }
                            placeholder={`Enter ${name}`}
                            spellCheck={false}
                          />
                        </label>
                      ))}
                    </div>
                  </section>
                )}
                <div className={styles.editorSectionTitle}>
                  <span>QUERY PARAMETERS</span>
                  <small>
                    {settings.baseUrl.replace(/\/+$/, '')}
                    {draft.path.split('?')[0]}
                  </small>
                </div>
                <KeyValueEditor
                  rows={draft.query}
                  kind="query"
                  onChange={(query) => setDraft({ ...draft, query })}
                />
              </>
            )}
            {requestTab === 'headers' && (
              <>
                <div className={styles.editorSectionTitle}>
                  <span>REQUEST HEADERS</span>
                  <small>
                    {settings.sendTenantHeader ? '+ automatic tenant header' : 'Tenant header off'}
                  </small>
                </div>
                <KeyValueEditor
                  rows={draft.headers}
                  kind="header"
                  onChange={(headers) => setDraft({ ...draft, headers })}
                />
                <div className={styles.autoHeader}>
                  <LockKeyhole size={13} />
                  <span>
                    Authorization headers are injected at send time and redacted from copied cURL.
                  </span>
                </div>
              </>
            )}
            {requestTab === 'body' && (
              <>
                <div className={styles.editorSectionTitle}>
                  <span>REQUEST BODY</span>
                  <small>JSON / text</small>
                </div>
                <textarea
                  className={styles.bodyEditor}
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                  placeholder={
                    draft.method === 'GET'
                      ? 'GET requests usually have no body.'
                      : '{ "key": "value" }'
                  }
                  aria-label="Request body"
                  spellCheck={false}
                />
              </>
            )}
            {requestTab === 'auth' && (
              <div className={styles.authEditor}>
                <div className={styles.editorSectionTitle}>
                  <span>AUTHORIZATION</span>
                  <small>Secrets stay in memory</small>
                </div>
                <label>
                  <span>Request auth mode</span>
                  <select
                    value={draft.auth}
                    onChange={(event) => setAuthMode(event.target.value as AuthMode | 'inherit')}
                  >
                    <option value="inherit">Inherit environment ({settings.authMode})</option>
                    <option value="bearer">Bearer token</option>
                    <option value="platform-key">X-YAAIF-Platform-Key</option>
                    <option value="none">No authentication</option>
                  </select>
                </label>
                <div className={styles.authExplanation}>
                  <LockKeyhole size={19} />
                  <div>
                    <strong>
                      {draft.auth === 'inherit'
                        ? `Using environment: ${settings.authMode}`
                        : `Request override: ${draft.auth}`}
                    </strong>
                    <p>
                      {draft.auth === 'none'
                        ? 'No credential will be attached to this request.'
                        : 'The environment credential is attached only when this request is sent. It is never saved to browser storage or included in copied snippets.'}
                    </p>
                  </div>
                </div>
                <Link to="/docs/reference/platform-api-keys">
                  Read credential and scope guidance <ChevronRight size={14} />
                </Link>
              </div>
            )}
          </div>
          <div className={styles.requestFooter}>
            <span>
              <LockKeyhole size={12} /> No credential persistence
            </span>
            <button type="button" onClick={() => void copyCurl()}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied safe cURL' : 'Copy cURL'}
            </button>
          </div>
        </form>

        <section
          className={`${styles.responsePane} ${mobilePane === 'response' ? styles.mobilePaneActive : ''}`}
          aria-label="Response"
        >
          <div className={styles.responseHeader}>
            <span>RESPONSE</span>
            {response && (
              <div className={styles.responseStats}>
                <strong
                  className={response.status < 400 ? styles.statusSuccess : styles.statusError}
                >
                  <i />
                  {response.status} {response.statusText}
                </strong>
                <span>
                  <Clock3 size={12} />
                  {response.durationMs} ms
                </span>
                <span>{formatBytes(response.sizeBytes)}</span>
              </div>
            )}
          </div>
          {error && (
            <div className={styles.errorCard} role="alert">
              <AlertTriangle size={21} />
              <div>
                <strong>Request not completed</strong>
                <p>{error}</p>
                <Link to="/docs/portal/troubleshooting">
                  Open connection troubleshooting <ChevronRight size={13} />
                </Link>
              </div>
              <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
                <X size={15} />
              </button>
            </div>
          )}
          {loading ? (
            <div className={styles.responseEmpty}>
              <LoaderCircle className={styles.spinner} size={30} />
              <h3>Sending request…</h3>
              <p>
                Connecting directly to your installation.
                <br />
                The 30-second timeout can be stopped at any time.
              </p>
            </div>
          ) : response ? (
            <>
              <div className={styles.responseTabs} role="tablist" aria-label="Response view">
                {(['body', 'headers', 'history'] as ResponseTab[]).map((tab) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={responseTab === tab}
                    className={responseTab === tab ? styles.tabActive : ''}
                    onClick={() => setResponseTab(tab)}
                    key={tab}
                  >
                    {tab === 'body'
                      ? 'Response body'
                      : tab === 'headers'
                        ? `Headers (${response.headers.length})`
                        : `History (${history.length})`}
                  </button>
                ))}
              </div>
              {responseTab === 'body' && (
                <div className={styles.responseBody}>
                  <div className={styles.responseBodyTools}>
                    <span>{response.contentType || 'Plain text'}</span>
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard.writeText(response.body)}
                    >
                      <Copy size={12} /> Copy
                    </button>
                  </div>
                  <pre>
                    <code>{response.body || '(Empty response body)'}</code>
                  </pre>
                </div>
              )}
              {responseTab === 'headers' && (
                <div className={styles.responseHeaders}>
                  {visibleResponseHeaders.map(([key, value]) => (
                    <div key={key}>
                      <span>{key}</span>
                      <code>{value}</code>
                    </div>
                  ))}
                </div>
              )}
              {responseTab === 'history' && (
                <HistoryList
                  history={history}
                  onSelect={(record) => {
                    setResponse(record);
                    setResponseTab('body');
                  }}
                />
              )}
            </>
          ) : !error ? (
            <div className={styles.responseEmpty}>
              <span className={styles.emptyResponseIcon}>
                <Play size={23} />
              </span>
              <h3>Ready when you are</h3>
              <p>
                Configure the request and select <strong>Send</strong>.<br />
                The live response will appear here.
              </p>
              <div className={styles.emptyHint}>
                <ShieldCheck size={15} />
                <span>
                  Direct to your platform.
                  <br />
                  Never through a credential proxy.
                </span>
              </div>
            </div>
          ) : null}
          {history.length > 0 && !response && !loading && (
            <div className={styles.historyDock}>
              <History size={13} />
              <span>
                {history.length} session response{history.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setResponse(history[0]);
                  setResponseTab('history');
                }}
              >
                View history
              </button>
            </div>
          )}
        </section>
      </div>

      {tokenDialogOpen && (
        <TokenDialog baseUrl={settings.baseUrl} onClose={closeTokenDialog} onToken={handleToken} />
      )}

      {confirmMutation && (
        <div
          className={styles.dialogBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmMutation(false);
          }}
        >
          <div
            className={styles.confirmDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mutation-title"
            aria-describedby="mutation-description"
          >
            <button
              type="button"
              className={styles.dialogClose}
              onClick={() => setConfirmMutation(false)}
              aria-label="Close confirmation"
            >
              <X size={17} />
            </button>
            <span className={styles.warningIcon}>
              <AlertTriangle size={23} />
            </span>
            <span className={styles.dialogKicker}>LIVE {draft.method} REQUEST</span>
            <h2 id="mutation-title">Run this operation?</h2>
            <p id="mutation-description">
              {currentDefinition.mutationNote ??
                'This request can create, change, or delete data on your installation.'}
            </p>
            <div className={styles.confirmTarget}>
              <span>{settings.baseUrl}</span>
              <code>
                {draft.method} {draft.path}
              </code>
            </div>
            <p className={styles.confirmAdvice}>
              Confirm the platform URL, tenant, payload, and your permissions. This is not a dry
              run.
            </p>
            <div className={styles.dialogActions}>
              <button type="button" onClick={() => setConfirmMutation(false)}>
                Cancel
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                className={styles.confirmSend}
                onClick={() => void send()}
              >
                <Send size={14} /> Run {draft.method} request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HistoryList({
  history,
  onSelect,
}: {
  history: ResponseRecord[];
  onSelect: (record: ResponseRecord) => void;
}) {
  return (
    <div className={styles.historyList}>
      <div className={styles.historyNotice}>
        <History size={13} /> Session-only history. Responses are not persisted.
      </div>
      {history.map((record) => (
        <button type="button" key={record.id} onClick={() => onSelect(record)}>
          <span className={record.status < 400 ? styles.statusSuccess : styles.statusError}>
            {record.status}
          </span>
          <span>
            <strong>{record.requestName}</strong>
            <small>
              {record.method} · {record.url}
            </small>
          </span>
          <time>
            {new Date(record.receivedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </time>
          <CheckCircle2 size={14} />
        </button>
      ))}
    </div>
  );
}
