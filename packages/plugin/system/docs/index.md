---
title: System
description: "System power, updates, info, sleep, temperatures and battery utilities."
order: 17
pageClass: plugin-page
---

![umac banner](/banner.png)

# System

`@umac-js/system` groups core system operations: reboot and shutdown, macOS updates, system version, sleep and sleep mode, system information, Activity Monitor-style system monitoring (CPU, memory, swap, disk, network and processes), battery/charger/cycles, temperature sensors and hardware information.

## Features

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

## Requirements

- macOS.
- Monitoring commands use only built-in macOS tools (`top`, `vm_stat`, `memory_pressure`, `sysctl`, `ps`, `iostat`, `netstat`). No `sudo`, extra permissions or third-party tools are required.
- Some operations (shutdown, reboot, updates) may require `sudo` or admin privileges.

## Documentation

- [CLI reference](/plugins/system/cli)
- [Library reference](/plugins/system/library)
