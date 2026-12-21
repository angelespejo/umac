[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/window/)

# @umac-js/window

[![npm](https://img.shields.io/npm/v/@umac-js/window?style=flat-square)](https://www.npmjs.com/package/@umac-js/window) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/window/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> List, focus, move, resize, minimize, maximize and tile macOS windows.

## ✨ Features

- List visible applications and their windows with title, PID, bounds and minimized state.
- Show the active application and window.
- Focus an application or a specific window by title.
- Move, resize, minimize and maximize windows.
- Tile windows left, right, top, bottom or fullscreen inside the visible screen area.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac window --help
```

Or run it without installing:

```bash
npx umac window --help
```

The standalone `umac-window` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/window
# or
pnpm add @umac-js/window
# or
yarn add @umac-js/window
# or
bun add @umac-js/window
```

## 🚀 Quick start

```bash
# Show all visible application windows
umac window list
# Show windows as JSON
umac window list --json
# Show the frontmost app and window
umac window active
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac window list` | List applications and their windows |
| `umac window active` | Show the active application and window |
| `umac window focus` | Focus an application or one of its windows |
| `umac window move` | Move a window to a screen position |
| `umac window resize` | Resize a window |
| `umac window minimize` | Minimize a window |
| `umac window maximize` | Maximize a window to the visible screen area |
| `umac window tile` | Tile a window on the main screen |

## 🧩 Library

```ts
import { WindowManager } from '@umac-js/window'

const windows = new WindowManager()

const apps = await windows.list()
const active = await windows.active()

await windows.focus( 'Safari' )
await windows.focus( 'Safari', 'Apple Support' )

await windows.move( 'Safari', 100, 80 )
await windows.resize( 'Safari', 1200, 800, { title: 'Apple Support' } )
await windows.minimize( 'Safari' )
await windows.maximize( 'Safari' )
await windows.tile( 'Safari', 'left' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/window/library) for the full API.

## ⚙️ Requirements

- macOS.
- Accessibility permission for your terminal in **System Settings > Privacy & Security > Accessibility**.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/window/)
- [CLI reference](https://umac.pigeonposse.com/plugins/window/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/window/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
