# Toolkit Commands

Commands are markdown files in `~/.claude/commands/` that define executable workflows for Claude Code.

Unlike **skills** (knowledge bases that guide behavior), **commands** are action-oriented - they tell Claude to *do* something specific.

## Installation

```bash
# Copy all commands
cp toolkit/*.md ~/.claude/commands/

# Or selectively
cp toolkit/tk-git-*.md ~/.claude/commands/    # Just git commands
cp toolkit/tk-security-*.md ~/.claude/commands/  # Just security
```

## Usage

Commands are available as slash commands in Claude Code:

```
/tk-git-commit          # Analyze staged changes and commit
/tk-security-audit      # Run full security audit
/tk-architecture-plan   # Create implementation plan
```

## Source

All 42 commands from [awesome-claude-code-toolkit](https://github.com/rohitg00/awesome-claude-code-toolkit) by [@rohitg00](https://github.com/rohitg00).
