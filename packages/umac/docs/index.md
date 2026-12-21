---
title: umac CLI
description: The umbrella command that groups every umac plugin.
order: 1
---

# umac CLI

![umac CLI preview](/preview-not.gif)

`umac` is the main command-line interface. It bundles every plugin into one executable with a consistent syntax:

```bash
umac <plugin> <command> [arguments] [flags]
```

## Installation

### Homebrew (recommended)

```bash
brew tap angelespejo/umac
brew install umac
```

### npm / npx

```bash
npm install -g umac
# or
npx umac --help
```

### Standalone binary

Download the macOS binary from the [GitHub releases](https://github.com/angelespejo/umac/releases), make it executable and add it to your `PATH`.

## Quick start

```bash
# Diagnose environment and permissions
umac doctor

# Analyze an image
umac image info photo.jpg --describe
umac image ocr screenshot.png

# Display and keyboard backlight
umac display brightness 70
umac display keyboard off

# Open a file in a specific app
umac open ./report.pdf --preview
```

## Global flags

Every command accepts the common flags below:

| Flag | Description |
| --- | --- |
| `-h, --help` | Show help for `umac` or a specific plugin/command |
| `-v, --version` | Show the installed version |
| `--json` | Output machine-readable JSON only |
| `-q, --quiet` | Hide informational logs |
| `-y, --yes` | Skip confirmation prompts |
| `--no-color` | Disable ANSI colors |
| `--debug` | Print debug information |
| `--schema` | Print the JSON schema for the current plugin/command |

## Built-in commands

- `umac schema [--plugin <name>]` — machine-readable catalog of plugins and commands.
- `umac completions zsh|bash|fish` — shell completion scripts.
- `umac mcp` — local MCP server over stdio for AI agents. See [MCP, schema & completions](/cli/mcp).

## Environment variables

- `UMAC_MCP_ALLOW_DESTRUCTIVE=1` — expose destructive commands in MCP.
- `UMAC_MCP_COMMAND` — override the executable used by the MCP server to run tools.

## Plugins

Each plugin has its own command, alias (when available) and documentation page:

- [All plugins](/plugins/)
- [CLI reference](/cli/cli)
- [Library usage](/cli/library)

## Documentation

- [Installation guide](/guide/installation)
- [CLI vs library](/guide/cli-vs-library)
- [Using umac as a library](/guide/using-as-library)
