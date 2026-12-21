[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/system/)

# @umac-js/system

[![npm](https://img.shields.io/npm/v/@umac-js/system?style=flat-square)](https://www.npmjs.com/package/@umac-js/system) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/system/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> System power, updates, info, sleep, temperatures and battery utilities.

## ✨ Features

- Reboot and shut down the system with confirmation.
- Check/install macOS updates and view update history.
- Get macOS version and hardware/system information.
- Manage sleep and sleep mode.
- Query power: battery state, cycles/health and charger.
- Read CPU, GPU, disk temperatures and thermal pressure.
- **System monitor**: one-shot snapshot or live `--watch` view with CPU, memory, swap, disk I/O, network throughput and top processes.
- **Memory details**: RAM breakdown, swap usage, memory pressure level and swap/page counters.
- **Process list**: sortable and filterable process table by CPU, memory, PID or name, with JSON output.
- **Disk & network activity**: cumulative read/write totals, per-disk throughput and per-interface traffic with live rates.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac system --help
```

Or run it without installing:

```bash
npx umac system --help
```

The standalone `umac-system` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/system
# or
pnpm add @umac-js/system
# or
yarn add @umac-js/system
# or
bun add @umac-js/system
```

## 🚀 Quick start

```bash
# View USB info in json format
umac system info view --type USB -f json
# Take a single system activity snapshot
umac system monitor
# Open the live system monitor
umac system monitor --watch
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac system reboot` | Reboot system |
| `umac system shutdown, down` | Close down the system at a given time |
| `umac system update, up` | System updates |
| `umac system version` | Show system version |
| `umac system sleep-now` | Sleep system now |
| `umac system sleep` | Sleep mode utilities. toggle, set, get... |
| `umac system info` | Show info about system |
| `umac system info list` | List all info types |
| `umac system info view` | View system info |
| `umac system monitor` | Show system activity: CPU, memory, swap, disk, network and processes |
| `umac system memory` | Show memory usage, swap and memory pressure |
| `umac system processes` | List processes sorted by CPU or memory usage |
| `umac system power` | Power and battery utilities. battery, cycles, charger... |
| `umac system temp` | Show system temperatures. CPU, GPU, disk and thermal pressure |
| `umac system hardware` | Show hardware information |
| `umac system uptime` | Show system uptime, boot time and load average |
| `umac system keep-awake` | Prevent the Mac from sleeping using caffeinate |

## 🧩 Library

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

See the [library reference](https://umac.pigeonposse.com/plugins/system/library) for the full API.

## ⚙️ Requirements

- macOS.
- Monitoring commands use only built-in macOS tools (`top`, `vm_stat`, `memory_pressure`, `sysctl`, `ps`, `iostat`, `netstat`). No `sudo`, extra permissions or third-party tools are required.
- Some operations (shutdown, reboot, updates) may require `sudo` or admin privileges.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/system/)
- [CLI reference](https://umac.pigeonposse.com/plugins/system/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/system/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
