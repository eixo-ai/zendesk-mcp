#!/usr/bin/env node
// Servidor MCP 55PBX remoto (Streamable HTTP) + receptor do webhook Realtime/EndPoint da 55PBX.
import express from "express";
import crypto from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerTools } from "./src/tools.js";
import { recordEvent } from "./src/realtime-store.js";

const MCP_AUTH_TOKEN = process.env.MCP_AUTH_TOKEN;
const WEBHOOK_TOKEN = process.env.PBX55_WEBHOOK_TOKEN;
const PORT = process.env.PORT || 3000;

if (!MCP_AUTH_TOKEN) {
  console.error("MCP_AUTH_TOKEN ausente. Defina um segredo longo e aleatório para proteger o endpoint /mcp.");
  process.exit(1);
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

function checkMcpAuth(req, res) {
  const [scheme, headerToken] = (req.headers["authorization"] || "").split(" ");
  const candidate = scheme === "Bearer" ? headerToken : req.query.token;
  if (!safeEqual(candidate, MCP_AUTH_TOKEN)) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  return true;
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/healthz", (req, res) => res.json({ ok: true }));

// ---- Webhook Realtime/EndPoint (55PBX -> nós). Configure no painel admin: Configurações > Integrações.
// A 55PBX envia o token configurado no header "token".
const webhookHandler = (req, res) => {
  if (!WEBHOOK_TOKEN) {
    return res.status(503).json({ error: "Webhook desativado: defina PBX55_WEBHOOK_TOKEN." });
  }
  if (!safeEqual(req.headers["token"], WEBHOOK_TOKEN)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const stored = recordEvent(req.body);
  res.json({ ok: true, stored });
};
app.post("/webhook/55pbx", webhookHandler);
app.put("/webhook/55pbx", webhookHandler);

// ---- MCP (stateless)
app.post("/mcp", async (req, res) => {
  if (!checkMcpAuth(req, res)) return;
  try {
    const server = new McpServer({ name: "55pbx-mcp", version: "1.0.0" });
    registerTools(server, { realtime: Boolean(WEBHOOK_TOKEN) });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("Erro na requisição MCP:", err);
    if (!res.headersSent) res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/mcp", (req, res) => {
  res.status(405).json({ error: "Method not allowed. Este servidor só aceita POST stateless." });
});

app.listen(PORT, () => {
  console.log(`55PBX MCP remoto ouvindo na porta ${PORT}`);
});
