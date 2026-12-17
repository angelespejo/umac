---
title: CLI
description: "Inspect disks, partitions and disk space, and eject volumes."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Disk CLI

`@umac-js/disk` provides the `umac disk` command. Installing the package from npm also includes the standalone `umac-disk` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac disk --help
```

<!-- @umac:cli -->

## Notes

Use `--res=json` or `--json` for machine-readable output.
