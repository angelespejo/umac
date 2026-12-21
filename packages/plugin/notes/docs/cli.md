---
title: CLI
description: "Create, read, move, rename and remove Apple Notes and folders."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Notes CLI

`@umac-js/notes` provides the `umac notes` command. Installing the package from npm also includes the standalone `umac-notes` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac notes --help
```

<!-- @umac:cli -->

## Notes

Folder paths are passed as multiple arguments, for example `umac notes open "Work" "Projects" "Ideas"`.

`list` supports `--from`, `--to` and `--query`; `export [name...] --format md|json -o <file|->` exports notes; `attachments <name>` lists note attachments.
