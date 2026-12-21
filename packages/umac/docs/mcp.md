---
title: MCP, schema & completions
description: Use umac from AI agents through MCP, JSON schemas and shell completions.
order: 4
---

# MCP, schema & completions

umac exposes its command surface in machine-readable form so scripts, editors and AI agents can discover and call it without scraping help text.

## MCP server

Start the local Model Context Protocol server over stdio:

```bash
umac mcp
```

Example client configuration (`claude_desktop_config.json`, Cursor, OpenCode, etc.):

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

Every non-interactive command is exposed as a tool (for example `umac_image_ocr`, `umac_display_brightness`, `umac_files_tags`). Tool arguments map to CLI positionals and flags, and every call is executed with `--json` so the client receives structured output in `structuredContent`.

Safety defaults:

- Destructive commands (`uninstall`, `remove`, `shutdown`, `trash`, `eject`, …) are hidden unless you pass `--allow-destructive` or set `UMAC_MCP_ALLOW_DESTRUCTIVE=1`.
- Interactive prompts and dialogs are never exposed.
- Filter plugins with `umac mcp --allow image,pdf,display` or `umac mcp --deny system`.
- Commands that need macOS privacy permissions inherit the permissions of the terminal or binary running `umac mcp`.

The server also exposes resources under `umac://schema/catalog` and `umac://schema/<plugin>`.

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
