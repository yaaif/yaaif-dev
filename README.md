# YAA\\F Developers

The standalone developer portal for [yaaif.dev](https://yaaif.dev): current YAAIF platform documentation, curated REST/MCP/A2A collections, and a Postman-style browser console for testing your own installation.

## What is included

- Docusaurus 3, React, and TypeScript static site.
- A self-contained snapshot of the YAAIF `v2.0.7` platform guides and selected API references.
- 23 curated requests across getting started, identity, agents/skills, workflows, chat/MCP, and A2A.
- Editable URL, query, headers, JSON/text body, environment variables, and authentication.
- OpenCode-style public OIDC sign-in through **Get token**, using Authorization Code + PKCE S256, state and nonce validation, a same-origin popup callback, and memory-only access tokens.
- Direct browser `fetch` with response body/headers, status, duration, size, session history, cancellation, and a 30-second timeout.
- Mermaid diagrams rendered as responsive SVG in the synced architecture guides.
- Memory-only credentials, redacted request previews, and cURL exports that use `$YAAIF_TOKEN` instead of the entered secret.
- Explicit confirmation for POST, PUT, PATCH, and DELETE operations.
- Light/dark themes and responsive desktop/mobile workspaces.

## Requirements

- Node.js 24+
- npm 11+

## Run locally

```bash
npm ci
npm start
```

Docusaurus serves the development site and opens it in your browser. The API console is at `/console`.

## Production build

```bash
npm run build
npm run serve
```

The static output is written to `build/` and can be hosted on any HTTPS static host. `static/CNAME` contains `yaaif.dev` for hosts that support CNAME-based custom domains.

## Container and Kubernetes deployment

The multi-stage `Dockerfile` builds the Docusaurus site and serves it with a non-root Nginx image on port 8080. It includes SPA fallback routing, immutable asset caching, health checks, and security headers.

```bash
docker build --platform linux/amd64 -t ghcr.io/yaaif/yaaif-dev:local .
docker run --rm -p 8080:8080 ghcr.io/yaaif/yaaif-dev:local
```

The BeezLabs `azure-centralindia-yaaif-prod` deployment uses the `yaaif-dev` namespace, two replicas, Traefik, cert-manager, and `https://yaaif.dev`. Its environment chart is in `beezlabs-org/helm-charts` at `yaaif-dev/envs/azure-centralindia-yaaif-prod`, and Argo CD discovers it from `beezlabs-org/k8s-landscape-appsets/product/yaaif-dev.yaml`. The image tag in `values.yaml` is immutable for each deployment.

## Use the API console

1. Open **API Console**.
2. Enter the origin of your YAAIF installation, such as `https://platform.example.com`.
3. Enter a tenant ID and choose the authentication scheme required by the selected route. With bearer auth, **Get token** starts public OIDC sign-in through the `yaaif-dev-console` client—no client secret is used.
4. Choose a collection request and replace variables such as `{{agentId}}` or `{{publicationId}}`.
5. Send the request and inspect the live response.

Requests go **directly from your browser to the entered platform URL**. There is no backend or credential relay. The installation must permit CORS from the portal origin for browser calls to succeed. An HTTPS portal also cannot call an insecure HTTP platform. In either case, use **Copy cURL** as a safe fallback and see **Documentation → Developer console → Browser and API troubleshooting**.

Credentials and response history are never written to cookies, local storage, session storage, analytics, or URL parameters. Refreshing the page clears them. Docusaurus may persist non-sensitive UI preferences such as color theme.

Use a test tenant, synthetic data, and a short-lived least-privilege credential. `ymp-` platform keys are scoped and are not accepted on every management route; see the synced credential reference in the documentation.

## Refresh platform documentation

The checked-in docs make normal builds independent of private repositories. To refresh them, place this checkout next to `yaaif-platform` with its `docs` submodule initialized, then run:

```bash
npm run sync:docs
```

Or point at another docs checkout:

```bash
PLATFORM_DOCS_ROOT=/path/to/yaaif-platform/docs npm run sync:docs
```

The sync imports the current `v2.0.7` guides, selected developer/auth references, and required images. It also records the upstream commit in `docs/platform-docs-source.json` and applies reproducible MDX/link presentation transforms. Edit upstream platform wording in the YAAIF docs repository, not in the synced snapshot.

## Collections

Collections live in `src/api/collections.ts`; request construction, execution, redaction, and formatting live in `src/api/request.ts`. Add a typed request definition with its verified route, description, sample payload, documentation link, and mutation warning where applicable. The home page and console derive their request counts and deep links from the same catalog.

## Validation

```bash
npm run validate       # formatting, lint, TypeScript, unit tests, production build
npx playwright install chromium
npm run test:e2e       # six end-to-end scenarios against the built site
npm audit
```

The Playwright configuration starts the production site on `127.0.0.1:3217` and a local mock YAAIF/Keycloak server on `127.0.0.1:4100`. Tests cover navigation, tenant/auth headers, public OIDC + PKCE sign-in, JSON responses, 401 and CORS failures, secret non-persistence, safe cURL, MCP, A2A, Mermaid SVG rendering, mutation confirmation, and mobile layout. No real installation or credential is used.

CI runs the same checks on pushes to `main` and pull requests.

## Project structure

```text
docs/                    Synced platform guides and portal companion guides
e2e/                     Playwright scenarios and mock YAAIF server
scripts/                 Repeatable platform-docs sync
src/api/                 Typed collections and request engine
src/components/ApiConsole/
src/pages/               Branded home page and console route
static/                  Branding and hosting metadata
.github/workflows/       CI
```
