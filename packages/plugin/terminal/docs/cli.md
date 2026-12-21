---
title: CLI
description: "Open Terminal and manage your login shell."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Terminal CLI

`@umac-js/terminal` provides the `umac terminal` command. Installing the package from npm also includes the standalone `umac-terminal` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac terminal --help
```

<!-- @umac:cli -->

## Notes

Use `shell list`, `shell current` and `shell change [shell]`. The `open` command opens Terminal.app.

Use `profiles` to list Terminal profiles, `run <command> [--window|--tab] [--profile <name>]` to launch commands and `split` to split the current pane.
