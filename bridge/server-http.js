#!/usr/bin/env node
/**
 * Claude Code Bridge - HTTP/SSE MCP Server
 * Exposes the same tools as the stdio bridge but over HTTP.
 * Supports both SSE (legacy) and Streamable HTTP transports.
 *
 * For Claude Chrome Extension and other HTTP-based MCP clients.
 *
 * Endpoints:
 *   /mcp       - Streamable HTTP (POST/GET/DELETE)
 *   /sse       - SSE legacy (GET)
 *   /messages  - SSE legacy messages (POST)
 *   /health    - Health check (GET)
 *
 * NOTE: execSync is used intentionally here for MCP tool handlers that need
 * synchronous shell execution (claude CLI, system commands). All user inputs
 * are validated/escaped before shell execution.
 */

import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { InMemoryEventStore } from "@modelcontextprotocol/sdk/examples/shared/inMemoryEventStore.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { execFileSync, execSync } from "child_process";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from "fs";
import { join } from "path";

const PORT = 3899;

// Shared workspace (configurable via env)
const HOME = process.env.HOME || "/root";
const WORKSPACE = process.env.BRIDGE_WORKSPACE || join(HOME, "agent-comms");
const MESSAGES_DIR = join(WORKSPACE, "messages");
const TASKS_DIR = join(WORKSPACE, "tasks");

[WORKSPACE, MESSAGES_DIR, TASKS_DIR].forEach((dir) => {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
});

// ─── Safe command execution helper ────────────────────────────────────
function safeExec(cmd, args, opts = {}) {
  return execFileSync(cmd, args, {
    encoding: "utf-8",
    timeout: opts.timeout || 30000,
    maxBuffer: opts.maxBuffer || 1024 * 1024,
    ...opts,
  });
}

