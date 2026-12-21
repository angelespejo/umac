---
title: CLI
description: "Inspect, convert, trim and extract media from videos on macOS."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Video CLI

`@umac-js/video` provides the `umac video` command. Installing the package from npm also includes the standalone `umac-video` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac video --help
```

<!-- @umac:cli -->

## Notes

When no output path is provided, files are written next to the input with a suffix (`*.converted`, `*.trimmed`, `*-thumbnail.jpg` or `*.gif`). Use the exact `Preset...` names accepted by `avconvert` or convenient aliases such as `highest`, `1280x720`, `960x540` or `apple-m4v-720p`.
