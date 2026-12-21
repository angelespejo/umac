---
title: CLI
description: "List, search, inspect, install and uninstall macOS fonts."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Fonts CLI

`@umac-js/fonts` provides the `umac fonts` command. Installing the package from npm also includes the standalone `umac-fonts` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac fonts --help
```

<!-- @umac:cli -->

## Notes

Supported font extensions are `.ttf`, `.otf`, `.ttc` and `.dfont`. `install` copies files into `~/Library/Fonts`, overwriting a font with the same file name. `uninstall` matches by file name or font name (file name without extension) inside `~/Library/Fonts`.
