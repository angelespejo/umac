---
title: CLI
description: "List, create, complete, search and remove Apple Reminders."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Reminders CLI

`@umac-js/reminders` provides the `umac reminders` command. Installing the package from npm also includes the standalone `umac-reminders` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac reminders --help
```

<!-- @umac:cli -->

## Notes

- `list` defaults to pending reminders. Use `--all`, `--completed` or `--pending` to choose.
- Dates use local time and accept `YYYY-MM-DD` or `"YYYY-MM-DD HH:mm"`.
- `remove` is destructive.
- Use `--json` on any command for clean machine-readable output with ISO dates.
