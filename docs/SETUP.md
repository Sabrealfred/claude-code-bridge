# Full Setup Guide

## Prerequisites

1. **Claude Code CLI** installed and authenticated:
   ```bash
   npm install -g @anthropic-ai/claude-code
   claude auth login
   ```

2. **Node.js 18+** (via nvm recommended):
   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
   source ~/.bashrc
   nvm install 22
   ```

3. **Claude Desktop** app installed (Windows or Mac)

4. *(Optional)* Chrome with Claude Extension for HTTP bridge

## Step 1: Install the Bridge

```bash
# Clone the repo
git clone https://github.com/YOUR_USER/claude-code-bridge.git
cd claude-code-bridge/bridge

# Install dependencies
npm install

# Verify it works
node server.js
# Should start without errors (press Ctrl+C to stop)
```

## Step 2: Configure Claude Desktop

### Windows (WSL2)

1. Open `%APPDATA%\Claude\claude_desktop_config.json`
   - Usually: `C:\Users\YOUR_USER\AppData\Roaming\Claude\claude_desktop_config.json`

2. Add or merge:
```json
{
  "mcpServers": {
    "claude-code-bridge": {
      "command": "wsl.exe",
      "args": ["-e", "bash", "/home/YOUR_USER/claude-code-bridge/bridge/start.sh"]
    }
  }
}
```

3. **Restart Claude Desktop** (quit from system tray and reopen)

### Mac / Linux

1. Open `~/Library/Application Support/Claude/claude_desktop_config.json` (Mac)

2. Add:
```json
{
  "mcpServers": {
    "claude-code-bridge": {
      "command": "node",
      "args": ["/path/to/claude-code-bridge/bridge/server.js"]
    }
  }
}
```

3. Restart Claude Desktop

## Step 3: Verify the Bridge

In Claude Desktop, type:
```
Use the system_status tool to check system status
```

You should see memory usage, Docker status, and disk info from your machine.

## Step 4: HTTP Server for Chrome Extension (Optional)

```bash
# Start the HTTP/SSE server
bash bridge/start-http.sh

# Or as background daemon
bash bridge/start-http-daemon.sh
```

Verify: `curl http://localhost:3899/health`

### Chrome Extension Configuration

In the Claude Chrome Extension MCP settings, add:
- **URL**: `http://localhost:3899/sse` (legacy SSE)
- Or: `http://localhost:3899/mcp` (Streamable HTTP)

## Step 5: Install Skills (Optional)

```bash
# Create skills directory
mkdir -p ~/.claude/skills

# Copy example skills
cp skills/examples/*.md ~/.claude/skills/

# Or create your own
cat > ~/.claude/skills/my-skill.md << 'EOF'
# My Custom Skill

## Trigger
- /my-command

## Instructions
You are an expert at [topic]. When triggered, do [action].
EOF
```

## Step 6: Install Hooks (Optional)

```bash
# Create hooks directory
mkdir -p ~/.claude/hooks

# Copy hooks
cp hooks/examples/*.sh hooks/examples/*.py ~/.claude/hooks/
chmod +x ~/.claude/hooks/*

# Add to settings.json (merge with existing)
# See config/examples/settings.json for the format
```

## Step 7: Set Up Ralph (Optional)

```bash
# Make ralph executable
chmod +x ralph/ralph

# Add to PATH (optional)
ln -s /path/to/claude-code-bridge/ralph/ralph /usr/local/bin/ralph

# Test
ralph --help
```

## Customization

### Change the workspace directory

By default, the agent message board lives in `/root/agent-comms/`. To change:

1. Edit `bridge/server.js` line 27: `const WORKSPACE = "/your/path/agent-comms";`
2. Edit `bridge/server-http.js` line 41: same change
3. Create the directory: `mkdir -p /your/path/agent-comms/{messages,tasks}`

### Change the HTTP port

Edit `bridge/server-http.js` line 37: `const PORT = 3899;`

### Add custom tools

Follow the patterns in `server.js` or `server-http.js`. Each tool needs:
1. A tool definition (name, description, inputSchema)
2. A handler function
3. Registration in the switch/case (server.js) or registerTool (server-http.js)

## Troubleshooting

### Bridge doesn't appear in Claude Desktop

- Check the config path is correct for your OS
- Ensure the start script path is absolute
- Check Claude Desktop logs (Developer Console → Console)
- On Windows: make sure WSL2 is running

### "claude: command not found"

The Claude CLI needs to be in PATH. If using nvm, ensure start.sh loads nvm:
```bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
```

### HTTP server won't start

- Check if port 3899 is already in use: `lsof -i :3899`
- Try a different port by editing server-http.js

### Chrome Extension can't connect

- Ensure the HTTP server is running
- Check CORS headers are being sent (they are by default)
- Try the `/health` endpoint first

## WSL2-Specific Notes

If using WSL2 with Tailscale or VPN, you may need MTU fixes:

```bash
# Fix MTU for Tailscale compatibility
sudo ip link set eth0 mtu 1280

# Add to /etc/profile for persistence
sudo iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu
```
