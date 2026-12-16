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
# Show battery, cycles and charger info
umac system power
# Show only battery status
umac system power --battery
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
| `umac system power` | Power and battery utilities. battery, cycles, charger... |
| `umac system temp` | Show system temperatures. CPU, GPU, disk and thermal pressure |
| `umac system hardware` | Show hardware information |

## 🧩 Library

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

See the [library reference](https://umac.pigeonposse.com/plugins/system/library) for the full API.

## ⚙️ Requirements

- macOS.
- Some operations (shutdown, reboot, updates) may require `sudo` or admin privileges.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/system/)
- [CLI reference](https://umac.pigeonposse.com/plugins/system/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/system/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
