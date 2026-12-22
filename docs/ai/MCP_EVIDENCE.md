# Read-only MCP integration evidence

## Summary

- **Endpoint:** `https://docs.mcp.cloudflare.com/mcp` (Cloudflare official documentation MCP, docs-only).
- **Date/time of checks:** 22 December 2026, 00:20–00:22 UTC (08:20–08:22 Asia/Kuala_Lumpur).
- **Transport:** Streamable HTTP JSON-RPC 2.0 with `Accept: application/json, text/event-stream`.
- **Authentication/secrets:** None required; no Cloudflare account token or API credential was used or shared.
- **Permission scope:** Official server advertises only documentation tools; both tools have `annotations.readOnlyHint: true`. No account, DNS, tunnel, database or deployment mutation tool is exposed by this endpoint.

## 1. Initialize response

Request:

```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"cmms-evidence","version":"1.0"}}}
```

Observed HTTP status `200 OK` (`content-type: text/event-stream`) and server information:

```json
{
  "result": {
    "protocolVersion": "2025-06-18",
    "capabilities": {"tools": {"listChanged": true}, "prompts": {"listChanged": true}},
    "serverInfo": {"name": "docs-ai-search", "version": "0.5.0"}
  },
  "jsonrpc": "2.0",
  "id": 1
}
```

## 2. Tools discovered (`tools/list`)

```json
{
  "tools": [
    {
      "name": "search_cloudflare_documentation",
      "description": "Search the Cloudflare documentation...",
      "inputSchema": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]},
      "annotations": {"title": "Search Cloudflare docs", "readOnlyHint": true}
    },
    {
      "name": "migrate_pages_to_workers_guide",
      "annotations": {"title": "Get Pages migration guide", "readOnlyHint": true}
    }
  ]
}
```

Only the documentation search tool was used. The migration guide was not called because this project uses Laravel on an origin host with Cloudflare Tunnel, not Pages/Workers.

## 3. Read-only tool call used

Tool: `search_cloudflare_documentation`

Query:

```text
Cloudflare Tunnel Docker Compose token route hostname to origin HTTP service
```

Observed response status `200`, `isError` absent/false. Returned documentation sources included:

1. `https://developers.cloudflare.com/tunnel/get-started/` — **Get Started**
2. `https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/` — **Create Remote Tunnel**

Key returned guidance (verbatim excerpts from the tool result):

- "To make an application accessible from the Internet, add a published application route to your tunnel. The tunnel route maps a public hostname to a local service."
- "In the Cloudflare dashboard, go to **Networking** > **Tunnels** and select your tunnel."
- "Under **Routes**, select **Add route** … Select **Published application**."
- "Under **Hostname**, enter a subdomain and select a domain from the drop-down menu."
- "For **Service URL**, enter the local address and port of your application. For example, if your web server runs on the same machine as `cloudflared`: HTTP on port `80`: `http://localhost:80` … HTTPS on port `443`: `https://localhost:443`."
- "If your origin already serves HTTPS or redirects HTTP to HTTPS, refer to Troubleshoot HTTPS origins to choose the **Service URL** and origin settings."

## 4. How the result influenced the repository configuration

- `compose.yaml` adds a `cloudflared` service (profile `tunnel`) that connects to the application service on the private Compose network at `http://app:80`; it is optional locally and requires the owner's named tunnel token in the untracked `.env`.
- `docker/Caddyfile` listens on plain HTTP `:80` with `auto_https off` inside the container, because Cloudflare terminates public HTTPS at the edge and forwards to the origin service. This avoids an origin HTTP→HTTPS redirect loop.
- `APP_URL` in `.env.production.example` is the final `https://` student hostname (placeholder `https://s79000-cmms.example.com` must be replaced by the authorised hostname).
- `TRUSTED_PROXIES=172.28.0.0/16` matches the fixed Compose subnet so Laravel can safely recognise the proxy/HTTPS headers; the app port is bound only to loopback and PostgreSQL is private except loopback admin port.
- Full deployment steps and remaining owner actions are in `docs/deployment/CLOUDFLARE_DEPLOYMENT.md`.

## 5. Reproducible requests (no secrets)

```bash
# Initialize
curl -sS -X POST https://docs.mcp.cloudflare.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"cmms-evidence","version":"1.0"}}}'

# List tools
curl -sS -X POST https://docs.mcp.cloudflare.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'

# Read-only documentation search
curl -sS -X POST https://docs.mcp.cloudflare.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_cloudflare_documentation","arguments":{"query":"Cloudflare Tunnel Docker Compose token route hostname to origin HTTP service"}}}'
```

## 6. Configuration example

```json
{
  "mcp": {
    "cloudflare-docs": {
      "type": "remote",
      "url": "https://docs.mcp.cloudflare.com/mcp",
      "enabled": true
    }
  }
}
```

## 7. Limitation

This evidence proves a successful read-only MCP lookup of official Cloudflare Tunnel guidance and how it was applied to the repository. It does **not** prove a live public Cloudflare hostname is already published: an owner-approved host, authorised student hostname and Cloudflare tunnel token are still required. The live InfinityFree URL remains unchanged.
