# Architecture

## Overview

The Claude Code Bridge connects three Claude interfaces through a shared MCP protocol layer:

```
┌─────────────────┐    ┌─────────────────┐    ┌──────────────────┐
│  Claude Desktop │    │  Chrome Extension│    │   Claude Code    │
│  (Windows/Mac)  │    │  (Browser)       │    │   CLI (Terminal) │
└────────┬────────┘    └────────┬─────────┘    └────────┬─────────┘
         │                      │                       │
    stdio MCP              HTTP/SSE MCP            Direct CLI
         │                      │                       │
         ▼                      ▼                       │
┌─────────────────┐    ┌─────────────────┐              │
│   server.js     │    │ server-http.js  │              │
│ (stdio bridge)  │    │ (HTTP bridge)   │              │
└────────┬────────┘    └────────┬────────┘              │
         │                      │                       │
         └──────────┬───────────┘                       │
                    │                                   │
              ┌─────▼──────┐                            │
              │ agent-comms │◄──────────────────────────┘
              │  messages/  │
              │  tasks/     │
              └─────────────┘
```

## Transport Layer

### stdio (server.js)
- Used by Claude Desktop via `wsl.exe` (Windows) or direct `node` (Mac/Linux)
- MCP SDK `StdioServerTransport`
- One server instance per Claude Desktop session
- Synchronous request/response

### HTTP/SSE (server-http.js)
- Used by Chrome Extension and other HTTP clients
- Supports two transports:
  - **Streamable HTTP** (`/mcp`) - MCP spec 2025-11-25
  - **Legacy SSE** (`/sse` + `/messages`) - MCP spec 2024-11-05
- Session management via `mcp-session-id` header
- Multiple concurrent sessions supported
- CORS enabled for browser access

## Agent Communication

### Message Board
The agent message board (`agent-comms/messages/`) enables asynchronous communication:

```
Claude Desktop → agent_post → messages/1234.json → agent_read → Claude Code
Claude Code → agent_post → messages/5678.json → agent_read → Chrome Extension
```

Each message is a JSON file:
```json
{
  "id": "1707123456789-abc123",
  "timestamp": "2026-02-10T12:00:00.000Z",
  "from": "desktop",
  "type": "task",
  "message": "Deploy the latest changes to production",
  "metadata": {
    "branch": "main",
    "environment": "prod"
  }
}
```

### Task Delegation
The `claude_code_task` tool delegates work to Claude Code CLI in headless mode:

```
Claude Desktop → claude_code_task → claude -p "task" → result → Claude Desktop
```

This enables Claude Desktop (which has no file system access) to leverage Claude Code's full toolset.

## Security Model

### Command Execution
- **Allowlist approach**: Known-dangerous commands are regex-blocked
- **Timeout enforcement**: Max 120s for commands, 300s for tasks
- **Buffer limits**: Prevents memory exhaustion from large outputs
- **Shell isolation**: Each command runs in its own shell

### File Access
- **Path blocking**: Regex prevents reading sensitive files (.ssh, .env, etc.)
- **Line limits**: Prevents reading entire large files accidentally
- **Read-only**: The `wsl_read_file` tool cannot write

### HTTP Server
- **CORS**: Open for Chrome Extension access (customize in production)
- **Session management**: Each client gets an isolated MCP session
- **No authentication**: The server trusts localhost connections (add auth for remote access)

## Extensibility

### Adding Tools
Both servers follow the same pattern:

**server.js** (stdio):
```javascript
// 1. Add to ListToolsRequestSchema handler
{
  name: "my_tool",
  description: "...",
  inputSchema: { ... }
}

// 2. Add case to CallToolRequestSchema handler
case "my_tool":
  return handleMyTool(args);

// 3. Implement handler
function handleMyTool(args) {
  return { content: [{ type: "text", text: "result" }] };
}
```

**server-http.js** (HTTP):
```javascript
server.registerTool(
  "my_tool",
  {
    description: "...",
    inputSchema: { ... }
  },
  async (args) => {
    return { content: [{ type: "text", text: "result" }] };
  }
);
```

### Skills System
Skills extend Claude's capabilities without modifying the bridge:
- Markdown-based definitions
- Loaded by Claude Code at runtime
- Discoverable via `list_installed_skills`
- Can reference MCP tools, shell commands, APIs, etc.

### Hooks System
Hooks react to Claude Code events:
- **PostToolUse**: After file changes (e.g., sync to RAG)
- **Stop**: When Claude stops (e.g., session logging, loop control)
- Configured in `~/.claude/settings.json`
- Can block stops (for autonomous loops like Ralph)

## Ralph Autonomous Loop

Ralph enables continuous autonomous development:

```
┌──────────────────────────────────────────┐
│              Ralph Loop                   │
│                                           │
│  1. Claude receives task                  │
│  2. Claude works on task                  │
│  3. Claude tries to stop                  │
│  4. ralph-stop-hook.sh intercepts         │
│  5. Checks for RALPH_COMPLETE in output   │
│  6. If not found → blocks stop → goto 2   │
│  7. If found → allows stop                │
│  8. Safety: max 50 iterations             │
│                                           │
└──────────────────────────────────────────┘
```

State is tracked in `/tmp/ralph_state.json`:
```json
{
  "active": true,
  "iteration": 5,
  "started": "2026-02-10T12:00:00+00:00",
  "max_iterations": 50,
  "completion_word": "RALPH_COMPLETE"
}
```
