---
title: CLI
description: "List, focus, move, resize, minimize, maximize and tile macOS windows."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Window CLI

`@umac-js/window` provides the `umac window` command. Installing the package from npm also includes the standalone `umac-window` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac window --help
```

<!-- @umac:cli -->

## Notes

All window actions use System Events and require Accessibility permission. Grant access to your terminal in **System Settings > Privacy & Security > Accessibility**. Use `--title <title>` to target a specific window instead of the front window.
