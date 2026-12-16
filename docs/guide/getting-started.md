---
title: Getting started
description: Install umac and run your first native macOS utilities.
order: 1
---

# Getting started

**umac** is a collection of terminal utilities and TypeScript libraries for macOS. All plugins are bundled into one CLI (`umac`), and each one is also distributed as an npm package under `@umac-js/*`.

## Requirements

- A Mac running a modern version of macOS.
- Specific commands have extra requirements documented in each plugin page:
  - `image remove-bg` requires macOS 14 (Sonoma) or later.
  - `image info --aesthetics` requires macOS 15 or later.
  - `image` analysis and `display` use native Apple frameworks (some are private/undocumented APIs and may change between macOS versions).

## Install the CLI

### Homebrew (recommended)

The complete CLI is available through the Homebrew tap:

```bash
brew tap angelespejo/umac
brew install umac
```

### npm / npx

```bash
npx umac --help

# or install globally
npm install -g umac
```

### Standalone binary

Every [GitHub release](https://github.com/angelespejo/umac/releases) includes a macOS binary. Download the one for your architecture, make it executable and move it to a directory in your `PATH`.

## Your first commands

```bash
# Check your environment and permissions
umac doctor

# See all available plugins
umac --help

# Inspect and describe an image
umac image info photo.jpg --describe

# Extract text from a screenshot
umac image ocr screenshot.png

# Control display brightness and keyboard backlight
umac display brightness 70
umac display keyboard off
```

Every plugin has its own help page:

```bash
umac image --help
umac display --help
```

Add `--json` to any command to get machine-readable output.

## Next steps

- [Installation options](/guide/installation)
- [CLI or library?](/guide/cli-vs-library)
- [Using umac as a library](/guide/using-as-library)
- [Browse all plugins](/plugins/)
