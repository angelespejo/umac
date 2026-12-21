---
title: CLI
description: "Transcribe audio and video and synthesize speech with native macOS frameworks."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Speech CLI

`@umac-js/speech` provides the `umac speech` command. Installing the package from npm also includes the standalone `umac-speech` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac speech --help
```

<!-- @umac:cli -->

## Notes

Speech recognition requires authorizing your terminal in System Settings > Privacy & Security > Speech Recognition. Use `--language` with a BCP-47 tag (such as `en-US`) and `--on-device` when a local-only transcription is required. `speak` uses the built-in `say` command and waits until speech finishes.
