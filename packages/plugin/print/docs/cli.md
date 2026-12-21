---
title: CLI
description: "List printers, submit print jobs, check status and cancel jobs with CUPS."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Print CLI

`@umac-js/print` provides the `umac print` command. Installing the package from npm also includes the standalone `umac-print` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac print --help
```

<!-- @umac:cli -->

## Notes

`print` passes `--printer` as `-d`, `--copies` as `-n`, `--landscape` as `-o landscape` and `--duplex` as `-o sides=two-sided-long-edge` to `lp`. Use `cancel all` to clear the queue. Jobs and printer lists are parsed from `lpstat` text output.
