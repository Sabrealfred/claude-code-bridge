# Custom Skills for Claude Code

Skills are markdown files that extend Claude Code with domain-specific knowledge, workflows, and tooling instructions.

## How Skills Work

1. Skills are `.md` files placed in `~/.claude/skills/`
2. Claude Code automatically loads them and makes them available as slash commands
3. When a user triggers a skill (e.g., `/qa`), Claude follows the instructions defined in the skill file

## Skill File Structure

```markdown
# Skill Name

Description of what this skill does.

## Trigger
- /command-name
- /alias
- "natural language trigger"

## Instructions

Detailed instructions for Claude on how to behave when this skill is activated.
Include:
- What role to assume
- What tools/MCPs to use
- Step-by-step methodology
- Output format/templates
- Integration points
```

## Creating Your Own Skill

1. Create a `.md` file in `~/.claude/skills/`:

```bash
touch ~/.claude/skills/my-skill.md
```

2. Write the skill definition following the structure above

3. The skill is immediately available - no restart needed

## Examples

See the `examples/` directory for complete skill definitions:

- **qa-webapp.md** - Web application QA testing with Chrome automation
- **sandbox.md** - Open exploration using local uncensored AI models (Ollama)

## Skill Categories

You can organize skills with prefixes:

| Prefix | Source | Description |
|--------|--------|-------------|
| (none) | Custom | Your own skills |
| `tk-` | Toolkit | From awesome-claude-code-toolkit |
| `ln-` | Agile | From claude-code-skills (levnikolaevich) |

## Third-Party Skill Repositories

- [awesome-claude-code-toolkit](https://github.com/rohitg00/awesome-claude-code-toolkit) - 35 skills, 41 commands, 135 agents, 120 plugins
- [claude-code-skills](https://github.com/levnikolaevich/claude-code-skills) - 98 Agile workflow skills

### Installing Third-Party Skills

```bash
# Clone the repo
git clone https://github.com/rohitg00/awesome-claude-code-toolkit.git

# Copy skills with prefix
for f in awesome-claude-code-toolkit/skills/*.md; do
  cp "$f" ~/.claude/skills/tk-$(basename "$f")
done

# Copy commands
mkdir -p ~/.claude/commands
for f in awesome-claude-code-toolkit/commands/*.md; do
  cp "$f" ~/.claude/commands/tk-$(basename "$f")
done
```

## Integration with Bridge

The `list_installed_skills` tool in the bridge allows Claude Desktop and Chrome Extension to discover all installed skills, enabling cross-platform skill awareness.
