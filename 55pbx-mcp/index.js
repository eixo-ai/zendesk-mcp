#!/usr/bin/env node
// Servidor MCP 55PBX via stdio (uso local no Claude Code / Claude Desktop).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./src/tools.js";

const server = new McpServer({ name: "55pbx-mcp", version: "1.0.0" });
// O webhook realtime só existe no modo HTTP (server.js), então a ferramenta não é exposta aqui.
registerTools(server, { realtime: false });

await server.connect(new StdioServerTransport());
