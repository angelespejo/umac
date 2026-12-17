---
title: CLI
description: "List, run and open Apple Shortcuts from the command line."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Shortcuts CLI

`@umac-js/shortcuts` provides the `umac shortcuts` command. Installing the package from npm also includes the standalone `umac-shortcuts` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac shortcuts --help
```

<!-- @umac:cli -->

## Notes

Use `list --folder "Name"` to filter by folder, `--folders` to list folders and `--identifiers` to show IDs.
