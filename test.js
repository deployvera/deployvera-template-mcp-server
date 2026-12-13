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
// Regression: a request target like "//" must not crash the process.
const net = await import("node:net");
const rawStatus = await new Promise((resolve) => {
  const s = net.connect(httpServer.address().port, "localhost", () => s.write("GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n"));
  let d = ""; s.on("data", (c) => (d += c)); s.on("end", () => resolve(d.split(" ")[1]));
});
assert.equal(rawStatus, "400");
httpServer.close();
console.log("mcp-server: all tests passed");
