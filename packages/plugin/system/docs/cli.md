---
title: CLI
description: "System power, updates, info, sleep, temperatures and battery utilities."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# System CLI

`@umac-js/system` provides the `umac system` command. Installing the package from npm also includes the standalone `umac-system` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac system --help
```

<!-- @umac:cli -->

## Notes

Use `info`, `power`, `temp`, `hardware`, `sleep`, `update` and `version` commands. Many commands support JSON output.

Additional commands: `uptime` (uptime, boot time, load average) and `keep-awake` (caffeinate wrapper with `--duration`, `--pid`, `--display`, `--background`, `--status`). `monitor` and `processes` support `--ndjson` streaming with `--watch`.
