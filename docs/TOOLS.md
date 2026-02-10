# Tools Reference

## claude_code_task

Send a task to Claude Code CLI in headless mode. Claude will execute the task autonomously and return the result.

**Input:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| task | string | Yes | - | Task description for Claude Code |
| workdir | string | No | /root | Working directory |
| max_turns | number | No | 10 | Max agentic turns (1-30) |

**Example:**
```json
{
  "task": "Fix all TypeScript errors in src/ and run the tests",
  "workdir": "/home/user/project",
  "max_turns": 15
}
```

**Notes:**
- Timeout: 5 minutes max
- Output buffer: 5MB max
- Uses `claude -p` (headless/pipe mode)

---

## agent_post

Post a message to the shared agent message board. Enables async communication between Claude Desktop, Claude Code, and Chrome Extension.

**Input:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| from | string | Yes | - | Sender identifier |
| message | string | Yes | - | Message content |
| type | string | No | "info" | One of: task, result, question, info, context |
| metadata | object | No | {} | Optional metadata (links, files, etc.) |

**Example:**
```json
{
  "from": "desktop",
  "message": "Please review the PR at https://github.com/...",
  "type": "task",
  "metadata": { "pr_url": "https://github.com/..." }
}
```

**Storage:** Messages are saved as JSON files in `agent-comms/messages/`

---

## agent_read

Read recent messages from the message board.

**Input:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| limit | number | No | 10 | Number of messages to return |
| type | string | No | "all" | Filter: task, result, question, info, context, all |
| since_minutes | number | No | - | Only messages from last N minutes |

**Example:**
```json
{
  "limit": 5,
  "type": "task",
  "since_minutes": 60
}
```

---

## wsl_command

Execute a shell command. Returns stdout, stderr, and exit code.

**Input:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| command | string | Yes | - | Shell command to execute |
| timeout | number | No | 30 | Timeout in seconds (max: 120) |

**Blocked commands:**
- `rm -rf /`
- `mkfs`
- `dd if=`
- Fork bombs (`:(){:|:&};:`)
- `shutdown`, `reboot`, `init 0`

---

## wsl_read_file

Read a text file from the filesystem.

**Input:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| path | string | Yes | - | Absolute path to file |
| max_lines | number | No | 200 | Max lines to return |

**Blocked paths:**
- `.ssh/`
- `shadow`
- `.env`
- `credentials`
- `secrets`

---

## system_status

Check system status with no input required. Returns:
- Memory usage (RAM + Swap)
- Docker container status
- Disk usage
- Weaviate status (if running)

---

## list_installed_skills

Inventory of all installed skills, commands, agents, and plugins.

**Input:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| category | string | No | "all" | Filter: all, skills, commands, agents, plugins, agile |
| search | string | No | - | Search term to filter results |

**Example:**
```json
{
  "category": "skills",
  "search": "security"
}
```
