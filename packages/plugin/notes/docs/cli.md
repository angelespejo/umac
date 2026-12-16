---
title: CLI
description: "Create, read, move, rename and remove Apple Notes and folders."
order: 2
---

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
