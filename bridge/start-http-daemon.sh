#!/bin/bash
# Start the HTTP/SSE MCP server as a background daemon
# Usage: bash start-http-daemon.sh

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_FILE="/tmp/claude-bridge-http.log"

# Kill existing instance if running on port 3899
kill $(lsof -ti:3899) 2>/dev/null

cd "$SCRIPT_DIR"
nohup node server-http.js > "$LOG_FILE" 2>&1 &
echo "Bridge HTTP/SSE started on port 3899 (PID: $!)"
echo "Log: $LOG_FILE"
echo "Health: http://localhost:3899/health"
