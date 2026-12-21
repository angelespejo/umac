---
title: CLI
description: "Inspect and control macOS launchd agents and daemons."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Launch CLI

`@umac-js/launch` provides the `umac launch` command. Installing the package from npm also includes the standalone `umac-launch` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac launch --help
```

<!-- @umac:cli -->

## Notes

- `list` scans `~/Library/LaunchAgents` by default. Use `--system` or `--all` for `/Library/LaunchAgents` and `/Library/LaunchDaemons`.
- `unload` and `stop` affect running jobs; system daemons may require `sudo` privileges.
- Use `--json` on any command for clean machine-readable output.
