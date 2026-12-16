[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/cache/)

# @umac-js/cache

[![npm](https://img.shields.io/npm/v/@umac-js/cache?style=flat-square)](https://www.npmjs.com/package/@umac-js/cache) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/cache/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Open, inspect and clean macOS cache directories.

## ✨ Features

- List cache entries sorted by size.
- Open the user cache directory in Finder.
- Remove one, several or all cache entries with confirmation.
- Flush the system DNS cache (`dns`).

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac cache --help
```

Or run it without installing:

```bash
npx umac cache --help
```

The standalone `umac-cache` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/cache
# or
pnpm add @umac-js/cache
# or
yarn add @umac-js/cache
# or
bun add @umac-js/cache
```

## 🚀 Quick start

```bash
# Select a cache entry interactively
umac cache rm
# Remove a specific cache entry
umac cache rm com.apple.Safari
# Remove all cache entries without confirmation
umac cache rm --all --yes
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac cache open` | Open cache dir |
| `umac cache list` | List cache entries by size |
| `umac cache rm` | Remove cache dir or path |
| `umac cache dns` | Flush the DNS cache (requires sudo) |

## 🧩 Library

```ts
import cli, { CMD } from '@umac-js/cache'

console.log( CMD.LIST )
await cli.run( [ 'list' ] )
```

See the [library reference](https://umac.pigeonposse.com/plugins/cache/library) for the full API.

## ⚙️ Requirements

- macOS.
- `dns` command requires `sudo` to restart the mDNSResponder service.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/cache/)
- [CLI reference](https://umac.pigeonposse.com/plugins/cache/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/cache/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
