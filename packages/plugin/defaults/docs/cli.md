---
title: CLI
description: "Read, write, delete, list, export and import macOS defaults preferences."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Defaults CLI

`@umac-js/defaults` provides the `umac defaults` command. Installing the package from npm also includes the standalone `umac-defaults` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac defaults --help
```

<!-- @umac:cli -->

## Notes

Use `--type string|int|float|bool` to force the value type when writing. Without `--type`, booleans (`true`, `false`, `yes`, `no`, `on`, `off`), integers and floats are inferred automatically and everything else is stored as a string. Use `--json` to receive parsed values when the type is known.
