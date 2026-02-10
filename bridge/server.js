#!/usr/bin/env node
/**
 * Claude Code Bridge - MCP Server
 * Allows Claude Desktop to communicate with Claude Code CLI in WSL.
 *
 * Tools:
 * - claude_code_task: Send a task to Claude Code CLI (headless)
 * - agent_post: Post a message to the shared agent message board
 * - agent_read: Read recent messages from the agent message board
 * - wsl_command: Execute a shell command in WSL
 * - wsl_read_file: Read a file from WSL filesystem
 * - system_status: Check WSL system status (memory, docker, etc.)
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { execSync, spawn } from "child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "fs";
import { join } from "path";

// Shared workspace for agent communication (configurable via env)
const HOME = process.env.HOME || "/root";
const WORKSPACE = process.env.BRIDGE_WORKSPACE || join(HOME, "agent-comms");
const MESSAGES_DIR = join(WORKSPACE, "messages");
const TASKS_DIR = join(WORKSPACE, "tasks");

// Ensure directories exist
[WORKSPACE, MESSAGES_DIR, TASKS_DIR].forEach(dir => {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
});

const server = new Server(
  { name: "claude-code-bridge", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

// ─── Tool Definitions ───────────────────────────────────────────────
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "claude_code_task",
      description:
        "Send a task to Claude Code CLI running in WSL. Claude Code will execute the task autonomously and return the result. Use this for coding tasks, file operations, git commands, deployments, etc. The task runs in headless mode with full access to the WSL environment.",
      inputSchema: {
        type: "object",
        properties: {
          task: {
            type: "string",
            description: "The task description for Claude Code to execute. Be specific about what you want done.",
          },
          workdir: {
            type: "string",
            description: "Working directory for the task (default: /root)",
            default: "/root",
          },
          max_turns: {
            type: "number",
            description: "Maximum number of agentic turns (default: 10, max: 30)",
            default: 10,
          },
        },
        required: ["task"],
      },
    },
    {
      name: "agent_post",
      description:
        "Post a message to the shared agent message board. Both Claude Desktop and Claude Code can read these messages, enabling async communication between agents.",
      inputSchema: {
        type: "object",
        properties: {
          from: {
            type: "string",
            description: "Sender identifier (e.g., 'desktop', 'code', 'user')",
          },
          message: {
            type: "string",
            description: "The message content",
          },
          type: {
            type: "string",
            enum: ["task", "result", "question", "info", "context"],
            description: "Message type for filtering",
            default: "info",
          },
          metadata: {
            type: "object",
            description: "Optional metadata (files, links, etc.)",
          },
        },
        required: ["from", "message"],
      },
    },
    {
      name: "agent_read",
      description:
        "Read recent messages from the shared agent message board. Returns the latest messages for coordination between Claude Desktop and Claude Code.",
      inputSchema: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description: "Number of recent messages to return (default: 10)",
            default: 10,
          },
          type: {
            type: "string",
            enum: ["task", "result", "question", "info", "context", "all"],
            description: "Filter by message type (default: all)",
            default: "all",
          },
          since_minutes: {
            type: "number",
            description: "Only return messages from the last N minutes",
          },
        },
      },
    },
    {
      name: "wsl_command",
      description:
        "Execute a shell command in the WSL Linux environment. Returns stdout, stderr, and exit code. Use for quick commands (ls, docker ps, git status, etc.). For complex multi-step tasks, use claude_code_task instead.",
      inputSchema: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description: "Shell command to execute in WSL",
          },
          timeout: {
            type: "number",
            description: "Timeout in seconds (default: 30, max: 120)",
            default: 30,
          },
        },
        required: ["command"],
      },
    },
    {
      name: "wsl_read_file",
      description:
        "Read a file from the WSL filesystem. Supports text files, JSON, YAML, etc.",
      inputSchema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Absolute path to the file in WSL (e.g., /root/project/file.ts)",
          },
          max_lines: {
            type: "number",
            description: "Maximum number of lines to return (default: 200)",
            default: 200,
          },
        },
        required: ["path"],
      },
    },
    {
      name: "system_status",
      description:
        "Check WSL system status: memory usage, Docker containers, running services, and disk space. Useful before delegating heavy tasks.",
      inputSchema: {
        type: "object",
        properties: {},
      },
    },
    {
      name: "list_installed_skills",
      description:
        "List all installed skills, plugins, commands, and agents available in Claude Code. Returns a categorized inventory of: 56 custom skills, 98 Agile workflow skills (levnikolaevich), 35 toolkit skills, 41 toolkit commands, 135 toolkit agents, and 120 toolkit plugins.",
      inputSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["all", "skills", "commands", "agents", "plugins", "agile"],
            description: "Filter by category (default: all)",
            default: "all",
          },
          search: {
            type: "string",
            description: "Optional search term to filter results",
          },
        },
      },
    },
  ],
}));

// ─── Tool Implementations ───────────────────────────────────────────
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "claude_code_task":
        return await handleClaudeCodeTask(args);
      case "agent_post":
        return handleAgentPost(args);
      case "agent_read":
        return handleAgentRead(args);
      case "wsl_command":
        return handleWslCommand(args);
      case "wsl_read_file":
        return handleWslReadFile(args);
      case "system_status":
        return handleSystemStatus();
      case "list_installed_skills":
        return handleListInstalledSkills(args);
      default:
        return { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (error) {
    return {
      content: [{ type: "text", text: `Error: ${error.message}` }],
      isError: true,
    };
  }
});

// ─── claude_code_task ───────────────────────────────────────────────
async function handleClaudeCodeTask(args) {
  const { task, workdir = "/root", max_turns = 10 } = args;
  const clampedTurns = Math.min(Math.max(max_turns, 1), 30);

  // Sanitize task - escape for shell
  const escapedTask = task.replace(/'/g, "'\\''");

  try {
    const result = execSync(
      `cd '${workdir}' && claude -p '${escapedTask}' --max-turns ${clampedTurns} --output-format text 2>&1`,
      {
        timeout: 300000, // 5 min max
        maxBuffer: 1024 * 1024 * 5, // 5MB
        encoding: "utf-8",
        env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "bridge" },
      }
    );
    return { content: [{ type: "text", text: result.trim() || "(no output)" }] };
  } catch (error) {
    const output = error.stdout || error.stderr || error.message;
    return {
      content: [{ type: "text", text: `Claude Code result (exit ${error.status}):\n${output}` }],
    };
  }
}

// ─── agent_post ─────────────────────────────────────────────────────
function handleAgentPost(args) {
  const { from, message, type = "info", metadata = {} } = args;
  const timestamp = new Date().toISOString();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const msg = { id, timestamp, from, type, message, metadata };
  const filename = `${id}.json`;

  writeFileSync(join(MESSAGES_DIR, filename), JSON.stringify(msg, null, 2));

  return {
    content: [{ type: "text", text: `Message posted: [${type}] from ${from} (id: ${id})` }],
  };
}

// ─── agent_read ─────────────────────────────────────────────────────
function handleAgentRead(args) {
  const { limit = 10, type = "all", since_minutes } = args || {};

  let files = readdirSync(MESSAGES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .reverse();

  let messages = files.map((f) => {
    try {
      return JSON.parse(readFileSync(join(MESSAGES_DIR, f), "utf-8"));
    } catch {
      return null;
    }
  }).filter(Boolean);

  // Filter by type
  if (type !== "all") {
    messages = messages.filter((m) => m.type === type);
  }

  // Filter by time
  if (since_minutes) {
    const cutoff = Date.now() - since_minutes * 60 * 1000;
    messages = messages.filter((m) => new Date(m.timestamp).getTime() > cutoff);
  }

  messages = messages.slice(0, limit);

  if (messages.length === 0) {
    return { content: [{ type: "text", text: "No messages found." }] };
  }

  const formatted = messages
    .map((m) => `[${m.timestamp}] ${m.from} (${m.type}): ${m.message}${m.metadata && Object.keys(m.metadata).length ? `\n  metadata: ${JSON.stringify(m.metadata)}` : ""}`)
    .join("\n\n");

  return { content: [{ type: "text", text: `${messages.length} messages:\n\n${formatted}` }] };
}

// ─── wsl_command ────────────────────────────────────────────────────
function handleWslCommand(args) {
  const { command, timeout = 30 } = args;
  const clampedTimeout = Math.min(Math.max(timeout, 1), 120) * 1000;

  // Security: block dangerous commands
  const blocked = /^\s*(rm\s+-rf\s+\/|mkfs|dd\s+if=|:?\(\)\s*\{|shutdown|reboot|init\s+0)/i;
  if (blocked.test(command)) {
    return {
      content: [{ type: "text", text: "Blocked: This command is not allowed for safety." }],
      isError: true,
    };
  }

  try {
    const result = execSync(command, {
      timeout: clampedTimeout,
      maxBuffer: 1024 * 1024,
      encoding: "utf-8",
      shell: "/bin/bash",
    });
    return { content: [{ type: "text", text: result.trim() || "(no output)" }] };
  } catch (error) {
    return {
      content: [{ type: "text", text: `Exit ${error.status}: ${(error.stdout || "") + (error.stderr || "")}` }],
    };
  }
}

// ─── wsl_read_file ──────────────────────────────────────────────────
function handleWslReadFile(args) {
  const { path, max_lines = 200 } = args;

  // Security: block sensitive files
  const blocked = /\/(\.ssh\/|shadow$|\.env$|credentials|secrets)/i;
  if (blocked.test(path)) {
    return {
      content: [{ type: "text", text: "Blocked: Cannot read sensitive files." }],
      isError: true,
    };
  }

  try {
    const content = readFileSync(path, "utf-8");
    const lines = content.split("\n");
    const truncated = lines.length > max_lines;
    const output = lines.slice(0, max_lines).join("\n");

    return {
      content: [{
        type: "text",
        text: truncated
          ? `${output}\n\n... (${lines.length - max_lines} more lines, total: ${lines.length})`
          : output,
      }],
    };
  } catch (error) {
    return {
      content: [{ type: "text", text: `Cannot read file: ${error.message}` }],
      isError: true,
    };
  }
}

// ─── system_status ──────────────────────────────────────────────────
function handleSystemStatus() {
  const sections = [];

  try {
    const mem = execSync("free -h | grep -E 'Mem|Swap'", { encoding: "utf-8", timeout: 5000 });
    sections.push(`Memory:\n${mem.trim()}`);
  } catch {}

  try {
    const docker = execSync(
      'docker ps --format "table {{.Names}}\\t{{.Status}}\\t{{.Ports}}" 2>/dev/null | head -20',
      { encoding: "utf-8", timeout: 10000 }
    );
    sections.push(`Docker Containers:\n${docker.trim()}`);
  } catch {
    sections.push("Docker: not available");
  }

  try {
    const disk = execSync("df -h / | tail -1", { encoding: "utf-8", timeout: 5000 });
    sections.push(`Disk:\n${disk.trim()}`);
  } catch {}

  try {
    const weaviate = execSync(
      "curl -s --max-time 3 http://localhost:8080/v1/.well-known/ready 2>/dev/null || echo 'Weaviate: offline'",
      { encoding: "utf-8", timeout: 5000 }
    );
    sections.push(`Weaviate: ${weaviate.trim()}`);
  } catch {
    sections.push("Weaviate: offline");
  }

  return { content: [{ type: "text", text: sections.join("\n\n") }] };
}

// ─── list_installed_skills ───────────────────────────────────────────
function handleListInstalledSkills(args) {
  const { category = "all", search } = args || {};
  const results = [];

  const listDir = (dir, prefix = "") => {
    try {
      return readdirSync(dir)
        .filter((f) => f.endsWith(".md"))
        .map((f) => {
          const name = f.replace(".md", "");
          return prefix ? `${prefix}/${name}` : name;
        });
    } catch {
      return [];
    }
  };

  const listSubDirs = (dir) => {
    try {
      const items = [];
      for (const sub of readdirSync(dir)) {
        const subPath = join(dir, sub);
        try {
          const files = readdirSync(subPath).filter((f) => f.endsWith(".md"));
          for (const f of files) {
            items.push(`${sub}/${f.replace(".md", "")}`);
          }
        } catch {}
      }
      return items;
    } catch {
      return [];
    }
  };

  // Custom skills (user-created)
  if (category === "all" || category === "skills") {
    const customSkills = listDir(`${HOME}/.claude/skills`).filter(
      (s) => !s.startsWith("tk-") && !s.startsWith("ln-")
    );
    results.push(`## Custom Skills (${customSkills.length})\n${customSkills.join(", ")}`);
  }

  // Toolkit skills (tk-*)
  if (category === "all" || category === "skills") {
    const tkSkills = listDir(`${HOME}/.claude/skills`).filter((s) => s.startsWith("tk-"));
    results.push(`## Toolkit Skills (${tkSkills.length})\n${tkSkills.join(", ")}`);
  }

  // Agile workflow skills (ln-*)
  if (category === "all" || category === "agile") {
    const lnSkills = listDir(`${HOME}/.claude/skills`).filter((s) => s.startsWith("ln-"));
    results.push(`## Agile Workflow Skills (${lnSkills.length})\n${lnSkills.join(", ")}`);
  }

  // Toolkit commands
  if (category === "all" || category === "commands") {
    const cmds = listDir(`${HOME}/.claude/commands`).filter((c) => c.startsWith("tk-"));
    results.push(`## Toolkit Commands (${cmds.length})\n${cmds.join(", ")}`);
  }

  // Toolkit agents
  if (category === "all" || category === "agents") {
    const agents = listSubDirs(`${HOME}/awesome-claude-code-toolkit/agents`);
    results.push(`## Toolkit Agents (${agents.length})\n${agents.join(", ")}`);
  }

  // Toolkit plugins (just list names from marketplace.json)
  if (category === "all" || category === "plugins") {
    try {
      const mkt = JSON.parse(
        readFileSync(`${HOME}/awesome-claude-code-toolkit/.claude-plugin/marketplace.json`, "utf-8")
      );
      const plugins = mkt.marketplace.plugins.map((p) => p.name);
      results.push(`## Toolkit Plugins (${plugins.length})\n${plugins.join(", ")}`);
    } catch {
      results.push("## Toolkit Plugins\n(marketplace.json not found)");
    }
  }

  let output = results.join("\n\n");

  // Apply search filter
  if (search) {
    const term = search.toLowerCase();
    output = output
      .split("\n")
      .filter((line) => line.startsWith("##") || line.toLowerCase().includes(term))
      .join("\n");
  }

  return { content: [{ type: "text", text: output }] };
}

// ─── Start Server ───────────────────────────────────────────────────
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Server is now running on stdio
}

main().catch((error) => {
  process.stderr.write(`Bridge server error: ${error.message}\n`);
  process.exit(1);
});
