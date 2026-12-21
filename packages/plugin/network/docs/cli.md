---
title: CLI
description: "Offline macOS network info, DNS, proxy, ping and port utilities."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Network CLI

`@umac-js/network` provides the `umac network` command. Installing the package from npm also includes the standalone `umac-network` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac network --help
```

<!-- @umac:cli -->

## Notes

All commands work offline against the local system; there is no public-IP lookup. When `--service` is omitted, DNS and proxy commands use the first enabled network service reported by `networksetup`. Passing `empty` to `dns` (or using `--clear`) writes the special `Empty` value to clear servers.
