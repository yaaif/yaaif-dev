import { useEffect, useRef, useState } from 'react';
import { ExternalLink, KeyRound, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import {
  cancelBrowserLogin,
  DEFAULT_OIDC_CLIENT_ID,
  DEFAULT_OIDC_SCOPE,
  keycloakTokenUrl,
  startBrowserLogin,
  waitForBrowserToken,
  type BrowserLoginAttempt,
  type BrowserToken,
} from '@site/src/api/keycloak';
import styles from './styles.module.css';

interface TokenDialogProps {
  baseUrl: string;
  onClose: () => void;
  onToken: (token: BrowserToken) => void;
}

export default function TokenDialog({ baseUrl, onClose, onToken }: TokenDialogProps) {
  const [realm, setRealm] = useState('yaaif');
  const [clientId, setClientId] = useState(DEFAULT_OIDC_CLIENT_ID);
  const [scope, setScope] = useState(DEFAULT_OIDC_SCOPE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const attemptRef = useRef<BrowserLoginAttempt | null>(null);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('keydown', close);
      if (attemptRef.current) cancelBrowserLogin(attemptRef.current);
    };
  }, [onClose]);

  let tokenUrl: string;
  try {
    tokenUrl = keycloakTokenUrl(baseUrl, realm);
  } catch {
    tokenUrl = 'Enter a valid platform URL and realm.';
  }

  const signIn = async () => {
    setLoading(true);
    setError('');
    try {
      const attempt = await startBrowserLogin({ baseUrl, realm, clientId, scope });
      attemptRef.current = attempt;
      const token = await waitForBrowserToken(attempt);
      attemptRef.current = null;
      onToken(token);
    } catch (caught) {
      attemptRef.current = null;
      setError(caught instanceof Error ? caught.message : 'The sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={styles.dialogBackdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <form
        className={`${styles.confirmDialog} ${styles.tokenDialog}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="token-dialog-title"
        aria-describedby="token-dialog-description"
        onSubmit={(event) => {
          event.preventDefault();
          void signIn();
        }}
      >
        <button
          type="button"
          className={styles.dialogClose}
          onClick={onClose}
          disabled={loading}
          aria-label="Close sign-in dialog"
        >
          <X size={17} />
        </button>
        <span className={styles.tokenDialogIcon}>
          <KeyRound size={23} />
        </span>
        <span className={styles.dialogKicker}>BROWSER SIGN-IN · OIDC + PKCE</span>
        <h2 id="token-dialog-title">Sign in with YAAIF</h2>
        <p id="token-dialog-description">
          Continue to your installation's Keycloak and sign in as yourself. No client secret,
          password, or offline token is requested by this console.
        </p>
        <div className={styles.tokenEndpoint}>
          <span>AUTH SERVER</span>
          <code>{tokenUrl.replace('/protocol/openid-connect/token', '')}</code>
        </div>
        <div className={styles.tokenFormGrid}>
          <label>
            <span>Realm</span>
            <input
              value={realm}
              onChange={(event) => setRealm(event.target.value)}
              required
              spellCheck={false}
            />
          </label>
          <label>
            <span>Public client ID</span>
            <input
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              required
              spellCheck={false}
            />
          </label>
        </div>
        <label className={styles.tokenScopeField}>
          <span>Scope</span>
          <input
            value={scope}
            onChange={(event) => setScope(event.target.value)}
            spellCheck={false}
          />
        </label>
        <div className={styles.pkcePoints}>
          <span>
            <ShieldCheck size={14} /> Authorization Code + PKCE S256
          </span>
          <span>
            <ShieldCheck size={14} /> Memory-only access token
          </span>
          <span>
            <ShieldCheck size={14} /> Your normal tenant RBAC applies
          </span>
        </div>
        {error && (
          <div className={styles.tokenError} role="alert">
            {error}
          </div>
        )}
        <p className={styles.tokenRbacNote}>
          A Keycloak sign-in window opens. Return here after authenticating; the authorization code
          is exchanged without a client secret.
        </p>
        <div className={styles.dialogActions}>
          <button type="button" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className={styles.getTokenSubmit} disabled={loading}>
            {loading ? (
              <LoaderCircle className={styles.spinner} size={14} />
            ) : (
              <ExternalLink size={14} />
            )}
            {loading ? 'Complete sign-in in the popup…' : 'Continue to Keycloak'}
          </button>
        </div>
      </form>
    </div>
  );
}
