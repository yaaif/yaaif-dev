import { useEffect, useRef, useState } from 'react';
import BrowserOnly from '@docusaurus/BrowserOnly';
import Layout from '@theme/Layout';
import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { completeBrowserLogin } from '@site/src/api/keycloak';

function Callback() {
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const run = async () => {
      try {
        const result = await completeBrowserLogin(window.location.search);
        if (!window.opener) {
          throw new Error(
            'The console window is no longer available. Return to the console and start sign-in again.',
          );
        }
        window.opener.postMessage(
          { type: 'yaaif-oidc-complete', state: result.state, token: result.token },
          window.location.origin,
        );
        setComplete(true);
        window.setTimeout(() => window.close(), 150);
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : 'Sign-in failed.';
        if (window.opener) {
          const state = new URLSearchParams(window.location.search).get('state');
          window.opener.postMessage(
            { type: 'yaaif-oidc-complete', state, error: message },
            window.location.origin,
          );
        }
        setError(message);
      }
    };
    void run();
  }, []);

  return (
    <main className="auth-callback">
      {error ? (
        <>
          <XCircle size={32} />
          <h1>Sign-in could not be completed</h1>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => window.close()}>
            Return to console
          </button>
        </>
      ) : complete ? (
        <>
          <CheckCircle2 size={32} />
          <h1>Sign-in complete</h1>
          <p>You can return to the API console.</p>
        </>
      ) : (
        <>
          <LoaderCircle className="auth-callback-spinner" size={32} />
          <h1>Completing secure sign-in…</h1>
          <p>Exchanging the authorization code with PKCE. No client secret is used.</p>
        </>
      )}
    </main>
  );
}

export default function CallbackPage() {
  return (
    <Layout title="Completing sign-in" wrapperClassName="console-page">
      <BrowserOnly
        fallback={
          <main className="auth-callback">
            <LoaderCircle size={32} />
            <h1>Loading sign-in…</h1>
          </main>
        }
      >
        {() => <Callback />}
      </BrowserOnly>
    </Layout>
  );
}
