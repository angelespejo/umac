---
title: CLI
description: "Open, inspect and clean macOS cache directories."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Cache CLI

`@umac-js/cache` provides the `umac cache` command. Installing the package from npm also includes the standalone `umac-cache` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac cache --help
```

<!-- @umac:cli -->

## Notes

Use `--yes` with `rm --all` in scripts to skip confirmation. Interactive removal is available when no names are provided.
