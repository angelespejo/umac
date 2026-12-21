---
title: Library
description: "TypeScript API for @umac-js/launch."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Launch library

## Installation

```bash
npm install @umac-js/launch
# or
pnpm add @umac-js/launch
```

```ts
import { Launch } from '@umac-js/launch'

const launch = new Launch()

const agents = await launch.list( 'user' )
const details = await launch.info( 'com.example.agent' )
const status = await launch.status( 'com.example.agent' )

await launch.load( 'com.example.agent' )
await launch.start( 'com.example.agent' )
const logs = await launch.logs( 'com.example.agent', 50 )
await launch.stop( 'com.example.agent' )
await launch.unload( 'com.example.agent' )
```

## Methods

- `list(scope?)`: scan `user` (default), `system` or `all` plist locations and merge with `launchctl list`.
- `info(identifier)`: parsed plist details and path for a label or plist path.
- `status(identifier)`: loaded state, PID and last exit code.
- `load(identifier)`: `launchctl bootstrap` with fallback to `launchctl load -w`.
- `unload(identifier)`: `launchctl bootout` with fallback to `launchctl unload -w`.
- `start(identifier)`: `launchctl kickstart -k`.
- `stop(identifier)`: `launchctl kill SIGTERM`.
- `logs(identifier, lines?)`: tail StandardOutPath and StandardErrorPath.

## Types

`LaunchAgent`, `LaunchStatus`, `LaunchActionResult`, `LaunchLogs`, `LaunchLog`, `LaunchScope`, `LaunchScopeName`, `LaunchAction`, `CalendarInterval`, `LaunchctlEntry` and `LaunchctlMap` are exported from the package.

## Related

- [CLI reference](/plugins/launch/cli)
- [Plugin overview](/plugins/launch/)
