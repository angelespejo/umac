---
title: Library
description: "TypeScript API for @umac-js/system."
order: 3
---

# System library

## Installation

```bash
npm install @umac-js/system
# or
pnpm add @umac-js/system
```

```ts
import { System } from '@umac-js/system'

const system = new System()

await system.reboot()
await system.shutdown()
const version = await system.getVersion()

await system.sleep.now()
const sleepStatus = await system.sleep.getStatus()

const info    = await system.info.list()
const battery = await system.power.battery()
const cycles  = await system.power.cycles()
const temps   = await system.temperature.get( { cpu: true, thermal: true } )
```

## Classes

- `System` extends `Core` and exposes `sleep`, `info`, `power` and `temperature`.
- `Core`: `reboot()`, `shutdown()`, `update()`, `getUpdate()`, `getUpdateHistory()`, `getVersion()`.
- `Info`: `exists(type)`, `list()`, `get(types, format?)`.
- `Power`: `battery()`, `cycles()`, `charger()`.
- `Sleep`: `now(force?)`, `setMode(active)`, `getStatus()`.
- `Temperature`: `arch()`, `cpu()`, `gpu()`, `disk(device?)`, `thermal()`, `get(options?)`.

## Related

- [CLI reference](/plugins/system/cli)
- [Plugin overview](/plugins/system/)
