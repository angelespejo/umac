---
title: Launch
description: "Inspect and control macOS launchd agents and daemons."
order: 22
pageClass: plugin-page
---

![umac banner](/banner.png)

# Launch

`@umac-js/launch` works with macOS launchd jobs: scan LaunchAgents and LaunchDaemons plists, combine them with `launchctl list`, inspect details and status, load, unload, start, stop and read logs.

## Features

- List user, system or all launch agents and daemons with loaded state, PID and last exit code.
- Parse plist XML fields: Label, ProgramArguments, RunAtLoad, StartInterval, StartCalendarInterval and log paths.
- Show job details, status and plist path.
- Load/unload jobs with `launchctl bootstrap`/`bootout` and `load -w`/`unload -w` fallback.
- Start/stop loaded jobs with `launchctl kickstart`/`kill`.
- Read the last lines of StandardOutPath and StandardErrorPath logs.

## Requirements

- macOS.
- For system LaunchDaemons, administrator privileges (`sudo`) may be required.

## Documentation

- [CLI reference](/plugins/launch/cli)
- [Library reference](/plugins/launch/library)
