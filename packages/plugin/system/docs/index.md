---
title: System
description: "System power, updates, info, sleep, temperatures and battery utilities."
order: 17
---

# System

`@umac-js/system` groups core system operations: reboot and shutdown, macOS updates, system version, sleep and sleep mode, system information, battery/charger/cycles, temperature sensors and hardware information.

## Features

- Reboot and shut down the system with confirmation.
- Check/install macOS updates and view update history.
- Get macOS version and hardware/system information.
- Manage sleep and sleep mode.
- Query power: battery state, cycles/health and charger.
- Read CPU, GPU, disk temperatures and thermal pressure.

## Requirements

- macOS.
- Some operations (shutdown, reboot, updates) may require `sudo` or admin privileges.

## Documentation

- [CLI reference](/plugins/system/cli)
- [Library reference](/plugins/system/library)
