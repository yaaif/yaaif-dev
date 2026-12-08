import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Braces,
  Check,
  ChevronRight,
  CircleUserRound,
  Globe2,
  KeyRound,
  LockKeyhole,
  Play,
  Radio,
  ShieldCheck,
  TerminalSquare,
  Workflow,
} from 'lucide-react';
import { collections } from '@site/src/api/collections';
import styles from './index.module.css';

const collectionIcons = [Globe2, CircleUserRound, Bot, Workflow, Radio, TerminalSquare];

function RequestPreview() {
  return (
    <div className={styles.previewWrap} aria-label="API console preview">
      <div className={styles.previewGlow} />
      <div className={styles.requestWindow}>
        <div className={styles.windowBar}>
          <div className={styles.windowDots}>
            <i />
            <i />
            <i />
          </div>
          <span>API CONSOLE</span>
          <span className={styles.localBadge}>
            <LockKeyhole size={11} /> Local session
          </span>
        </div>
        <div className={styles.environmentRow}>
          <span className={styles.environmentDot} />
          <span>platform.yaaif.com</span>
          <ChevronRight size={13} />
          <span className={styles.environmentMuted}>Getting started</span>
        </div>
        <div className={styles.requestLine}>
          <span className={styles.getMethod}>GET</span>
          <code>/api/platform-version</code>
          <span className={styles.sendIcon}>
            <Play size={14} fill="currentColor" />
          </span>
        </div>
        <div className={styles.requestMeta}>
          <span>Params</span>
          <span>Headers</span>
          <span className={styles.activeMeta}>Authorization</span>
          <span>Body</span>
        </div>
        <div className={styles.authPreview}>
          <div>
            <span>Auth type</span>
            <strong>Bearer token</strong>
          </div>
          <div>
            <span>Tenant</span>
            <strong>development</strong>
          </div>
          <div>
            <span>Token</span>
            <strong>••••••••••••••••</strong>
          </div>
        </div>
      </div>
      <div className={styles.responseWindow}>
        <div className={styles.responseTop}>
          <span>RESPONSE</span>
          <span className={styles.statusOk}>
            <i /> 200 OK
          </span>
          <span>84 ms</span>
        </div>
        <pre>
          <code>
            <span className={styles.codePunct}>{'{'}</span>
            {'\n'} <span className={styles.codeKey}>"platform_version"</span>:{' '}
            <span className={styles.codeValue}>"2.0.7"</span>,{'\n'}{' '}
            <span className={styles.codeKey}>"status"</span>:{' '}
            <span className={styles.codeValue}>"ready"</span>
            {'\n'}
            <span className={styles.codePunct}>{'}'}</span>
          </code>
        </pre>
        <div className={styles.responseBottom}>
          <Check size={13} /> Direct from your installation
        </div>
      </div>
    </div>
  );
}

