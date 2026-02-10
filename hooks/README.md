# Claude Code Hooks

Hooks are scripts that run in response to Claude Code lifecycle events. They enable automation like memory syncing, session logging, and autonomous loop control.

## How Hooks Work

Hooks are configured in `~/.claude/settings.json` under the `hooks` key:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "python3 /path/to/your/hook.py"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "bash /path/to/your/hook.sh"
          }
        ]
      }
    ]
  }
}
```

## Hook Events

| Event | When it fires | Use cases |
|-------|--------------|-----------|
| `PostToolUse` | After any tool call | Memory sync, file watchers, logging |
| `Stop` | When Claude stops a response | Session indexing, loop control |
| `PreToolUse` | Before a tool call | Validation, blocking |

### Matchers

For `PostToolUse` and `PreToolUse`, you can filter by tool name using a regex:

- `"Write|Edit"` - Only fire on Write or Edit operations
- `"Bash"` - Only on shell commands
- `".*"` - All tools (use with caution)

## Examples

### 1. sync-memory-to-weaviate.py

Auto-syncs Claude Code auto-memory files to a Weaviate vector database for RAG.

- **Trigger**: PostToolUse (Write|Edit)
- **What it does**: When a memory `.md` file is modified, it parses the markdown sections and upserts the content to Weaviate's `ConversationMemory` collection
- **Features**: File locking, size limits, logging, daily upsert deduplication

### 2. session-end-hook.sh

Indexes session data when Claude stops.

- **Trigger**: Stop
- **What it does**: Pipes session data to a Weaviate indexing script

### 3. ralph-stop-hook.sh

Controls the Ralph autonomous development loop.

- **Trigger**: Stop
- **What it does**: Intercepts Claude's stop signal and checks if the task output contains the completion keyword (`RALPH_COMPLETE`). If not, blocks the stop and continues the loop.
- **Safety**: Max iterations limit (default: 50)

## Creating Your Own Hook

1. Write a script (bash, python, node, etc.)
2. The script receives JSON on stdin with event data
3. For `Stop` hooks, return JSON: `{"decision": "approve"}` or `{"decision": "block", "reason": "..."}`
4. Register in `~/.claude/settings.json`

### stdin Payload Example (PostToolUse)

```json
{
  "tool_name": "Write",
  "tool_input": {
    "file_path": "/root/.claude/projects/-root/memory/MEMORY.md",
    "content": "..."
  },
  "tool_result": "File created successfully"
}
```

### stdin Payload Example (Stop)

```json
{
  "stop_hook_reason": "end_turn",
  "transcript": "... last messages ..."
}
```

## Installation

```bash
# Copy hooks to your Claude hooks directory
mkdir -p ~/.claude/hooks
cp examples/*.py examples/*.sh ~/.claude/hooks/

# Make executable
chmod +x ~/.claude/hooks/*.sh ~/.claude/hooks/*.py

# Configure in settings.json (see examples in config/)
```
