---
title: CLI
description: "Notifications, dialogs, alerts, speech, prompts, clipboard, keyboard, screen capture and Siri."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Interacting CLI

`@umac-js/interacting` provides the `umac interacting` command. Installing the package from npm also includes the standalone `umac-interacting` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac interacting --help
```

<!-- @umac:cli -->

## Notes

Some commands require macOS permissions. Run `umac doctor --only permissions` to inspect them.

The `clipboard` command now supports `info`, `image [output]`, `copy-image <path>`, `history` (`--clear`, `--pick <index>`, `--limit`) and `record`; `dictation` reports, toggles and triggers macOS dictation.
