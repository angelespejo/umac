---
title: CLI
description: "List calendars and events, create and remove Apple Calendar events."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Calendar CLI

`@umac-js/calendar` provides the `umac calendar` command. Installing the package from npm also includes the standalone `umac-calendar` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac calendar --help
```

<!-- @umac:cli -->

## Notes

- Dates use local time and accept `YYYY-MM-DD` or `"YYYY-MM-DD HH:mm"`.
- `list` defaults to today through 7 days ahead.
- `remove` is destructive and matches the exact event title.
- Use `--json` on any command for clean machine-readable output with ISO dates.
