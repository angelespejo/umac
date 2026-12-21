---
title: Library
description: "TypeScript API for @umac-js/bluetooth."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Bluetooth library

## Installation

```bash
npm install @umac-js/bluetooth
# or
pnpm add @umac-js/bluetooth
```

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

## Classes

- `Bluetooth`: `status()`, `list(connectedOnly?)`, `getPower()`, `setPower(enabled)`, `on()`, `off()`, `connect(target)`, `disconnect(target)`.

## Utilities

- `parseBluetoothInfo(data)`: parses `system_profiler SPBluetoothDataType -json` output.

## Types

`BluetoothDevice`, `BluetoothController`, `BluetoothStatus`, `BluetoothList`, `PowerResult` and `ConnectionResult` are exported from the package.

## Related

- [CLI reference](/plugins/bluetooth/cli)
- [Plugin overview](/plugins/bluetooth/)