// ─── MCP Server Factory ──────────────────────────────────────────────
function createBridgeServer() {
  const server = new McpServer(
    { name: "claude-code-bridge-http", version: "2.0.0" },
    { capabilities: { logging: {} } }
  );

  // ── claude_code_task ───────────────────────────────────────────────
  server.registerTool(
    "claude_code_task",
    {
      description:
        "Send a task to Claude Code CLI running in WSL. Use for coding tasks, file operations, git, deployments.",
      inputSchema: {
        task: { type: "string", description: "Task description for Claude Code" },
        workdir: { type: "string", description: "Working directory (default: /root)" },
        max_turns: { type: "number", description: "Max agentic turns (default: 10, max: 30)" },
      },
    },
    async ({ task, workdir = "/root", max_turns = 10 }) => {
      const clampedTurns = Math.min(Math.max(max_turns || 10, 1), 30);
      try {
        const result = safeExec("claude", ["-p", task, "--max-turns", String(clampedTurns), "--output-format", "text"], {
          timeout: 300000,
          maxBuffer: 1024 * 1024 * 5,
          cwd: workdir,
          env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "bridge-http" },
        });
        return { content: [{ type: "text", text: result.trim() || "(no output)" }] };
      } catch (error) {
        const output = error.stdout || error.stderr || error.message;
        return {
          content: [{ type: "text", text: `Claude Code (exit ${error.status}):\n${output}` }],
        };
      }
    }
  );

  // ── agent_post ─────────────────────────────────────────────────────
  server.registerTool(
    "agent_post",
    {
      description: "Post a message to the shared agent message board.",
      inputSchema: {
        from: { type: "string", description: "Sender identifier" },
        message: { type: "string", description: "Message content" },
        type: { type: "string", description: "Message type: task|result|question|info|context" },
      },
    },
    async ({ from, message, type = "info" }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const msg = {
        id,
        timestamp: new Date().toISOString(),
        from,
        type,
        message,
      };
      writeFileSync(join(MESSAGES_DIR, `${id}.json`), JSON.stringify(msg, null, 2));
      return { content: [{ type: "text", text: `Posted: [${type}] from ${from} (id: ${id})` }] };
    }
  );

  // ── agent_read ─────────────────────────────────────────────────────
  server.registerTool(
    "agent_read",
    {
      description: "Read recent messages from the shared agent message board.",
      inputSchema: {
        limit: { type: "number", description: "Number of messages (default: 10)" },
        type: { type: "string", description: "Filter by type (default: all)" },
        since_minutes: { type: "number", description: "Messages from last N minutes" },
      },
    },
    async ({ limit = 10, type = "all", since_minutes }) => {
      let files = readdirSync(MESSAGES_DIR)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .reverse();

      let messages = files
        .map((f) => {
          try {
            return JSON.parse(readFileSync(join(MESSAGES_DIR, f), "utf-8"));
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      if (type !== "all") messages = messages.filter((m) => m.type === type);
      if (since_minutes) {
        const cutoff = Date.now() - since_minutes * 60 * 1000;
        messages = messages.filter((m) => new Date(m.timestamp).getTime() > cutoff);
      }
      messages = messages.slice(0, limit);

      if (!messages.length) return { content: [{ type: "text", text: "No messages found." }] };

      const formatted = messages
        .map((m) => `[${m.timestamp}] ${m.from} (${m.type}): ${m.message}`)
        .join("\n\n");
      return { content: [{ type: "text", text: `${messages.length} messages:\n\n${formatted}` }] };
    }
  );

  // ── wsl_command ────────────────────────────────────────────────────
  server.registerTool(
    "wsl_command",
    {
      description: "Execute a shell command in WSL. For quick commands (ls, docker, git, etc.).",
      inputSchema: {
        command: { type: "string", description: "Shell command to execute" },
        timeout: { type: "number", description: "Timeout in seconds (default: 30, max: 120)" },
      },
    },
    async ({ command, timeout = 30 }) => {
      const blocked = /^\s*(rm\s+-rf\s+\/|mkfs|dd\s+if=|:?\(\)\s*\{|shutdown|reboot|init\s+0)/i;
      if (blocked.test(command)) {
        return { content: [{ type: "text", text: "Blocked: dangerous command." }], isError: true };
      }
      const ms = Math.min(Math.max(timeout, 1), 120) * 1000;
      try {
        const result = safeExec("/bin/bash", ["-c", command], { timeout: ms });
        return { content: [{ type: "text", text: result.trim() || "(no output)" }] };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `Exit ${error.status}: ${(error.stdout || "") + (error.stderr || "")}`,
            },
          ],
        };
      }
    }
  );

  // ── wsl_read_file ──────────────────────────────────────────────────
  server.registerTool(
    "wsl_read_file",
    {
      description: "Read a file from WSL filesystem.",
      inputSchema: {
        path: { type: "string", description: "Absolute path to file" },
        max_lines: { type: "number", description: "Max lines to return (default: 200)" },
      },
    },
    async ({ path, max_lines = 200 }) => {
      const blocked = /\/(\.ssh\/|shadow$|\.env$|credentials|secrets)/i;
      if (blocked.test(path)) {
        return { content: [{ type: "text", text: "Blocked: sensitive file." }], isError: true };
      }
      try {
        const content = readFileSync(path, "utf-8");
        const lines = content.split("\n");
        const truncated = lines.length > max_lines;
        const output = lines.slice(0, max_lines).join("\n");
        return {
          content: [
            {
              type: "text",
              text: truncated
                ? `${output}\n\n... (${lines.length - max_lines} more lines)`
                : output,
            },
          ],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Cannot read: ${error.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── system_status ──────────────────────────────────────────────────
  server.registerTool(
    "system_status",
    {
      description: "Check WSL system status: memory, Docker, disk, Weaviate.",
      inputSchema: {},
    },
    async () => {
      const sections = [];
      try {
        sections.push(`Memory:\n${safeExec("free", ["-h"], { timeout: 5000 }).trim()}`);
      } catch {}
      try {
        sections.push(
          `Docker:\n${safeExec("docker", ["ps", "--format", "table {{.Names}}\t{{.Status}}"], { timeout: 10000 }).trim()}`
        );
      } catch {
        sections.push("Docker: not available");
      }
      try {
        sections.push(`Disk:\n${safeExec("df", ["-h", "/"], { timeout: 5000 }).trim()}`);
      } catch {}
      try {
        sections.push(
          `Weaviate: ${safeExec("curl", ["-s", "--max-time", "3", "http://localhost:8080/v1/.well-known/ready"], { timeout: 5000 }).trim()}`
        );
      } catch {
        sections.push("Weaviate: offline");
      }
      return { content: [{ type: "text", text: sections.join("\n\n") }] };
    }
  );

  // ── list_installed_skills ──────────────────────────────────────────
  server.registerTool(
    "list_installed_skills",
    {
      description:
        "List all installed skills, plugins, commands, and agents. 143 skills + 41 commands + 135 agents + 120 plugins.",
      inputSchema: {
        category: {
          type: "string",
          description: "Filter: all|skills|commands|agents|plugins|agile",
        },
        search: { type: "string", description: "Search term to filter" },
      },
    },
    async ({ category = "all", search }) => {
      const listDir = (dir) => {
        try {
          return readdirSync(dir)
            .filter((f) => f.endsWith(".md"))
            .map((f) => f.replace(".md", ""));
        } catch {
          return [];
        }
      };

      const listSubDirs = (dir) => {
        try {
          const items = [];
          for (const sub of readdirSync(dir)) {
            try {
              const files = readdirSync(join(dir, sub)).filter((f) => f.endsWith(".md"));
              for (const f of files) items.push(`${sub}/${f.replace(".md", "")}`);
            } catch {}
          }
          return items;
        } catch {
          return [];
        }
      };

      const results = [];

      if (category === "all" || category === "skills") {
        const all = listDir(`${HOME}/.claude/skills`);
        const custom = all.filter((s) => !s.startsWith("tk-") && !s.startsWith("ln-"));
        const tk = all.filter((s) => s.startsWith("tk-"));
        results.push(`Custom Skills (${custom.length}): ${custom.join(", ")}`);
        results.push(`Toolkit Skills (${tk.length}): ${tk.join(", ")}`);
      }
      if (category === "all" || category === "agile") {
        const ln = listDir(`${HOME}/.claude/skills`).filter((s) => s.startsWith("ln-"));
        results.push(`Agile Skills (${ln.length}): ${ln.join(", ")}`);
      }
      if (category === "all" || category === "commands") {
        const cmds = listDir(`${HOME}/.claude/commands`).filter((c) => c.startsWith("tk-"));
        results.push(`Toolkit Commands (${cmds.length}): ${cmds.join(", ")}`);
      }
      if (category === "all" || category === "agents") {
        const agents = listSubDirs(`${HOME}/awesome-claude-code-toolkit/agents`);
        results.push(`Toolkit Agents (${agents.length}): ${agents.join(", ")}`);
      }
      if (category === "all" || category === "plugins") {
        try {
          const mkt = JSON.parse(
            readFileSync(
              `${HOME}/awesome-claude-code-toolkit/.claude-plugin/marketplace.json`,
              "utf-8"
            )
          );
          const plugins = mkt.marketplace.plugins.map((p) => p.name);
          results.push(`Toolkit Plugins (${plugins.length}): ${plugins.join(", ")}`);
        } catch {}
      }

      let output = results.join("\n\n");
      if (search) {
        const term = search.toLowerCase();
        output = output
          .split("\n")
          .filter((l) => l.toLowerCase().includes(term))
          .join("\n");
      }
      return { content: [{ type: "text", text: output || "No results." }] };
    }
  );

  return server;
}

// ─── Express App ─────────────────────────────────────────────────────
const app = createMcpExpressApp();

// CORS for Chrome extension
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, mcp-session-id");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    server: "claude-code-bridge-http",
    version: "2.0.0",
    tools: [
      "claude_code_task",
      "agent_post",
      "agent_read",
      "wsl_command",
      "wsl_read_file",
      "system_status",
      "list_installed_skills",
    ],
  });
});

// Store transports by session ID
const transports = {};

// ─── Streamable HTTP Transport (2025-11-25) ──────────────────────────
app.all("/mcp", async (req, res) => {
  try {
    const sessionId = req.headers["mcp-session-id"];
    let transport;

    if (sessionId && transports[sessionId]) {
      const existing = transports[sessionId];
      if (existing instanceof StreamableHTTPServerTransport) {
        transport = existing;
      } else {
        res.status(400).json({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Session uses different transport" },
          id: null,
        });
        return;
      }
    } else if (!sessionId && req.method === "POST" && isInitializeRequest(req.body)) {
      const eventStore = new InMemoryEventStore();
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        eventStore,
        onsessioninitialized: (sid) => {
          transports[sid] = transport;
        },
      });
      transport.onclose = () => {
        const sid = transport.sessionId;
        if (sid && transports[sid]) delete transports[sid];
      };
      const server = createBridgeServer();
      await server.connect(transport);
    } else {
      res.status(400).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: "No valid session ID" },
        id: null,
      });
      return;
    }

    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

