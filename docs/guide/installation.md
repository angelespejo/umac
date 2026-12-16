---
title: Installation
description: All the ways to install umac and its plugins.
order: 2
---

# Installation

umac can be used as a complete CLI (Homebrew, npm or standalone binary), as individual standalone plugin binaries, or as TypeScript libraries.

## CLI with Homebrew

The recommended way to install the full `umac` CLI on macOS is the Homebrew tap:

```bash
brew tap angelespejo/umac
brew install umac
```

This installs the `umac` executable with every plugin included (`umac image`, `umac display`, `umac notes`, etc.).

## CLI with npm

```bash
# Run without installing
npx umac --help

# Or install globally
npm install -g umac

# Or as a project dependency
npm install umac
```

## Standalone binary

Prebuilt macOS binaries are attached to each [GitHub release](https://github.com/angelespejo/umac/releases). Example:

```bash
chmod +x umac-macos-arm64
sudo mv umac-macos-arm64 /usr/local/bin/umac
umac --help
```

## Plugin packages and libraries

Each plugin is published independently as `@umac-js/<plugin>`:

```bash
npm install @umac-js/image
npm install @umac-js/display
npm install @umac-js/appearance
```

Installing a plugin package gives you:

- Its **TypeScript/JavaScript library** API (when the plugin exports classes).
- A **standalone binary** named `umac-<plugin>` (for example `umac-image` or `umac-display`).

```bash
npx -p @umac-js/image umac-image --help
```

## Shared utilities

If you are building your own plugin or CLI with umac primitives:

```bash
npm install @umac-js/utils
```

See the [utils documentation](/utils/) for the full API.

## Permissions

Some plugins interact with apps that require macOS permissions (Accessibility, Automation, Screen Recording, Full Disk Access, etc.). Run:

```bash
umac doctor
```

to check which permissions or tools are missing. Use `umac doctor --fix` to open the relevant System Settings panes.

## Updating

```bash
brew update && brew upgrade umac
# or
npm update -g umac
```
