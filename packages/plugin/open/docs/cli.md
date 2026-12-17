---
title: CLI
description: "Open files, folders and URLs in Finder, a browser or a specific macOS app."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Open CLI

`@umac-js/open` provides the `umac open` command. Installing the package from npm also includes the standalone `umac-open` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac open --help
```

<!-- @umac:cli -->

## Notes

If no app flag is provided the path opens in Finder. Flags correspond to app names, e.g. `--chrome`, `--text-edit`, `--browser-default`.
