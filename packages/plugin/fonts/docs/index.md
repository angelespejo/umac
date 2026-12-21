---
title: Fonts
description: "List, search, inspect, install and uninstall macOS fonts."
order: 23
pageClass: plugin-page
---

![umac banner](/banner.png)

# Fonts

`@umac-js/fonts` scans the standard macOS font directories, searches installed fonts, inspects font file metadata and manages fonts installed in `~/Library/Fonts`.

## Features

- List fonts in user, local, system and network font directories.
- Search fonts by name or path.
- Inspect font file metadata and Spotlight font names.
- Install font files into `~/Library/Fonts`.
- Uninstall user fonts by name.
- Show the user font directory path.

## Requirements

- macOS.
- Font scanning reads `~/Library/Fonts`, `/Library/Fonts`, `/System/Library/Fonts` and `/Network/Library/Fonts` recursively for `.ttf`, `.otf`, `.ttc` and `.dfont` files.
- `info` uses Spotlight metadata (`mdls`) when available and falls back to file metadata.

## Documentation

- [CLI reference](/plugins/fonts/cli)
- [Library reference](/plugins/fonts/library)
