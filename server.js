// Remote MCP server (Streamable HTTP, stateless) protected by a bearer token.
import http from "node:http";
import crypto from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const PORT = Number(process.env.PORT || 3000);
const TOKEN = process.env.MCP_AUTH_TOKEN;
const MAX_BODY = 4_000_000;

/** Register your tools here. */
export function buildServer() {
  const server = new McpServer({ name: "my-mcp-server", version: "1.0.0" });
  server.registerTool(
    "add",
    { description: "Add two numbers", inputSchema: { a: z.number(), b: z.number() } },
    async ({ a, b }) => ({ content: [{ type: "text", text: String(a + b) }] }),
  );
  server.registerTool(
    "server_time",
    { description: "Current server time in ISO 8601" },
    async () => ({ content: [{ type: "text", text: new Date().toISOString() }] }),
  );
  return server;
}

export function authorized(header, token) {
  if (!token) return false;
  const a = Buffer.from(String(header ?? ""));
  const b = Buffer.from(`Bearer ${token}`);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Path of a request, or null when the target cannot be parsed (e.g. "GET //"). */
function pathOf(req) {
  try { return new URL(req.url, "http://localhost").pathname; } catch { return null; }
}

process.on("unhandledRejection", (err) => console.error("unhandled rejection", err));

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "null")); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}

function jsonRpcError(res, status, message) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }));
}

export const httpServer = http.createServer(async (req, res) => {
  const pathname = pathOf(req);
  if (pathname === "/health") return res.end("ok");
  if (pathname !== "/mcp") return jsonRpcError(res, pathname === null ? 400 : 404, pathname === null ? "Bad request" : "Not found");
  if (!authorized(req.headers.authorization, TOKEN)) return jsonRpcError(res, 401, "Unauthorized");
  if (req.method !== "POST") return jsonRpcError(res, 405, "Method not allowed (stateless server)");

  let body;
  try { body = await readJson(req); } catch { return jsonRpcError(res, 400, "Invalid JSON"); }
  // Stateless: a fresh server and transport per request, so any replica can answer.
  const server = buildServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { transport.close(); server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (err) {
    console.error("mcp request failed", err);
    if (!res.headersSent) jsonRpcError(res, 500, "Internal error");
  }
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (!TOKEN) console.warn("MCP_AUTH_TOKEN is not set: every /mcp request will be refused.");
  httpServer.listen(PORT, () => console.log(`MCP server listening on ${PORT}/mcp`));
}
