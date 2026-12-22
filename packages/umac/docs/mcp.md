---
title: MCP, schema & completions
description: Connect umac to Claude, OpenCode, Cursor, VS Code and other MCP clients, plus JSON schemas and shell completions.
order: 4
---

# MCP, schema & completions

umac exposes its command surface in machine-readable form so AI clients, editors and scripts can discover and call it without scraping help text.

The MCP server is local, offline and runs over **stdio**. It does not open a port or call external services. Clients start it as a child process and communicate with JSON-RPC 2.0.

## Requirements

- macOS.
- `umac` installed and available in `PATH` (`brew install umac`, `npm install -g umac`, or a standalone binary).
- An MCP-compatible client. Supported transports in umac: **stdio** only.

Verify the CLI first:

```bash
umac --version
umac mcp
```

`umac mcp` waits for JSON-RPC on stdin; press `Ctrl+C` to exit when running it manually.

## What the MCP server exposes

Every non-interactive command is exposed as a tool. The tool name combines the plugin and command path, for example:

| Tool | CLI equivalent |
| --- | --- |
| `umac_image_ocr` | `umac image ocr` |
| `umac_image_enhance` | `umac image enhance` |
| `umac_display_brightness` | `umac display brightness` |
| `umac_files_tags` | `umac files tags` |
| `umac_notes_export` | `umac notes export` |
| `umac_calendar_upcoming` | `umac calendar upcoming` |
| `umac_window_tile` | `umac window tile` |
| `umac_network_port` | `umac network port` |

Every tool call is translated to a local `umac ... --json` invocation. The result contains a readable text block and, when available, parsed JSON in `structuredContent`. Tool descriptions, arguments and option names come from the same schema printed by `umac schema`.

Resources are also available:

- `umac://schema/catalog` — full catalog of plugins and commands.
- `umac://schema/<plugin>` — schema for one plugin, for example `umac://schema/image`.

Interactive commands that open dialogs or prompts are never exposed through MCP.

## Claude Desktop

Claude Desktop on macOS reads its MCP configuration from:

```text
~/Library/Application Support/Claude/claude_desktop_config.json
```

Open **Claude → Settings → Developer → Edit Config** (or create the file manually), then add:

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

GUI applications may not inherit your shell `PATH`. If `umac` is installed with Homebrew and Claude cannot find it, use the absolute path:

```bash
which umac
# example: /opt/homebrew/bin/umac
```

```json
{
  "mcpServers": {
    "umac": {
      "command": "/opt/homebrew/bin/umac",
      "args": ["mcp"]
    }
  }
}
```

You can also run it without a global install using the full path to `npx`:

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

After editing the file, **fully quit and reopen Claude Desktop**. Then open **Connectors → Manage connectors** to confirm `umac` is connected and its tools are listed.

### Restricted Claude Desktop example

Expose only selected plugins, or allow destructive commands explicitly:

```json
{
  "mcpServers": {
    "umac": {
      "command": "/opt/homebrew/bin/umac",
      "args": ["mcp", "--allow", "image,pdf,display,files"]
    }
  }
}
```

```json
{
  "mcpServers": {
    "umac": {
      "command": "/opt/homebrew/bin/umac",
      "args": ["mcp", "--allow-destructive"],
      "env": {
        "UMAC_MCP_ALLOW_DESTRUCTIVE": "1"
      }
    }
  }
}
```

## Claude Code

Claude Code can register the local stdio server with the `claude mcp add` command:

```bash
# Project-local scope (default)
claude mcp add --transport stdio umac -- umac mcp

# Available in every project
claude mcp add --scope user --transport stdio umac -- umac mcp

# Without installing umac globally
claude mcp add --transport stdio umac -- npx -y umac mcp

# With an allowlist of plugins
claude mcp add --transport stdio umac -- umac mcp --allow image,pdf,display
```

Everything after `--` is passed to the server untouched, so flags such as `--allow` and `--allow-destructive` go after the command.

You can also commit a project configuration in `.mcp.json` at the repository root:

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

Claude Code asks for approval of project-scoped `.mcp.json` servers the first time you open the project. Use `claude mcp list` and `claude mcp get umac` to check status, or `/mcp` inside Claude Code to inspect connected tools and approve project servers.

## OpenCode

OpenCode **V2** configures MCP servers under `mcp.servers`. Project configuration lives in `opencode.jsonc` or `.opencode/opencode.jsonc`; global configuration lives in `~/.config/opencode/opencode.jsonc` (or `$XDG_CONFIG_HOME/opencode/opencode.jsonc`).

Add a local stdio server in your OpenCode config:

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

Or add it from the CLI:

```bash
# Project-local
opencode mcp add umac -- umac mcp

# Global (~/.config/opencode/opencode.jsonc)
opencode mcp add umac --global -- umac mcp

# Check connection state
opencode mcp list
```

OpenCode reloads MCP configuration when the file changes; inside OpenCode you can use `/mcps` to inspect connected servers and `/reload` to force a reload.

