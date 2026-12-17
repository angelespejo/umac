---
title: CLI
description: "Check, enable, disable or toggle Spotlight indexing for a path."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Spotlight CLI

`@umac-js/spotlight` provides the `umac spotlight` command. Installing the package from npm also includes the standalone `umac-spotlight` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac spotlight --help
```

<!-- @umac:cli -->

## Notes

The optional path argument defaults to `/`. Use `--enable`, `--disable` or `--toggle`; without flags it reports the status.
