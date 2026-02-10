# Instrucciones para instalar en otra PC con Claude Code

Guía paso a paso para configurar todo el sistema de bridge + skills + hooks en la PC de otro usuario.

## Requisitos previos

1. **Claude Code CLI** instalado y autenticado
   ```bash
   npm install -g @anthropic-ai/claude-code
   claude auth login
   ```

2. **Node.js 18+** (recomendado vía nvm)
   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
   source ~/.bashrc
   nvm install 22
   ```

3. **Sistema operativo**: Windows con WSL2, macOS, o Linux

---

## Paso 1: Clonar el repositorio

```bash
cd ~
git clone https://github.com/Sabrealfred/claude-code-bridge.git
cd claude-code-bridge
```

---

## Paso 2: Instalar el Bridge

```bash
cd bridge
npm install
cd ..
```

Verificar que funciona:
```bash
node bridge/server.js
# Debería iniciar sin errores. Ctrl+C para salir.
```

---

## Paso 3: Instalar Skills y Commands

```bash
# Instalar TODOS (175 skills + 42 commands)
bash install-skills.sh

# O selectivamente:
bash install-skills.sh --toolkit    # 35 skills de tecnologías
bash install-skills.sh --agile      # 98 skills de Agile SDLC
bash install-skills.sh --commands   # 42 comandos ejecutables
bash install-skills.sh --examples   # 2 skills de ejemplo
```

Verificar:
```bash
ls ~/.claude/skills/*.md | wc -l    # Debería mostrar 135+
ls ~/.claude/commands/*.md | wc -l  # Debería mostrar 42
```

---

## Paso 4: Configurar Claude Desktop (Bridge stdio)

### Windows (WSL2)

1. Cerrar Claude Desktop si está abierto
2. Abrir el archivo de configuración:
   ```
   %APPDATA%\Claude\claude_desktop_config.json
   ```
   Ruta típica: `C:\Users\TU_USUARIO\AppData\Roaming\Claude\claude_desktop_config.json`

3. Agregar (o crear el archivo con):
   ```json
   {
     "mcpServers": {
       "claude-code-bridge": {
         "command": "wsl.exe",
         "args": ["-e", "bash", "/home/TU_USUARIO_WSL/claude-code-bridge/bridge/start.sh"]
       }
     }
   }
   ```

   > **IMPORTANTE**: Cambiar `/home/TU_USUARIO_WSL/` por la ruta real dentro de WSL.
   > Para verificar: en WSL ejecutar `echo $HOME`

4. Abrir Claude Desktop

### macOS

1. Abrir/crear: `~/Library/Application Support/Claude/claude_desktop_config.json`
2. Agregar:
   ```json
   {
     "mcpServers": {
       "claude-code-bridge": {
         "command": "node",
         "args": ["/Users/TU_USUARIO/claude-code-bridge/bridge/server.js"]
       }
     }
   }
   ```
3. Reiniciar Claude Desktop

### Linux nativo

Mismo que macOS pero con la ruta de Linux:
```json
{
  "mcpServers": {
    "claude-code-bridge": {
      "command": "node",
      "args": ["/home/TU_USUARIO/claude-code-bridge/bridge/server.js"]
    }
  }
}
```

---

## Paso 5: Iniciar el servidor HTTP (para Chrome Extension)

```bash
# En primer plano (para testing)
bash ~/claude-code-bridge/bridge/start-http.sh

# Como daemon (background)
bash ~/claude-code-bridge/bridge/start-http-daemon.sh
```

Verificar:
```bash
curl http://localhost:3899/health
# Debería retornar: {"status":"ok","server":"claude-code-bridge-http",...}
```

### Configurar Chrome Extension

En la configuración MCP del Chrome Extension:
- **URL**: `http://localhost:3899/sse`
- O para Streamable HTTP: `http://localhost:3899/mcp`

---

## Paso 6: Instalar Hooks (opcional)

Los hooks automatizan tareas cuando Claude Code hace ciertas acciones.

```bash
# Crear directorio de hooks
mkdir -p ~/.claude/hooks

# Copiar hooks de ejemplo
cp ~/claude-code-bridge/hooks/examples/*.sh ~/.claude/hooks/
cp ~/claude-code-bridge/hooks/examples/*.py ~/.claude/hooks/

# Hacer ejecutables
chmod +x ~/.claude/hooks/*
```

### Configurar hooks en settings.json

Editar (o crear) `~/.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "python3 ~/.claude/hooks/sync-memory-to-weaviate.py"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "bash ~/.claude/hooks/session-end-hook.sh"
          }
        ]
      }
    ]
  }
}
```

> **NOTA**: El hook `sync-memory-to-weaviate.py` requiere Weaviate corriendo en `localhost:8080`. Si no tienes Weaviate, omite ese hook.

---

## Paso 7: Configurar Ralph (opcional)

Ralph permite que Claude Code trabaje de forma autónoma en loop hasta completar una tarea.

```bash
# Hacer ejecutable
chmod +x ~/claude-code-bridge/ralph/ralph

# Agregar al PATH (opcional)
sudo ln -s ~/claude-code-bridge/ralph/ralph /usr/local/bin/ralph

# Verificar
ralph --help
```

Para activar el hook de Ralph (loop autónomo), agregar a `~/.claude/settings.json` en la sección `Stop`:

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "bash ~/.claude/hooks/ralph-stop-hook.sh"
          }
        ]
      }
    ]
  }
}
```

Uso:
```bash
ralph start                              # Activar modo autónomo
ralph run "Fix all bugs in src/"         # Ejecutar tarea
ralph status                             # Ver progreso
ralph stop                               # Detener manualmente
```

---

## Paso 8: Verificar que todo funciona

### Test 1 - Claude Code CLI
```bash
claude -p "List my installed skills" --max-turns 3
```

### Test 2 - Claude Desktop Bridge
En Claude Desktop, escribir:
```
Use the system_status tool to check system status
```
Deberías ver la memoria, Docker, y disco del sistema.

### Test 3 - Skills
En Claude Code:
```
/tk-git-commit
```
Debería analizar los cambios staged y proponer un commit.

### Test 4 - HTTP Bridge
```bash
curl http://localhost:3899/health
```

---

## Resumen de lo instalado

| Componente | Ubicación | Cantidad |
|------------|-----------|----------|
| Bridge stdio | `~/claude-code-bridge/bridge/server.js` | 1 server |
| Bridge HTTP | `~/claude-code-bridge/bridge/server-http.js` | 1 server |
| Toolkit Skills | `~/.claude/skills/tk-*.md` | 35 |
| Agile Skills | `~/.claude/skills/ln-*.md` | 98 |
| Example Skills | `~/.claude/skills/*.md` | 2 |
| Toolkit Commands | `~/.claude/commands/tk-*.md` | 42 |
| Hooks | `~/.claude/hooks/` | 3 |
| Ralph | `~/claude-code-bridge/ralph/ralph` | 1 script |
| **Total** | | **175 skills + 42 commands** |

---

## Troubleshooting

### "claude: command not found" al usar el bridge
El CLI de Claude necesita estar en PATH. Si usas nvm, el script `start.sh` ya carga nvm automáticamente. Verifica:
```bash
which claude
# Debería mostrar algo como /home/user/.nvm/versions/node/v22.x.x/bin/claude
```

### El bridge no aparece en Claude Desktop
- Verifica que la ruta en `claude_desktop_config.json` sea absoluta y correcta
- En Windows: la ruta WSL debe empezar con `/home/` (no con `C:\`)
- Reinicia Claude Desktop completamente (cerrar desde system tray)

### Error de puerto 3899 ya en uso
```bash
# Ver qué usa el puerto
lsof -i :3899
# El daemon script mata automáticamente instancias previas
bash ~/claude-code-bridge/bridge/start-http-daemon.sh
```

### Skills no aparecen
Verificar que están en el directorio correcto:
```bash
ls ~/.claude/skills/*.md | head -5
ls ~/.claude/commands/*.md | head -5
```
Claude Code los detecta automáticamente, no necesita reinicio.

### Hook de Weaviate falla
Si no tienes Weaviate, simplemente no configures ese hook. Los hooks son independientes entre sí.

---

## Personalización

### Cambiar el directorio del message board
```bash
export BRIDGE_WORKSPACE=/ruta/custom/agent-comms
# O editar directamente en server.js y server-http.js
```

### Cambiar el puerto HTTP
Editar `bridge/server-http.js` línea 37: `const PORT = 3899;`

### Crear tus propios skills
```bash
cat > ~/.claude/skills/mi-skill.md << 'EOF'
# Mi Skill Personalizado

## Trigger
- /mi-comando

## Instructions
Eres un experto en [tema]. Cuando se active este skill...
EOF
```

---

## Desinstalación

```bash
# Remover skills y commands
rm ~/.claude/skills/tk-*.md ~/.claude/skills/ln-*.md
rm ~/.claude/commands/tk-*.md

# Remover hooks
rm ~/.claude/hooks/sync-memory-to-weaviate.py
rm ~/.claude/hooks/session-end-hook.sh
rm ~/.claude/hooks/ralph-stop-hook.sh

# Remover bridge config de Claude Desktop
# Editar claude_desktop_config.json y quitar la entrada "claude-code-bridge"

# Remover repo
rm -rf ~/claude-code-bridge
```