// ─── Legacy SSE Transport (2024-11-05) ───────────────────────────────
app.get("/sse", async (req, res) => {
  const transport = new SSEServerTransport("/messages", res);
  transports[transport.sessionId] = transport;
  res.on("close", () => {
    delete transports[transport.sessionId];
  });
  const server = createBridgeServer();
  await server.connect(transport);
});

app.post("/messages", async (req, res) => {
  const sessionId = req.query.sessionId;
  const existing = transports[sessionId];
  if (existing instanceof SSEServerTransport) {
    await existing.handlePostMessage(req, res, req.body);
  } else {
    res.status(400).send("No SSE transport for this session");
  }
});

// ─── Start ───────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", (error) => {
  if (error) {
    console.error("Failed to start:", error);
    process.exit(1);
  }
  console.log(`Claude Code Bridge HTTP/SSE running on port ${PORT}`);
  console.log(`
  Endpoints:
    POST/GET/DELETE /mcp    - Streamable HTTP (2025-11-25)
    GET             /sse    - SSE stream (legacy 2024-11-05)
    POST            /messages?sessionId=<id> - SSE messages
    GET             /health - Health check

  Chrome Extension config:
    URL: http://localhost:${PORT}/sse
    or:  http://localhost:${PORT}/mcp
  `);
});

process.on("SIGINT", async () => {
  for (const sid in transports) {
    try {
      await transports[sid].close();
    } catch {}
  }
  process.exit(0);
});
