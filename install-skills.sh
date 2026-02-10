#!/bin/bash
# Install all third-party skills and commands
# Usage: bash install-skills.sh [--toolkit] [--agile] [--commands] [--all]

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SKILLS_DIR="$HOME/.claude/skills"
COMMANDS_DIR="$HOME/.claude/commands"

mkdir -p "$SKILLS_DIR" "$COMMANDS_DIR"

install_toolkit() {
    echo -e "${BLUE}Installing Toolkit Skills (35)...${NC}"
    cp "$SCRIPT_DIR/skills/toolkit"/tk-*.md "$SKILLS_DIR/"
    echo -e "  ${GREEN}Done${NC}"
}

install_agile() {
    echo -e "${BLUE}Installing Agile Workflow Skills (98)...${NC}"
    cp "$SCRIPT_DIR/skills/agile"/ln-*.md "$SKILLS_DIR/"
    echo -e "  ${GREEN}Done${NC}"
}

install_commands() {
    echo -e "${BLUE}Installing Toolkit Commands (42)...${NC}"
    cp "$SCRIPT_DIR/commands/toolkit"/tk-*.md "$COMMANDS_DIR/"
    echo -e "  ${GREEN}Done${NC}"
}

install_examples() {
    echo -e "${BLUE}Installing Example Skills (2)...${NC}"
    cp "$SCRIPT_DIR/skills/examples"/*.md "$SKILLS_DIR/"
    echo -e "  ${GREEN}Done${NC}"
}

case "${1:-all}" in
    --toolkit)  install_toolkit ;;
    --agile)    install_agile ;;
    --commands) install_commands ;;
    --examples) install_examples ;;
    --all|all)
        install_toolkit
        install_agile
        install_commands
        install_examples
        ;;
    *)
        echo "Usage: bash install-skills.sh [--toolkit|--agile|--commands|--examples|--all]"
        exit 1
        ;;
esac

TOTAL_SKILLS=$(ls "$SKILLS_DIR"/*.md 2>/dev/null | wc -l)
TOTAL_CMDS=$(ls "$COMMANDS_DIR"/*.md 2>/dev/null | wc -l)

echo ""
echo -e "${GREEN}Installed: $TOTAL_SKILLS skills, $TOTAL_CMDS commands${NC}"
echo -e "  Skills dir: $SKILLS_DIR"
echo -e "  Commands dir: $COMMANDS_DIR"
