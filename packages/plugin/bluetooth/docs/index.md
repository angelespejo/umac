---
title: Bluetooth
description: "Inspect Bluetooth status, manage devices and toggle Bluetooth power on macOS."
order: 4
pageClass: plugin-page
---

![umac banner](/banner.png)

# Bluetooth

`@umac-js/bluetooth` reads Bluetooth controller state and paired/connected devices with `system_profiler`, powers Bluetooth on or off through IOBluetooth (with `blueutil` as fallback), and connects or disconnects devices with `blueutil`.

## Features

- Show Bluetooth power state, controller address, chipset and firmware.
- List connected and paired devices with address, type, battery and RSSI.
- Filter the device list to connected devices only.
- Turn Bluetooth on or off using JXA IOBluetooth bindings, falling back to `blueutil`.
- Connect and disconnect devices by name or MAC address using `blueutil`.

## Requirements

- macOS.
- `blueutil` (`brew install blueutil`) for connect/disconnect and as a power fallback.

## Documentation

- [CLI reference](/plugins/bluetooth/cli)
- [Library reference](/plugins/bluetooth/library)
