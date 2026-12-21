---
title: CLI
description: "Control display brightness and keyboard backlight brightness on macOS."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Display CLI

`@umac-js/display` provides the `umac display` command. Installing the package from npm also includes the standalone `umac-display` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac display --help
```

<!-- @umac:cli -->

## Notes

Values are percentages from 0 to 100. Use `on`/`off` for the keyboard backlight. Methods are applied to the main display and all backlit keyboards by default; use `--display <index>` or `--id <keyboardId>` to target a specific one.

Additional commands: `nightshift` (read/change Night Shift warmth), `true-tone` (on/off), `arrange` (display coordinates, requires the Swift toolchain from Xcode command line tools) and `schedule` (`set <HH:MM> <percent> --label`, `list`, `remove`) to change brightness automatically with LaunchAgents.
