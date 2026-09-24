#!/usr/bin/env node
import express from "express";
import crypto from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const SUBDOMAIN = process.env.ZENDESK_SUBDOMAIN;
const EMAIL = process.env.ZENDESK_EMAIL;
const API_TOKEN = process.env.ZENDESK_API_TOKEN;
const MCP_AUTH_TOKEN = process.env.MCP_AUTH_TOKEN;
const PORT = process.env.PORT || 3000;

if (!SUBDOMAIN || !EMAIL || !API_TOKEN) {
  console.error(
    "Missing Zendesk credentials. Set ZENDESK_SUBDOMAIN, ZENDESK_EMAIL and ZENDESK_API_TOKEN as environment variables."
  );
  process.exit(1);
}

if (!MCP_AUTH_TOKEN) {
  console.error("Missing MCP_AUTH_TOKEN. Set a long random secret to protect this endpoint.");
  process.exit(1);
}

const BASE_URL = `https://${SUBDOMAIN}.zendesk.com/api/v2`;
const AUTH_HEADER =
  "Basic " + Buffer.from(`${EMAIL}/token:${API_TOKEN}`).toString("base64");

async function zendeskRequest(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: AUTH_HEADER,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    throw new Error(
      `Zendesk API error ${res.status} ${res.statusText}: ${JSON.stringify(data)}`
    );
  }

  return data;
}

