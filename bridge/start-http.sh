#!/bin/bash
# Start the HTTP/SSE MCP server for Chrome Extension
# Usage: bash start-http.sh

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"
exec node server-http.js
