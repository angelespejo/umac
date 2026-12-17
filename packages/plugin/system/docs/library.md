---
title: Library
description: "TypeScript API for @umac-js/system."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# System library

## Installation

```bash
npm install @umac-js/system
# or
pnpm add @umac-js/system
```

```ts
import { System, Monitor } from '@umac-js/system'

const system  = new System()
const monitor = new Monitor()

await system.reboot()
await system.shutdown()
const version = await system.getVersion()

await system.sleep.now()
const sleepStatus = await system.sleep.getStatus()

const info    = await system.info.list()
const battery = await system.power.battery()
const cycles  = await system.power.cycles()
const temps   = await system.temperature.get( { cpu: true, thermal: true } )

// System monitor (same API via system.monitor)
const snapshot = await system.monitor.snapshot( {
	limit  : 15,
	sort   : 'cpu',
	filter : 'browser',
} )

const memory  = await monitor.memory()
const swap    = await monitor.swap()
const processes = await monitor.processes( { sort: 'mem', limit: 10 } )
const disk    = await monitor.disk()
const network = await monitor.network()

// Network rates from two samples
const nextNetwork = await monitor.network( network, 2 )
```

## Classes

- `System` extends `Core` and exposes `sleep`, `info`, `monitor`, `power` and `temperature`.
- `Core`: `reboot()`, `shutdown()`, `update()`, `getUpdate()`, `getUpdateHistory()`, `getVersion()`.
- `Info`: `exists(type)`, `list()`, `get(types, format?)`.
- `Monitor`:
  - `snapshot({ rows?, limit?, sort?, filter? })`: full `SystemSnapshot` with CPU, load average, process counts, memory, swap, disk, network and processes.
  - `memory()`: total/used/available RAM, detailed `vm_stat` pages and `memory_pressure` level.
  - `swap()`: swap totals, usage percentage and encryption status.
  - `processes({ sort?, limit?, filter? })`: process list sorted by `cpu`, `mem`, `pid` or `name`.
  - `disk()`: cumulative read/write totals and per-device `iostat` throughput.
  - `network(previous?, elapsedSeconds?)`: cumulative interface traffic and optional transfer rates.
- `Power`: `battery()`, `cycles()`, `charger()`.
- `Sleep`: `now(force?)`, `setMode(active)`, `getStatus()`.
- `Temperature`: `arch()`, `cpu()`, `gpu()`, `disk(device?)`, `thermal()`, `get(options?)`.

## Monitor types

`SystemSnapshot`, `CpuInfo`, `LoadAverage`, `ProcessCounts`, `MemoryInfo`, `MemoryPages`, `MemoryPressureInfo`, `SwapInfo`, `DiskActivityInfo`, `DiskDeviceInfo`, `NetworkActivityInfo`, `NetworkInterfaceInfo`, `ProcessInfo`, `ProcessOptions`, `ProcessSort` and `SnapshotOptions` are exported from `@umac-js/system`.

## Related

- [CLI reference](/plugins/system/cli)
- [Plugin overview](/plugins/system/)
