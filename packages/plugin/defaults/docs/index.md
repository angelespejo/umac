---
title: Defaults
description: "Read, write, delete, list, export and import macOS defaults preferences."
order: 22
pageClass: plugin-page
---

![umac banner](/banner.png)

# Defaults

`@umac-js/defaults` wraps the macOS `defaults` command to read and modify application preferences. It supports typed writes, domain deletion, domain listing and plist export/import, with parsed values in JSON mode.

## Features

- Read a defaults domain or a single key.
- Write string, integer, float and boolean values with type inference.
- Delete a key or an entire defaults domain.
- List known defaults domains.
- Export a domain as an XML plist or to a file.
- Import a plist file into a domain.

## Requirements

- macOS.

## Documentation

- [CLI reference](/plugins/defaults/cli)
- [Library reference](/plugins/defaults/library)
