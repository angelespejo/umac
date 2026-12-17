---
title: CLI
description: "Diagnose the umac environment, tools and macOS permissions."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Doctor CLI

`@umac-js/doctor` provides the `umac doctor` command. Installing the package from npm also includes the standalone `umac-doctor` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac doctor --help
```

<!-- @umac:cli -->

## Notes

Use `--only <group>` with `environment`, `permissions`, `security` or `umac`. In CI use `--json`.
