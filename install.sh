#!/bin/bash
# Claude Code Bridge - Quick Installer
# Usage: bash install.sh

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}"
echo "╔══════════════════════════════════════════════════╗"
echo "║       Claude Code Bridge - Installer             ║"
echo "╚══════════════════════════════════════════════════╝"
echo -e "${NC}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BRIDGE_DIR="$SCRIPT_DIR/bridge"

# Check prerequisites
echo -e "${BLUE}Checking prerequisites...${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}Node.js not found. Install Node.js 18+ first.${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Node.js 18+ required. Found: $(node -v)${NC}"
    exit 1
fi
echo -e "  ${GREEN}Node.js $(node -v)${NC}"

if ! command -v claude &> /dev/null; then
    echo -e "${YELLOW}Warning: Claude Code CLI not found. Install with: npm install -g @anthropic-ai/claude-code${NC}"
else
    echo -e "  ${GREEN}Claude Code CLI found${NC}"
fi

# Install bridge dependencies
echo ""
echo -e "${BLUE}Installing bridge dependencies...${NC}"
cd "$BRIDGE_DIR"
npm install
echo -e "  ${GREEN}Dependencies installed${NC}"

# Make scripts executable
chmod +x "$BRIDGE_DIR/start.sh"
chmod +x "$BRIDGE_DIR/start-http.sh"
chmod +x "$BRIDGE_DIR/start-http-daemon.sh"
chmod +x "$SCRIPT_DIR/ralph/ralph"

# Create agent-comms workspace
WORKSPACE="${AGENT_COMMS_DIR:-$HOME/agent-comms}"
mkdir -p "$WORKSPACE/messages" "$WORKSPACE/tasks"
echo -e "  ${GREEN}Agent workspace created at $WORKSPACE${NC}"

# Create skills and hooks directories
mkdir -p "$HOME/.claude/skills"
mkdir -p "$HOME/.claude/hooks"

# Detect OS and show config instructions
echo ""
echo -e "${BLUE}Configuration Instructions:${NC}"
echo ""

if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    if grep -qi microsoft /proc/version 2>/dev/null; then
        # WSL2
        echo -e "${YELLOW}Detected: WSL2${NC}"
        echo ""
        echo "1. Edit Claude Desktop config on Windows:"
        echo -e "   ${GREEN}%APPDATA%\\Claude\\claude_desktop_config.json${NC}"
        echo ""
        echo "   Add:"
        echo '   {'
        echo '     "mcpServers": {'
        echo '       "claude-code-bridge": {'
        echo '         "command": "wsl.exe",'
        echo "         \"args\": [\"-e\", \"bash\", \"$BRIDGE_DIR/start.sh\"]"
        echo '       }'
        echo '     }'
        echo '   }'
    else
        # Native Linux
        echo -e "${YELLOW}Detected: Linux${NC}"
        echo ""
        echo "   Add to Claude Desktop config:"
        echo '   {'
        echo '     "mcpServers": {'
        echo '       "claude-code-bridge": {'
        echo '         "command": "node",'
        echo "         \"args\": [\"$BRIDGE_DIR/server.js\"]"
        echo '       }'
        echo '     }'
        echo '   }'
    fi
elif [[ "$OSTYPE" == "darwin"* ]]; then
    # Mac
    echo -e "${YELLOW}Detected: macOS${NC}"
    echo ""
    echo "1. Edit Claude Desktop config:"
    echo -e "   ${GREEN}~/Library/Application Support/Claude/claude_desktop_config.json${NC}"
    echo ""
    echo "   Add:"
    echo '   {'
    echo '     "mcpServers": {'
    echo '       "claude-code-bridge": {'
    echo '         "command": "node",'
    echo "         \"args\": [\"$BRIDGE_DIR/server.js\"]"
    echo '       }'
    echo '     }'
    echo '   }'
fi

echo ""
echo "2. Restart Claude Desktop app"
echo ""
echo -e "${BLUE}Optional: Start HTTP server for Chrome Extension:${NC}"
echo "   bash $BRIDGE_DIR/start-http-daemon.sh"
echo ""
echo -e "${BLUE}Optional: Install example skills:${NC}"
echo "   cp $SCRIPT_DIR/skills/examples/*.md ~/.claude/skills/"
echo ""
echo -e "${BLUE}Optional: Install hooks:${NC}"
echo "   cp $SCRIPT_DIR/hooks/examples/* ~/.claude/hooks/"
echo "   chmod +x ~/.claude/hooks/*"
echo ""
echo -e "${GREEN}Installation complete!${NC}"
