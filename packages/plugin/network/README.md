[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/network/)

# @umac-js/network

[![npm](https://img.shields.io/npm/v/@umac-js/network?style=flat-square)](https://www.npmjs.com/package/@umac-js/network) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/network/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Offline macOS network info, DNS, proxy, ping and port utilities.

## ✨ Features

- Show the active interface, local IP, MAC address, default router and Wi-Fi SSID.
- List hardware network interfaces with MAC and IPv4 addresses.
- Show Wi-Fi power state, SSID, connection status and preferred networks.
- Read and write DNS servers per network service (with `Empty` to clear).
- Read and configure the web proxy per network service.
- Ping hosts with the system `ping` command.
- Test TCP ports with `node:net` and a configurable timeout.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac network --help
```

Or run it without installing:

```bash
npx umac network --help
```

The standalone `umac-network` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/network
# or
pnpm add @umac-js/network
# or
yarn add @umac-js/network
# or
bun add @umac-js/network
```

## 🚀 Quick start

```bash
# Show current network information
umac network info
# Show network information as JSON
umac network info --json
# List network interfaces
umac network interfaces
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac network info` | Show active interface, local IP, MAC, router and SSID |
| `umac network interfaces` | List hardware network interfaces with MAC and IP addresses |
| `umac network wifi` | Show Wi-Fi power, SSID and current network |
| `umac network dns` | Get or set DNS servers for a network service |
| `umac network proxy` | Get or configure the web proxy for a network service |
| `umac network ping` | Ping a host using the system ping command |
| `umac network port` | Check whether a TCP port is reachable |

## 🧩 Library

```ts
import { Network } from '@umac-js/network'

const network = new Network()

const info = await network.info()
const interfaces = await network.interfaces()
const wifi = await network.wifi( { list: true } )

const dns = await network.getDns( 'Wi-Fi' )
await network.setDns( [ '1.1.1.1', '8.8.8.8' ], 'Wi-Fi' )
await network.setDns( [], 'Wi-Fi' ) // clears with Empty

const proxy = await network.getProxy( 'Wi-Fi' )
await network.setProxyState( true, 'Wi-Fi' )
await network.setProxy( '127.0.0.1', 8080, {
	service : 'Wi-Fi',
	enabled : true,
} )

const ping = await network.ping( 'example.com', 4 )
const port = await network.port( 'example.com', 443, 3000 )
```

See the [library reference](https://umac.pigeonposse.com/plugins/network/library) for the full API.

## ⚙️ Requirements

- macOS with `networksetup`, `netstat`, `ipconfig`, `ifconfig` and `ping`.
- Changing DNS or proxy settings may require administrator privileges depending on the network service.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/network/)
- [CLI reference](https://umac.pigeonposse.com/plugins/network/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/network/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