Restrict the exposed plugins and point to an absolute binary if OpenCode is launched with a minimal `PATH`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "umac": {
        "type": "local",
        "command": ["/opt/homebrew/bin/umac", "mcp", "--allow", "image,pdf,display"],
        "timeout": {
          "execution": 300000
        }
      }
    }
  }
}
```

OpenCode V2 uses `mcp.servers.<name>`, not the old V1 shape where the server name sat directly under `mcp`. Tools are named using the server and tool name, and with Code Mode enabled they are available under the `umac` server group.

If OpenCode shows the server as disabled or not connected, check `opencode mcp list` and inspect `~/.local/share/opencode/log/opencode.log` (use `OPENCODE_LOG_LEVEL=DEBUG` for one run when needed).

## Other MCP clients

Most stdio clients accept the same `mcpServers` shape. Use `umac` with the single argument `mcp`.

### Cursor

Project `.cursor/mcp.json` or global `~/.cursor/mcp.json`:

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

### VS Code (GitHub Copilot Chat)

Project `.vscode/mcp.json` uses the `servers` key:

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

### Generic stdio client

Any client that can launch a command and speak MCP over stdio needs:

- Command: `umac` (or the absolute path returned by `which umac`).
- Arguments: `mcp` plus any options below.
- Transport: `stdio`.
- No URL, headers, API key or OAuth.

For clients that support environment variables, `UMAC_MCP_COMMAND` can point to a different executable used internally when a tool is invoked.

## Options and safety

| Option / variable | Effect |
| --- | --- |
| `umac mcp` | Expose all non-destructive, non-interactive tools. |
| `--allow <plugins>` | Comma-separated allowlist, e.g. `--allow image,pdf,display`. |
| `--deny <plugins>` | Comma-separated denylist, e.g. `--deny system,app,disk`. |
| `--allow-destructive` | Also expose destructive tools such as uninstall, remove, shutdown, trash and eject. |
| `UMAC_MCP_ALLOW_DESTRUCTIVE=1` | Environment equivalent of `--allow-destructive`. |
| `UMAC_MCP_COMMAND=/path/to/umac` | Override the executable spawned for each tool call. |
| `umac mcp --allow image,pdf` | Only 24 tools are exposed for those two plugins with the default safe set. |

Safety defaults:

- Destructive commands are **hidden** from `tools/list` unless explicitly enabled.
- Interactive dialogs, prompts and selectors are never exposed.
- MCP inherits the macOS privacy permissions of the process that launches `umac` (Automation, Accessibility, Screen Recording, Full Disk Access, Speech Recognition, etc.). If a tool fails with a permission error, grant the permission to the terminal or client app running the server, or run `umac doctor`.
- Each tool call has a timeout and returns stdout JSON as `structuredContent`; failed commands return `isError: true` with the CLI error text.

## Trying the tools

Example prompts in an MCP client:

- “Use umac to OCR this screenshot and return the bounding boxes.”
- “Check which displays are connected and set the main brightness to 60%.”
- “Export my notes titled Roadmap as Markdown.”
- “List the next five calendar events this week.”
- “Find all files tagged Work in ~/Documents.”
- “Check whether localhost port 443 is reachable with a one second timeout.”

You can inspect the raw protocol without an AI client:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
  | umac mcp
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Client cannot find `umac` | GUI apps often have a different `PATH`. Run `which umac` and use the absolute path in `command`, for example `/opt/homebrew/bin/umac`. |
| Tool not listed | Check `--allow`/`--deny` filters; destructive tools require `--allow-destructive`. Interactive commands are intentionally omitted. |
| Permission error from a tool | Run `umac doctor` and grant the required macOS permission to the terminal or client application. |
| `Unknown tool` | Refresh the client’s tool list after changing plugin filters; tool names use `<plugin>_<command>`. |
| Claude Desktop does not show tools | Fully quit and reopen Claude Desktop, validate the JSON, and inspect `~/Library/Logs/Claude/mcp*.log`. |
| Claude Code shows a server issue | Run `claude mcp list` and `claude mcp get umac`, then `/mcp` inside Claude Code. |
| OpenCode does not connect | Run `opencode mcp list`, confirm the config uses V2 `mcp.servers.umac`, and check the OpenCode logs. |
| Tool result is empty or truncated | The command failed or returned no stdout; try the equivalent `umac ... --json` directly in a terminal. |

## JSON schema

```bash
# Full catalog of every plugin, command, flag and argument
umac schema

# Schema for one plugin
umac schema --plugin image

# Schema for a single command, from its own CLI
umac image ocr --schema
umac display brightness --schema
```

## Shell completions

```bash
# zsh
umac completions zsh > ~/.zfunc/_umac
# add to ~/.zshrc: fpath+=~/.zfunc; autoload -Uz compinit && compinit

# bash
umac completions bash > ~/.local/share/bash-completion/completions/umac

# fish
umac completions fish > ~/.config/fish/completions/umac.fish
```

## Piping

Commands that read files accept `-` to read from stdin, and text exports accept `-o -` to write to stdout:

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
