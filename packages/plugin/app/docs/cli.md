---
title: CLI
description: "Install, search, list and close macOS applications with Homebrew integration."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# App CLI

`@umac-js/app` provides the `umac app` command. Installing the package from npm also includes the standalone `umac-app` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac app --help
```

<!-- @umac:cli -->

## Notes

Use `umac app close --ask` to pick running apps interactively, or `umac app close "*"` to close all apps.
