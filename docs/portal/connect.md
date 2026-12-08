---
sidebar_position: 1
title: Connect your platform
---

# Connect your platform

The [API console](/console) is a static client. Requests travel from your browser to the YAAIF URL you enter; YAAIF does not host a credential proxy for this site.

## 1. Set the base URL

Use the externally reachable origin of your installation, for example `https://platform.example.com`. Do not include an API path in the base URL. Collections add paths such as `/api/agents` or `/agent-service/mcp`.

Local installations can use `http://localhost` when the console itself is also running locally. An HTTPS website cannot make requests to an insecure HTTP installation; use an HTTPS platform endpoint or copy the generated cURL instead.

## 2. Set the tenant

Enter the tenant ID used by your installation. Authenticated requests add `X-Tenant-ID` automatically unless you disable that header. Your role and permissions are evaluated in that tenant.

## 3. Choose authentication

- **Bearer token** sends `Authorization: Bearer …`. Use a valid user/OIDC access token or an endpoint-specific bearer credential.
- **Platform key header** sends `X-YAAIF-Platform-Key: …` for downstream endpoints that explicitly support it.
- **None** is appropriate only for public endpoints such as platform version discovery.
- **Custom headers** can be edited on each request for other endpoint-specific schemes.

A `ymp-` key is not a universal management API credential. See [Platform API keys](../reference/platform-api-keys.md) for its scope and route restrictions.

### Sign in directly with Keycloak

With **Bearer token** selected, choose **Get token** to start the same public-browser OIDC pattern used by OpenCode and the YAAIF IDE clients. The default public client is `yaaif-dev-console`, the realm is `yaaif`, and the default scopes are `openid profile email yaaif-platform-api`.

1. Confirm the realm, public client ID, and scopes, then select **Continue to Keycloak**.
2. Sign in as yourself in the popup. The console never sees your password or a client secret.
3. Keycloak returns an authorization code to `/console/auth/callback`. The callback exchanges it with a PKCE S256 verifier and a nonce; there is no client-secret exchange.
4. The access token fills the bearer credential field and shows its remaining lifetime. Send requests with your normal tenant membership and RBAC.

The public client has no service account, offline-access grant, or internal S2S privileges. Only the exact development and production callback URLs are registered. An administrator must add any other portal origin and `/console/auth/callback` explicitly rather than using a wildcard.

The short-lived transaction state and PKCE verifier are held temporarily for the callback and then removed. Access tokens are not written to local storage, session storage, cookies, or the URL. If the popup is blocked, allow popups for this site and start again.

## 4. Send and inspect

Choose a collection request, replace variables such as `{{agentId}}`, and select **Send request**. The response pane shows HTTP status, elapsed time, size, headers, and a formatted body. POST, PUT, PATCH, and DELETE requests require confirmation because they can change your installation.

Credentials stay in page memory and disappear on refresh or **Clear session**. Request history is also session-only. Copied cURL uses `$YAAIF_TOKEN` instead of embedding your secret.
