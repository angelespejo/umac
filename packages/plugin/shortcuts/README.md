[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/shortcuts/)

# @umac-js/shortcuts

[![npm](https://img.shields.io/npm/v/@umac-js/shortcuts?style=flat-square)](https://www.npmjs.com/package/@umac-js/shortcuts) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/shortcuts/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> List, run and open Apple Shortcuts from the command line.

## ✨ Features

- List shortcuts and folders in text or JSON format.
- Run shortcuts with input, output path and output data type.
- Open the Shortcuts app or view a specific shortcut.
- Show shortcut identifiers for automation.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac shortcuts --help
```

Or run it without installing:

```bash
npx umac shortcuts --help
```

The standalone `umac-shortcuts` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/shortcuts
# or
pnpm add @umac-js/shortcuts
# or
yarn add @umac-js/shortcuts
# or
bun add @umac-js/shortcuts
```

## 🚀 Quick start

```bash
# Open Shortcuts app
umac shortcuts open
# List all shortcuts
umac shortcuts list
# List shortcuts of a folder
umac shortcuts list --folder "My Folder"
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac shortcuts open` | Open the Shortcuts app |
| `umac shortcuts list` | List shortcuts or folders |
| `umac shortcuts run` | Run a shortcut |
| `umac shortcuts view` | View a shortcut in the Shortcuts app |

## 🧩 Library

```ts
import { Shortcuts } from '@umac-js/shortcuts'

const shortcuts = new Shortcuts()

const list = await shortcuts.list( { identifiers: true } )
const output = await shortcuts.run( 'My Shortcut', {
	input      : 'photo.jpg',
	output     : 'resized.jpg',
	outputType : 'public.jpeg',
} )

await shortcuts.open()
await shortcuts.view( 'My Shortcut' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/shortcuts/library) for the full API.

## ⚙️ Requirements

- macOS with the Shortcuts app.
- macOS Automation permissions if prompted.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/shortcuts/)
- [CLI reference](https://umac.pigeonposse.com/plugins/shortcuts/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/shortcuts/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
