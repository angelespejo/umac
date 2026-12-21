---
title: Network
description: "Offline macOS network info, DNS, proxy, ping and port utilities."
order: 5
pageClass: plugin-page
---

![umac banner](/banner.png)

# Network

`@umac-js/network` provides offline network utilities built on native macOS commands and Node's `net` module. It never calls cloud services or public IP APIs.

## Features

- Show the active interface, local IP, MAC address, default router and Wi-Fi SSID.
- List hardware network interfaces with MAC and IPv4 addresses.
- Show Wi-Fi power state, SSID, connection status and preferred networks.
- Read and write DNS servers per network service (with `Empty` to clear).
- Read and configure the web proxy per network service.
- Ping hosts with the system `ping` command.
- Test TCP ports with `node:net` and a configurable timeout.

## Requirements

- macOS with `networksetup`, `netstat`, `ipconfig`, `ifconfig` and `ping`.
- Changing DNS or proxy settings may require administrator privileges depending on the network service.

## Documentation

- [CLI reference](/plugins/network/cli)
- [Library reference](/plugins/network/library)
