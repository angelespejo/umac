---
title: CLI
description: "Inspect, tag, trash, compress and find duplicate files on macOS."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Files CLI

`@umac-js/files` provides the `umac files` command. Installing the package from npm also includes the standalone `umac-files` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac files --help
```

<!-- @umac:cli -->

## Notes

Paths support `~` expansion. `trash` moves items to the Trash instead of deleting them permanently. `compress` uses `ditto` for a single path and `zip` for multiple paths; `uncompress` uses `ditto` for ZIP archives and `tar` for other formats. `duplicates` skips files with unique sizes and hashes only size groups with more than one file.
