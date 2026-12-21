---
title: Library
description: "TypeScript API for @umac-js/network."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Network library

## Installation

```bash
npm install @umac-js/network
# or
pnpm add @umac-js/network
```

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

## Classes

- `Network`: `info()`, `interfaces()`, `wifi(options?)`, `getDns(service?)`, `setDns(servers, service?)`, `getProxy(service?)`, `setProxyState(enabled, service?)`, `setProxy(host, port, options?)`, `ping(host, count?)`, `port(host, port, timeout?)`.

## Utilities

- `parseDefaultRoute(output)`: extracts the default gateway and interface from `netstat -rn`.
- `parseSsid(output)`: extracts the SSID from `networksetup -getairportnetwork` output.

## Types

`NetworkInfo`, `NetworkInterface`, `WifiInfo`, `DnsConfig`, `ProxyConfig`, `ProxySetOptions`, `PingResult` and `PortResult` are exported from the package.

## Related

- [CLI reference](/plugins/network/cli)
- [Plugin overview](/plugins/network/)
