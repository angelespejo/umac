---
title: MCP, schema & completions
description: Connect umac to Claude, OpenCode, Cursor, VS Code and other MCP clients, plus JSON schemas and shell completions.
order: 4
---

# MCP, schema & completions

umac exposes its commands as a local, offline MCP server over **stdio**. Clients launch it as a child process and communicate with JSON-RPC; no port or external service is used.

```bash
umac --version
umac mcp
```

## What is exposed

- One tool per non-interactive command, named `<plugin>_<command>` (for example `umac_image_ocr`, `umac_display_brightness`, `umac_network_port`).
- Each tool maps to `umac ... --json`; results include readable text and parsed JSON in `structuredContent`.
- Resources: `umac://schema/catalog` (full catalog) and `umac://schema/<plugin>` (per-plugin schema).
- Interactive commands (dialogs, prompts, selectors) are never exposed.

## MCP Clients

All clients below use the same stdio command: `umac` with args `["mcp"]`. In GUI apps that do not inherit your shell `PATH`, replace `umac` with the absolute path from `which umac` (for example `/opt/homebrew/bin/umac`).

### Claude Desktop

Config file: `~/Library/Application Support/Claude/claude_desktop_config.json` (or **Settings → Developer → Edit Config**).

```json
{
  "mcpServers": {
    "umac": {
      "command": "umac",
      "args": ["mcp"]
    }
  }
}
```

Without a global install:

```json
{
  "mcpServers": {
    "umac": {
      "command": "/opt/homebrew/bin/npx",
      "args": ["-y", "umac", "mcp"]
    }
  }
}
```

Fully quit and reopen Claude Desktop, then open **Connectors → Manage connectors**.

### Claude Code

```bash
# Project-local
claude mcp add --transport stdio umac -- umac mcp

# Available in all projects
claude mcp add --scope user --transport stdio umac -- umac mcp

# Without a global install
claude mcp add --transport stdio umac -- npx -y umac mcp
```

Or commit `.mcp.json` at the project root:

```json
{
  "mcpServers": {
    "umac": {
      "command": "umac",
      "args": ["mcp"]
    }
  }
}
```

Use `claude mcp list`, `claude mcp get umac` and `/mcp` inside Claude Code to check status and approve project servers.

### OpenCode

OpenCode V2 configures servers under `mcp.servers`. Use `opencode.jsonc` in the project (or `.opencode/opencode.jsonc`) or the global `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "umac": {
        "type": "local",
        "command": ["umac", "mcp"]
      }
    }
  }
}
```

Or from the CLI:

```bash
opencode mcp add umac -- umac mcp
opencode mcp add umac --global -- umac mcp
opencode mcp list
```

Use `/mcps` and `/reload` inside OpenCode. V2 uses `mcp.servers.<name>`, not the V1 shape with server names directly under `mcp`.

### Cursor

`.cursor/mcp.json` or `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "umac": {
      "command": "umac",
      "args": ["mcp"]
    }
  }
}
```

### VS Code

`.vscode/mcp.json` (note the `servers` key):

```json
{
  "servers": {
    "umac": {
      "type": "stdio",
      "command": "umac",
      "args": ["mcp"]
    }
  }
}
```

### Windsurf

`~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "umac": {
      "command": "umac",
      "args": ["mcp"]
    }
  }
}
```

### Other stdio clients

Use command `umac`, argument `mcp`, transport `stdio`. No URL, API key or OAuth is needed. `UMAC_MCP_COMMAND` can override the executable used internally when a tool runs.

## Options and safety

Add options to the `args` array after `"mcp"`:

```json
{ "command": "umac", "args": ["mcp", "--allow", "image,pdf,display,files"] }
```

| Option / variable | Effect |
| --- | --- |
| `--allow <plugins>` | Comma-separated plugin allowlist. |
| `--deny <plugins>` | Comma-separated plugin denylist. |
| `--allow-destructive` | Expose destructive tools (uninstall, remove, shutdown, trash, eject…). |
| `UMAC_MCP_ALLOW_DESTRUCTIVE=1` | Environment equivalent of `--allow-destructive`. |
| `UMAC_MCP_COMMAND` | Alternate executable for tool calls. |

Destructive commands and interactive commands are hidden by default. Tools inherit the macOS privacy permissions of the process that launches `umac mcp`; grant permissions to the client app or run `umac doctor` if a tool reports a permission error.

## Example requests

- “OCR this screenshot with `umac` and return the text boxes.”
- “Set the main display brightness to 60%.”
- “List my calendar events for the next five days.”
- “Check whether `localhost:443` is reachable with a one-second timeout.”

Raw protocol check:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
  | umac mcp
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Client cannot find `umac` | Use the absolute path from `which umac` in `command`. |
| Tool not listed | Check `--allow`/`--deny`; destructive tools require `--allow-destructive`. |
| Permission error | Grant the macOS permission to the terminal/client app or run `umac doctor`. |
| Claude Desktop shows no tools | Fully restart it and check `~/Library/Logs/Claude/mcp*.log`. |
| Claude Code connection issue | Run `claude mcp list` and `claude mcp get umac`; inspect `/mcp`. |
| OpenCode connection issue | Run `opencode mcp list` and verify `mcp.servers.umac`; check `~/.local/share/opencode/log/opencode.log`. |

## JSON schema

```bash
umac schema
umac schema --plugin image
umac image ocr --schema
umac display brightness --schema
```

## Shell completions

```bash
# zsh
umac completions zsh > ~/.zfunc/_umac
# ~/.zshrc: fpath+=~/.zfunc; autoload -Uz compinit && compinit

# bash
umac completions bash > ~/.local/share/bash-completion/completions/umac

# fish
umac completions fish > ~/.config/fish/completions/umac.fish
```

## Piping

Commands that read files accept `-` for stdin; text exports accept `-o -` for stdout:

```bash
cat screenshot.png | umac image ocr - --boxes
umac notes export --format md -o - | head
screencapture -x - | umac image info -
```

Streaming commands support `--ndjson`:

```bash
umac system monitor --watch --interval 1 --ndjson
umac system processes --watch --ndjson
```
