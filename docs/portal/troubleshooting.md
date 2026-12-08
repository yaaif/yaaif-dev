---
sidebar_position: 3
title: Browser and API troubleshooting
---

# Browser and API troubleshooting

## The browser reports a network or CORS failure

Your YAAIF installation must allow cross-origin requests from the origin serving this console, including the requested headers and methods. Ask the installation operator to allow that origin only for the routes you need. Do not disable browser security or use a public credential relay.

A CORS failure often looks like an unreachable server in browser JavaScript. Confirm the URL and TLS certificate, then inspect the browser network console. The generated cURL is a useful fallback because cURL does not enforce browser CORS policy.

## HTTPS page, HTTP platform

Browsers block active mixed content. Use an HTTPS platform URL, run the developer portal locally for local development, or copy the cURL command. Do not solve this by disabling TLS verification in a shared installation.

## Keycloak sign-in is blocked or rejected

The **Get token** flow opens `/auth/realms/yaaif/protocol/openid-connect/auth` in a popup, then exchanges the returned code at the token endpoint with a PKCE verifier. Allow popups for this site and confirm that `yaaif-dev-console` has the exact `/console/auth/callback` URL for this portal origin. The token endpoint must also permit CORS from this origin.

A state or nonce mismatch means the callback did not belong to the current sign-in attempt. Start again from the console. An unknown or expired transaction means the popup took too long or was opened previously; it cannot be replayed. An RBAC or tenant error after successful sign-in is a separate authorization issue.

## 401 Unauthorized

Check that the token is unexpired and intended for the selected interface. User/OIDC tokens, `ymp-` platform keys, inbound MCP OAuth tokens, AI gateway keys, and service-to-service credentials are not interchangeable. Confirm the expected auth header in the request description.

## 403 Forbidden

Authentication succeeded, but the identity lacks a required permission, tenant membership, plugin entitlement, agent grant, or API-key scope. Check the active tenant and use a least-privilege test identity with only the access required for the request.

## 404 Not Found

Confirm the base URL is an origin rather than a full API path. Platform routes and enabled features can differ by release. The bundled collections target the current documentation and should be adjusted for older installations.

## MCP or streaming responses

The console buffers ordinary HTTP responses for inspection. It does not replace a stateful MCP host or render a chat SSE stream as the product UI does. Use the response headers from MCP initialization to understand session requirements, and use a dedicated client for long-lived streams.

For product-level diagnosis, continue with the [platform troubleshooting guide](../platform/troubleshooting.md).
