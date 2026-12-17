---
title: Doctor
description: "Diagnose the umac environment, tools and macOS permissions."
order: 7
pageClass: plugin-page
---

![umac banner](/banner.png)

# Doctor

`@umac-js/doctor` checks that your Mac is ready for umac: platform, available tools, macOS permissions, security settings and umac configuration. Failed checks can open the relevant System Settings panes.

## Features

- Check environment, permissions, security and umac configuration groups.
- Human-readable report with hints for failed checks.
- JSON output for CI pipelines.
- Open System Settings panes directly for failing checks with `--fix`.

## Requirements

- macOS.

## Documentation

- [CLI reference](/plugins/doctor/cli)
- [Library reference](/plugins/doctor/library)
