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

## 4. Send and inspect

Choose a collection request, replace variables such as `{{agentId}}`, and select **Send request**. The response pane shows HTTP status, elapsed time, size, headers, and a formatted body. POST, PUT, PATCH, and DELETE requests require confirmation because they can change your installation.

Credentials stay in page memory and disappear on refresh or **Clear session**. Request history is also session-only. Copied cURL uses `$YAAIF_TOKEN` instead of embedding your secret.
