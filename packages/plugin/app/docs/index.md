---
title: App
description: "Install, search, list and close macOS applications with Homebrew integration."
order: 1
pageClass: plugin-page
---

![umac banner](/banner.png)

# App

`@umac-js/app` manages macOS applications from the terminal: install, uninstall and search apps through Homebrew, list installed applications, force-close apps by name or pattern and toggle unidentified app permissions.

## Features

- Install, uninstall and search applications with Homebrew (installs Homebrew automatically if missing).
- List installed apps and close them by name, wildcard pattern or interactively.
- Open a picker dialog to choose which running apps to close with `--ask`.
- Manage the "Allow applications from anywhere" (unidentified apps) setting.

## Requirements

- macOS.
- Homebrew for install/uninstall/search commands.
- Accessibility permissions may be required to close apps via System Events.

## Documentation

- [CLI reference](/plugins/app/cli)
- [Library reference](/plugins/app/library)
