---
title: CLI
description: "Inspect Bluetooth status, manage devices and toggle Bluetooth power on macOS."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Bluetooth CLI

`@umac-js/bluetooth` provides the `umac bluetooth` command. Installing the package from npm also includes the standalone `umac-bluetooth` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac bluetooth --help
```

<!-- @umac:cli -->

## Notes

`list --connected` filters paired devices to those currently connected. `connect` and `disconnect` require `blueutil` (`brew install blueutil`); device names are resolved to MAC addresses from the paired device list.
