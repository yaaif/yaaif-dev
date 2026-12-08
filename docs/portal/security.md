---
sidebar_position: 4
title: Test credentials safely
---

# Test credentials safely

The console is designed for interactive testing with credentials you are authorized to use.

- Use a test tenant and synthetic records rather than production customer data.
- Prefer short-lived tokens and the narrowest role or API-key scopes that can perform the request.
- Treat every POST, PUT, PATCH, and DELETE example as a real operation against your installation.
- Keep credentials out of URLs, request bodies, screenshots, Git history, and shared response exports.
- Refresh the page or select **Clear session** when testing is complete. Credentials and request history are not persisted.
- Copied cURL references `$YAAIF_TOKEN`; set it only in a shell environment you trust and clear it afterward.
- Keycloak sign-in uses a public client with Authorization Code + PKCE S256 and a nonce. There is no client secret, password field, or offline token. Only short-lived transaction data is held for the callback; access tokens remain memory-only.

The static site has no request proxy and no analytics endpoint. Your browser still sends the request body and headers you configure to the platform URL, so verify that URL before sending sensitive information.

Read [Platform API keys](../reference/platform-api-keys.md) for scope boundaries and the [Guardrails guide](../platform/guardrails.md) for platform safety controls.
