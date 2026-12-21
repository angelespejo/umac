[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/fonts/)

# @umac-js/fonts

[![npm](https://img.shields.io/npm/v/@umac-js/fonts?style=flat-square)](https://www.npmjs.com/package/@umac-js/fonts) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/fonts/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> List, search, inspect, install and uninstall macOS fonts.

## ✨ Features

- List fonts in user, local, system and network font directories.
- Search fonts by name or path.
- Inspect font file metadata and Spotlight font names.
- Install font files into `~/Library/Fonts`.
- Uninstall user fonts by name.
- Show the user font directory path.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac fonts --help
```

Or run it without installing:

```bash
npx umac fonts --help
```

The standalone `umac-fonts` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/fonts
# or
pnpm add @umac-js/fonts
# or
yarn add @umac-js/fonts
# or
bun add @umac-js/fonts
```

## 🚀 Quick start

```bash
# List all detected fonts
umac fonts list
# List fonts as JSON
umac fonts list --json
# Find fonts matching helvetica
umac fonts search helvetica
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac fonts list` | List installed fonts in user and system directories |
| `umac fonts search` | Search installed fonts by name or path |
| `umac fonts info` | Show font file metadata and Spotlight font names |
| `umac fonts install` | Install font files into ~/Library/Fonts |
| `umac fonts uninstall` | Remove a font from ~/Library/Fonts |
| `umac fonts dir` | Show the user font directory path |

## 🧩 Library

```ts
import { Fonts } from '@umac-js/fonts'

const fonts = new Fonts()

const all = await fonts.list()
const matches = await fonts.search( 'helvetica' )
const info = await fonts.info( '/Library/Fonts/Arial.ttf' )

await fonts.install( [ '~/Downloads/MyFont.ttf' ] )
await fonts.uninstall( 'MyFont' )

const userDir = await fonts.dir()
```

See the [library reference](https://umac.pigeonposse.com/plugins/fonts/library) for the full API.

## ⚙️ Requirements

- macOS.
- Font scanning reads `~/Library/Fonts`, `/Library/Fonts`, `/System/Library/Fonts` and `/Network/Library/Fonts` recursively for `.ttf`, `.otf`, `.ttc` and `.dfont` files.
- `info` uses Spotlight metadata (`mdls`) when available and falls back to file metadata.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/fonts/)
- [CLI reference](https://umac.pigeonposse.com/plugins/fonts/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/fonts/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
