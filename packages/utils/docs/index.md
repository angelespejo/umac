---
title: Utils
description: Shared low-level helpers for building macOS CLIs and umac plugins.
order: 1
---

# @umac-js/utils

Shared TypeScript helpers used by every umac plugin and exported as a standalone library for building your own macOS tools.

## Features

- **Argument parsing**: `Argv` with long/short flags, boolean clusters, `--no-` flags and positional values.
- **Command framework**: `UmacCommand` with help output, versioning, JSON mode, colors and error handling.
- **Process utilities**: safe binary execution with `run`, `runOk`, `sh`, interactive processes and command existence checks.
- **Apple automation**: `runJXA`, `runJXACode`, `runAppleScript`, `runOsaScript` helpers.
- **Filesystem & system helpers**: path resolution, `~/` expansion, file/directory checks, `ensureDir`, temp helpers, byte formatting and shell utilities.
- **Output & styling**: `infoStyle`, `successStyle`, `warnStyle`, `errorStyle`, colors, `createIO` and prompts.
- **String helpers**: `capitalize`, `indent`, `joinUrl`, `getStringType`, matchers and more.

## Installation

```bash
npm install @umac-js/utils
# or
pnpm add @umac-js/utils
```

## Requirements

- macOS for the Apple automation helpers.
- Node.js >= 20.

## Documentation

- [Library reference](/utils/library)
- [Contributing](/guide/contributing)