function toResult(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function toError(err) {
  return {
    content: [{ type: "text", text: `Error: ${err.message}` }],
    isError: true,
  };
}

function buildServer() {
  const server = new McpServer({ name: "zendesk-mcp", version: "1.0.0" });

  server.tool(
    "search_tickets",
    "Search Zendesk tickets using Zendesk search syntax (e.g. 'status:open priority:urgent', 'requester:someone@example.com'). Automatically scoped to tickets.",
    {
      query: z.string().describe("Zendesk search query, without 'type:ticket' (added automatically)"),
      per_page: z.number().int().min(1).max(100).optional().default(25),
      sort_by: z.enum(["updated_at", "created_at", "priority", "status", "ticket_type"]).optional(),
      sort_order: z.enum(["asc", "desc"]).optional(),
    },
    async ({ query, per_page, sort_by, sort_order }) => {
      try {
        const fullQuery = query.includes("type:ticket") ? query : `type:ticket ${query}`;
        const params = new URLSearchParams({ query: fullQuery, per_page: String(per_page) });
        if (sort_by) params.set("sort_by", sort_by);
        if (sort_order) params.set("sort_order", sort_order);
        const data = await zendeskRequest(`/search.json?${params.toString()}`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "list_recent_tickets",
    "List tickets recently viewed/updated, most recent first.",
    {
      per_page: z.number().int().min(1).max(100).optional().default(25),
    },
    async ({ per_page }) => {
      try {
        const data = await zendeskRequest(`/tickets.json?per_page=${per_page}&sort_by=updated_at&sort_order=desc`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "get_ticket",
    "Get full details of a single Zendesk ticket by ID.",
    { ticket_id: z.number().int() },
    async ({ ticket_id }) => {
      try {
        const data = await zendeskRequest(`/tickets/${ticket_id}.json`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "get_ticket_comments",
    "Get the full comment/conversation thread of a Zendesk ticket.",
    { ticket_id: z.number().int() },
    async ({ ticket_id }) => {
      try {
        const data = await zendeskRequest(`/tickets/${ticket_id}/comments.json`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "create_ticket",
    "Create a new Zendesk ticket.",
    {
      subject: z.string(),
      comment: z.string().describe("Initial comment/description body of the ticket"),
      requester_email: z.string().email().optional(),
      priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
      type: z.enum(["problem", "incident", "question", "task"]).optional(),
      tags: z.array(z.string()).optional(),
    },
    async ({ subject, comment, requester_email, priority, type, tags }) => {
      try {
        const ticket = {
          subject,
          comment: { body: comment },
          ...(priority && { priority }),
          ...(type && { type }),
          ...(tags && { tags }),
          ...(requester_email && { requester: { email: requester_email } }),
        };
        const data = await zendeskRequest("/tickets.json", {
          method: "POST",
          body: { ticket },
        });
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "update_ticket",
    "Update an existing Zendesk ticket's status, priority, assignee or tags.",
    {
      ticket_id: z.number().int(),
      status: z.enum(["new", "open", "pending", "hold", "solved", "closed"]).optional(),
      priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
      assignee_id: z.number().int().optional(),
      tags: z.array(z.string()).optional(),
    },
    async ({ ticket_id, status, priority, assignee_id, tags }) => {
      try {
        const ticket = {
          ...(status && { status }),
          ...(priority && { priority }),
          ...(assignee_id && { assignee_id }),
          ...(tags && { tags }),
        };
        const data = await zendeskRequest(`/tickets/${ticket_id}.json`, {
          method: "PUT",
          body: { ticket },
        });
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "add_comment",
    "Add a comment to an existing Zendesk ticket. Set public=false for an internal/private note.",
    {
      ticket_id: z.number().int(),
      comment: z.string(),
      public: z.boolean().optional().default(true),
    },
    async ({ ticket_id, comment, public: isPublic }) => {
      try {
        const data = await zendeskRequest(`/tickets/${ticket_id}.json`, {
          method: "PUT",
          body: { ticket: { comment: { body: comment, public: isPublic } } },
        });
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "search_users",
    "Search Zendesk users by name, email or external ID.",
    { query: z.string() },
    async ({ query }) => {
      try {
        const data = await zendeskRequest(`/users/search.json?query=${encodeURIComponent(query)}`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "get_user",
    "Get details of a Zendesk user by ID.",
    { user_id: z.number().int() },
    async ({ user_id }) => {
      try {
        const data = await zendeskRequest(`/users/${user_id}.json`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "list_organizations",
    "List Zendesk organizations.",
    { per_page: z.number().int().min(1).max(100).optional().default(25) },
    async ({ per_page }) => {
      try {
        const data = await zendeskRequest(`/organizations.json?per_page=${per_page}`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "get_organization",
    "Get details of a Zendesk organization by ID.",
    { organization_id: z.number().int() },
    async ({ organization_id }) => {
      try {
        const data = await zendeskRequest(`/organizations/${organization_id}.json`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "list_macros",
    "List Zendesk macros (canned response/actions templates agents can apply to tickets).",
    {
      per_page: z.number().int().min(1).max(100).optional().default(25),
      active: z.boolean().optional(),
    },
    async ({ per_page, active }) => {
      try {
        const params = new URLSearchParams({ per_page: String(per_page) });
        if (active !== undefined) params.set("active", String(active));
        const data = await zendeskRequest(`/macros.json?${params.toString()}`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  server.tool(
    "list_views",
    "List Zendesk views (saved ticket filters/queues).",
    {
      per_page: z.number().int().min(1).max(100).optional().default(25),
      active: z.boolean().optional(),
    },
    async ({ per_page, active }) => {
      try {
        const params = new URLSearchParams({ per_page: String(per_page) });
        if (active !== undefined) params.set("active", String(active));
        const data = await zendeskRequest(`/views.json?${params.toString()}`);
        return toResult(data);
      } catch (err) {
        return toError(err);
      }
    }
  );

  return server;
}

const app = express();
app.use(express.json());

function checkAuth(req, res) {
  const header = req.headers["authorization"] || "";
  const [scheme, headerToken] = header.split(" ");
  const candidate = scheme === "Bearer" ? headerToken : req.query.token;

  const expected = Buffer.from(MCP_AUTH_TOKEN);
  const provided = Buffer.from(String(candidate || ""));
  const valid =
    !!candidate &&
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected);

  if (!valid) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  return true;
}

app.get("/healthz", (req, res) => res.json({ ok: true }));

app.post("/mcp", async (req, res) => {
  if (!checkAuth(req, res)) return;

  try {
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP request error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

app.get("/mcp", (req, res) => {
  res.status(405).json({ error: "Method not allowed. This server only supports stateless POST requests." });
});

app.listen(PORT, () => {
  console.log(`Zendesk MCP remote server listening on port ${PORT}`);
});
