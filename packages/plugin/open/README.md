[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/open/)

# @umac-js/open

[![npm](https://img.shields.io/npm/v/@umac-js/open?style=flat-square)](https://www.npmjs.com/package/@umac-js/open) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/open/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Open files, folders and URLs in Finder, a browser or a specific macOS app.

## ✨ Features

- Open files, folders and URLs with Finder or a specific app.
- Built-in shortcuts for popular browsers and apps (Chrome, Firefox, Safari, Opera, Tor, Edge, Brave, Vivaldi, VS Code, TextEdit, Preview).
- Open with the system default browser.
- JSON output with opened path, target app and whether it is a directory.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac open --help
```

Or run it without installing:

```bash
npx umac open --help
```

The standalone `umac-open` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/open
# or
pnpm add @umac-js/open
# or
yarn add @umac-js/open
# or
bun add @umac-js/open
```

## 🚀 Quick start

```bash
# Open the file in Finder
umac open /path/to/file
# Open the file in Chrome
umac open /path/to/file --chrome
# Open the file in TextEdit App
umac open ./package.json --text-edit
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac open path` | The path to open. Defaults to the current directory |

## 🧩 Library

```ts
import { Open, APP_PATH } from '@umac-js/open'

const open = new Open()

await open.run( '/path/to/file.pdf' )
await open.run( '/path/to/index.html', 'CHROME' )
await open.run( 'https://example.com', { type: 'browser-default' } )

console.log( APP_PATH.VSCODE )
```

See the [library reference](https://umac.pigeonposse.com/plugins/open/library) for the full API.

## ⚙️ Requirements

- macOS.
- The target application must be installed for app-specific flags.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/open/)
- [CLI reference](https://umac.pigeonposse.com/plugins/open/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/open/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
