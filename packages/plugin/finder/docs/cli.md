---
title: CLI
description: "Reload or close Finder and toggle dotfiles visibility."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Finder CLI

`@umac-js/finder` provides the `umac finder` command. Installing the package from npm also includes the standalone `umac-finder` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac finder --help
```

<!-- @umac:cli -->

## Notes

Use `dotfiles --toggle`, `--enable` or `--disable`; without flags it prints the current status.

Use `reveal <path>`, `trash <path...>`, `tags <path> [tags...]`, `active-window` and `size <path>`.
