[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/bluetooth/)

# @umac-js/bluetooth

[![npm](https://img.shields.io/npm/v/@umac-js/bluetooth?style=flat-square)](https://www.npmjs.com/package/@umac-js/bluetooth) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/bluetooth/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Inspect Bluetooth status, manage devices and toggle Bluetooth power on macOS.

## ✨ Features

- Show Bluetooth power state, controller address, chipset and firmware.
- List connected and paired devices with address, type, battery and RSSI.
- Filter the device list to connected devices only.
- Turn Bluetooth on or off using JXA IOBluetooth bindings, falling back to `blueutil`.
- Connect and disconnect devices by name or MAC address using `blueutil`.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac bluetooth --help
```

Or run it without installing:

```bash
npx umac bluetooth --help
```

The standalone `umac-bluetooth` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/bluetooth
# or
pnpm add @umac-js/bluetooth
# or
yarn add @umac-js/bluetooth
# or
bun add @umac-js/bluetooth
```

## 🚀 Quick start

```bash
# Show Bluetooth status
umac bluetooth status
# Show Bluetooth status as JSON
umac bluetooth status --json
# List all paired devices
umac bluetooth list
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac bluetooth status` | Show Bluetooth power state and connected devices |
| `umac bluetooth list` | List paired Bluetooth devices |
| `umac bluetooth on` | Turn Bluetooth on |
| `umac bluetooth off` | Turn Bluetooth off |
| `umac bluetooth connect` | Connect a Bluetooth device using blueutil |
| `umac bluetooth disconnect` | Disconnect a Bluetooth device using blueutil |

## 🧩 Library

```ts
import { Bluetooth } from '@umac-js/bluetooth'

const bluetooth = new Bluetooth()

const status = await bluetooth.status()
console.log( status.powered, status.connected )

const all = await bluetooth.list()
const connected = await bluetooth.list( true )

const power = await bluetooth.getPower()
await bluetooth.on()
await bluetooth.off()

await bluetooth.connect( 'AirPods Pro' )
await bluetooth.disconnect( 'AA:BB:CC:DD:EE:FF' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/bluetooth/library) for the full API.

## ⚙️ Requirements

- macOS.
- `blueutil` (`brew install blueutil`) for connect/disconnect and as a power fallback.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/bluetooth/)
- [CLI reference](https://umac.pigeonposse.com/plugins/bluetooth/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/bluetooth/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
