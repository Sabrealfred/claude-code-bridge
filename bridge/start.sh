#!/bin/bash
# Start the Claude Code Bridge MCP server (stdio transport)
# Used by Claude Desktop via claude_desktop_config.json

# Load nvm if available (needed for Node.js in WSL)
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

# Start the server
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
exec node "$SCRIPT_DIR/server.js"
