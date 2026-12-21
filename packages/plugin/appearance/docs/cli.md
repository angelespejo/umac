---
title: CLI
description: "Control macOS dark mode and accent/highlight colors."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Appearance CLI

`@umac-js/appearance` provides the `umac appearance` command. Installing the package from npm also includes the standalone `umac-appearance` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac appearance --help
```

<!-- @umac:cli -->

## Notes

Colors accept one of the color flags (`--red`, `--blue`, `--green`, ...). Add `--reload` to restart Finder.

Schedule dark mode with `dark-mode --from 22:00 --to 07:00` (remove with `--unschedule`) and manage wallpapers with `wallpaper [path|dynamic|list|current]`. Accent and highlight colors remain available under `color`.
