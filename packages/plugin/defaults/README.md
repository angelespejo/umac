[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/defaults/)

# @umac-js/defaults

[![npm](https://img.shields.io/npm/v/@umac-js/defaults?style=flat-square)](https://www.npmjs.com/package/@umac-js/defaults) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/defaults/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Read, write, delete, list, export and import macOS defaults preferences.

## ✨ Features

- Read a defaults domain or a single key.
- Write string, integer, float and boolean values with type inference.
- Delete a key or an entire defaults domain.
- List known defaults domains.
- Export a domain as an XML plist or to a file.
- Import a plist file into a domain.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac defaults --help
```

Or run it without installing:

```bash
npx umac defaults --help
```

The standalone `umac-defaults` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/defaults
# or
pnpm add @umac-js/defaults
# or
yarn add @umac-js/defaults
# or
bun add @umac-js/defaults
```

## 🚀 Quick start

```bash
# Read a single Finder preference
umac defaults get com.apple.finder AppleShowAllFiles
# Read a whole domain as JSON
umac defaults get com.apple.finder --json
# Write a boolean preference
umac defaults set com.example.app enabled true --type bool
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac defaults get` | Read a defaults domain or key |
| `umac defaults set` | Write a value to a defaults domain key |
| `umac defaults delete` | Delete a defaults key or an entire domain |
| `umac defaults domains` | List known defaults domains |
| `umac defaults export` | Export a defaults domain as a plist |
| `umac defaults import` | Import a plist file into a defaults domain |

## 🧩 Library

```ts
import { Defaults } from '@umac-js/defaults'

const defaults = new Defaults()

const value = await defaults.get( 'com.apple.finder', 'AppleShowAllFiles' )
const domain = await defaults.get( 'com.apple.finder' )

await defaults.set( 'com.example.app', 'enabled', 'true', { type: 'bool' } )
await defaults.set( 'com.example.app', 'retries', '3' )

await defaults.delete( 'com.example.app', 'retries' )
await defaults.delete( 'com.example.app' )

const domains = await defaults.domains()
const exported = await defaults.exportDomain( 'com.apple.finder' )
await defaults.exportDomain( 'com.apple.finder', '~/finder.plist' )
await defaults.importDomain( 'com.apple.finder', '~/finder.plist' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/defaults/library) for the full API.

## ⚙️ Requirements

- macOS.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/defaults/)
- [CLI reference](https://umac.pigeonposse.com/plugins/defaults/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/defaults/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
