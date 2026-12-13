import assert from "node:assert";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
process.env.MCP_AUTH_TOKEN = "tok";
const { httpServer } = await import("./server.js");
await new Promise((r) => httpServer.listen(0, r));
const url = new URL(`http://localhost:${httpServer.address().port}/mcp`);

const client = new Client({ name: "test", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers: { Authorization: "Bearer tok" } } }));
const { tools } = await client.listTools();
assert.deepEqual(tools.map((t) => t.name).sort(), ["add", "server_time"]);
const r = await client.callTool({ name: "add", arguments: { a: 2, b: 3 } });
assert.equal(r.content[0].text, "5");
await client.close();

const denied = await fetch(url, { method: "POST", body: "{}", headers: { Authorization: "Bearer nope" } });
assert.equal(denied.status, 401);
httpServer.close();
console.log("mcp-server: all tests passed");
