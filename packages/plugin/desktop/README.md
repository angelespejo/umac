[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/desktop/)

# @umac-js/desktop

[![npm](https://img.shields.io/npm/v/@umac-js/desktop?style=flat-square)](https://www.npmjs.com/package/@umac-js/desktop) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/desktop/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Change, add and remove macOS desktop wallpapers.

## ✨ Features

- Change the desktop picture by path or by name from the desktop pictures directory.
- Add individual images or all images from a directory (non-recursive).
- Remove desktop pictures interactively or by name.
- Use system desktop pictures as source with `--sys`.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac desktop --help
```

Or run it without installing:

```bash
npx umac desktop --help
```

The standalone `umac-desktop` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/desktop
# or
pnpm add @umac-js/desktop
# or
yarn add @umac-js/desktop
# or
bun add @umac-js/desktop
```

## 🚀 Quick start

```bash
umac desktop --help
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac desktop remove` | Remove Desktop image. Without names, select one interactively. |
| `umac desktop change` | Change the Desktop image using a path or the name of an image in the desktop pictures directory. |
| `umac desktop add` | Add a Desktop image to the desktop pictures directory. |

## 🧩 Library

```ts
import cli, { CMD } from '@umac-js/desktop'

await cli.run( [ CMD.CHANGE, '/path/to/wallpaper.jpg' ] )
```

See the [library reference](https://umac.pigeonposse.com/plugins/desktop/library) for the full API.

## ⚙️ Requirements

- macOS.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/desktop/)
- [CLI reference](https://umac.pigeonposse.com/plugins/desktop/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/desktop/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
