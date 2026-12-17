---
title: Cache
description: "Open, inspect and clean macOS cache directories."
order: 3
pageClass: plugin-page
---

![umac banner](/banner.png)

# Cache

`@umac-js/cache` helps you free disk space by listing cache entries by size, opening the cache directory in Finder, removing specific or all cache entries and flushing the DNS cache.

## Features

- List cache entries sorted by size.
- Open the user cache directory in Finder.
- Remove one, several or all cache entries with confirmation.
- Flush the system DNS cache (`dns`).

## Requirements

- macOS.
- `dns` command requires `sudo` to restart the mDNSResponder service.

## Documentation

- [CLI reference](/plugins/cache/cli)
- [Library reference](/plugins/cache/library)
