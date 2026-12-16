---
'umac': minor
'@umac-js/system': minor
---

# Add system monitor utilities

- New `umac system monitor` command with a one-shot snapshot or live terminal dashboard (`--watch`, `--interval`, `--rows`, `--sort`, `--filter`, `--json`) showing CPU, memory, swap, disk I/O, network traffic and processes like macOS Activity Monitor.
- New `umac system memory` command with RAM breakdown, swap usage, memory pressure level and VM page counters.
- New `umac system processes` command sorted by CPU, memory, PID or name with filtering and limits.
- New typed `Monitor` library API (`snapshot`, `memory`, `swap`, `processes`, `disk`, `network`) exported from `@umac-js/system` and exposed as `System.monitor`.
- Uses only built-in macOS tools (`top`, `vm_stat`, `memory_pressure`, `sysctl`, `ps`, `iostat`, `netstat`), with no `sudo` or third-party dependencies.
- Documentation and generated README updated for the new commands and API.
