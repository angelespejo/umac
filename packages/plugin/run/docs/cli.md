---
title: CLI
description: "Execute scripts and inline code with JXA, Node.js, osascript, Python or Bash."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Run CLI

`@umac-js/run` provides the `umac run` command. Installing the package from npm also includes the standalone `umac-run` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac run --help
```

<!-- @umac:cli -->

## Notes

Use `-i, --input <code-or-file>` to pass code or a path. Select the runtime with the command: `jxa`, `node`/`js`/`ts`, `osascript`, `python` or `bash`.
