# Remote MCP server template

[![Deploy on DeployVera](https://deployvera.com/badge/deploy.svg)](https://deployvera.com/register?next=%2Fclientarea%2Fdeployments%2Fnew%3Ftemplate%3Dmcp-server&utm_source=github&utm_medium=deploy-button&utm_campaign=open-source&utm_content=deployvera-template-mcp-server)

A remote MCP server (Streamable HTTP) built with the official TypeScript SDK, running in its own always-on container.

- Endpoint: `POST /mcp`, stateless, so it needs no session storage.
- Every request must carry `Authorization: Bearer <MCP_AUTH_TOKEN>`; without the variable set, the server refuses all requests.
- Two sample tools, `add` and `server_time`. Register yours in `buildServer()` in `server.js`.

## Environment variables

| Name | Value |
|---|---|
| `MCP_AUTH_TOKEN` | A long random string, for example `openssl rand -hex 32` |

## Connect a client

Claude Code:

```bash
claude mcp add --transport http my-server https://<your-domain>/mcp --header "Authorization: Bearer <MCP_AUTH_TOKEN>"
```

Cursor (`.cursor/mcp.json`):

```json
{ "mcpServers": { "my-server": { "url": "https://<your-domain>/mcp", "headers": { "Authorization": "Bearer <MCP_AUTH_TOKEN>" } } } }
```

Custom connectors on claude.ai use OAuth, which this template does not include; use it with clients that send a header (Claude Code, Cursor, VS Code and other MCP clients).

Health check: `GET /health`. Run the tests with `npm test`.

## Türkçe

Resmi SDK ile yazılmış, uyumadan çalışan uzaktan MCP sunucusu. Düğmeyle kur, `MCP_AUTH_TOKEN` ekle, istemcide adresi `https://alan-adin/mcp` ve başlığı `Authorization: Bearer <token>` olarak gir.