export default function Home(): ReactNode {
  const requestCount = collections.reduce(
    (count, collection) => count + collection.requests.length,
    0,
  );
  return (
    <Layout
      title="YAA\F Developers — Build, connect, and test"
      description="YAA\F platform documentation, curated API collections, and a secure browser-based request console for REST, MCP, and A2A."
    >
      <main className={styles.home}>
        <section className={styles.hero}>
          <div className={styles.heroGrid} />
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <div className={styles.eyebrow}>
                <span /> THE YAA\F DEVELOPER PLATFORM
              </div>
              <h1>
                Build beyond
                <br />
                <em>the prompt.</em>
              </h1>
              <p>
                Connect agents to real systems. Orchestrate durable work. Keep people in control.
                Everything you need to build with YAAIF starts here.
              </p>
              <div className={styles.heroActions}>
                <Link className={styles.primaryAction} to="/console">
                  Open API console <ArrowUpRight size={18} />
                </Link>
                <Link className={styles.secondaryAction} to="/docs/intro">
                  Explore the docs <ArrowRight size={17} />
                </Link>
              </div>
              <div className={styles.heroProof}>
                <span>
                  <Braces size={14} /> REST
                </span>
                <span>
                  <Radio size={14} /> MCP
                </span>
                <span>
                  <Bot size={14} /> A2A
                </span>
                <span className={styles.proofDivider} />
                <span>No backend. No stored secrets.</span>
              </div>
            </div>
            <RequestPreview />
          </div>
          <div className={styles.heroSteps}>
            <div>
              <span>01</span>
              <p>
                <strong>Connect</strong>Your platform URL & tenant
              </p>
            </div>
            <div>
              <span>02</span>
              <p>
                <strong>Choose</strong>A curated API request
              </p>
            </div>
            <div>
              <span>03</span>
              <p>
                <strong>Ship</strong>Inspect, iterate, integrate
              </p>
            </div>
            <div className={styles.stepStatus}>
              <i /> DOCS SYNCED WITH PLATFORM 2.0.7
            </div>
          </div>
        </section>

        <section className={styles.collectionsSection}>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionKicker}>CURATED COLLECTIONS</span>
              <h2>
                Start with a request.
                <br />
                Not a blank tab.
              </h2>
            </div>
            <div className={styles.sectionIntro}>
              <p>
                {requestCount} practical requests, shaped around real YAAIF workflows. Edit every
                header, parameter, and payload—then send directly to your installation.
              </p>
              <Link to="/console">
                Browse all collections <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <div className={styles.collectionGrid}>
            {collections.map((collection, index) => {
              const Icon = collectionIcons[index];
              return (
                <Link
                  to={`/console?request=${collection.requests[0].id}`}
                  className={styles.collectionCard}
                  key={collection.id}
                >
                  <div className={styles.collectionTop}>
                    <span className={styles.collectionIcon}>
                      <Icon size={20} />
                    </span>
                    <span className={styles.requestCount}>
                      {collection.requests.length} requests
                    </span>
                  </div>
                  <h3>{collection.name}</h3>
                  <p>{collection.description}</p>
                  <div className={styles.collectionMethods}>
                    {collection.requests.slice(0, 3).map((request) => (
                      <span
                        key={request.id}
                        className={request.method === 'GET' ? styles.methodGet : styles.methodPost}
                      >
                        {request.method}
                      </span>
                    ))}
                    <ArrowUpRight className={styles.cardArrow} size={18} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className={styles.protocolSection}>
          <div className={styles.protocolCopy}>
            <span className={styles.sectionKicker}>ONE PLATFORM. YOUR ECOSYSTEM.</span>
            <h2>
              From tool call
              <br />
              to <em>real work.</em>
            </h2>
            <p>
              Use the protocol that fits the job. Query platform catalogs with REST, connect tool
              hosts through MCP, or delegate durable tasks to partner agents with A2A.
            </p>
            <ul>
              <li>
                <Check size={16} /> Tenant-aware, permission-checked requests
              </li>
              <li>
                <Check size={16} /> Human approvals built into execution
              </li>
              <li>
                <Check size={16} /> Enterprise tools through MCP
              </li>
            </ul>
            <Link to="/docs/portal/protocols">
              Understand the protocols <ArrowRight size={16} />
            </Link>
          </div>
          <div className={styles.protocolCode}>
            <div className={styles.codeHeader}>
              <span>
                <i />
                <i />
                <i />
              </span>
              <span>first-task.json</span>
              <TerminalSquare size={15} />
            </div>
            <pre>
              <code>
                {`{
  `}
                <span className={styles.codeKey}>"jsonrpc"</span>
                {`: `}
                <span className={styles.codeValue}>"2.0"</span>
                {`,
  `}
                <span className={styles.codeKey}>"method"</span>
                {`: `}
                <span className={styles.codeValue}>"SendMessage"</span>
                {`,
  `}
                <span className={styles.codeKey}>"params"</span>
                {`: {
    `}
                <span className={styles.codeKey}>"message"</span>
                {`: {
      `}
                <span className={styles.codeKey}>"role"</span>
                {`: `}
                <span className={styles.codeValue}>"ROLE_USER"</span>
                {`,
      `}
                <span className={styles.codeKey}>"parts"</span>
                {`: [{
        `}
                <span className={styles.codeKey}>"text"</span>
                {`: `}
                <span className={styles.codeValue}>"Build the weekly report."</span>
                {`
      }]
    }
  }
}`}
              </code>
            </pre>
            <div className={styles.codeResult}>
              <span>
                <i /> TASK ACCEPTED
              </span>
              <code>task_01JX8…</code>
            </div>
          </div>
        </section>

        <section className={styles.securitySection}>
          <div className={styles.securityIcon}>
            <ShieldCheck size={29} />
          </div>
          <div>
            <span className={styles.sectionKicker}>YOUR CREDENTIALS STAY YOURS</span>
            <h2>A console without a middleman.</h2>
            <p>
              Requests go straight from your browser to your YAAIF installation. Credentials live
              only in page memory, and copied cURL uses environment placeholders.
            </p>
          </div>
          <div className={styles.securityPoints}>
            <span>
              <LockKeyhole size={16} /> Memory-only secrets
            </span>
            <span>
              <KeyRound size={16} /> Least-privilege friendly
            </span>
            <span>
              <Globe2 size={16} /> Direct browser requests
            </span>
          </div>
        </section>

        <section className={styles.finalCta}>
          <div className={styles.finalOrbit}>
            <Bot size={32} />
          </div>
          <span className={styles.sectionKicker}>READY WHEN YOU ARE</span>
          <h2>Make your first call.</h2>
          <p>Point the console at a test tenant. Pick a request. See what your platform can do.</p>
          <Link className={styles.primaryAction} to="/console">
            Launch API console <ArrowUpRight size={18} />
          </Link>
        </section>
      </main>
    </Layout>
  );
}
