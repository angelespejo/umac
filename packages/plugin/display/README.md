[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/display/)

# @umac-js/display

[![npm](https://img.shields.io/npm/v/@umac-js/display?style=flat-square)](https://www.npmjs.com/package/@umac-js/display) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/display/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Control display brightness and keyboard backlight brightness on macOS.

## ✨ Features

- Get and set display brightness (0-100%) for the main display or a specific display.
- Increase or decrease display brightness by percentage points.
- Get and set keyboard backlight brightness, turn it off or set it to maximum.
- Enable or disable automatic keyboard backlight brightness.
- List displays (name, resolution, controllability, brightness) and backlit keyboards.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac display --help
```

Or run it without installing:

```bash
npx umac display --help
```

The standalone `umac-display` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/display
# or
pnpm add @umac-js/display
# or
yarn add @umac-js/display
# or
bun add @umac-js/display
```

## 🚀 Quick start

```bash
# Show the current display brightness
umac display brightness
# Set brightness to 70%
umac display brightness 70
# Increase brightness by 10 percentage points
umac display brightness --up 10
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac display brightness` | Get or set the display brightness (0-100) |
| `umac display keyboard` | Get or set the keyboard backlight brightness (0-100) |
| `umac display list` | List displays and backlit keyboards |
| `umac display nightshift` | Read or change Night Shift |
| `umac display true-tone` | Enable or disable True Tone |
| `umac display arrange` | Show or set display arrangement coordinates (requires Xcode command line tools) |
| `umac display schedule` | Schedule display brightness with LaunchAgents |
| `umac display schedule set` | Schedule a brightness percentage at a time |
| `umac display schedule list` | List brightness schedules |
| `umac display schedule remove` | Remove a brightness schedule |

## 🧩 Library

```ts
import { Display } from '@umac-js/display'

const display = new Display()

const current = await display.brightness.get()
console.log( current.percent )

await display.brightness.set( 70 )
await display.brightness.increase( 10 )
await display.brightness.decrease( 10 )
await display.brightness.set( 50, 1 ) // display index from list()

const keyboard = await display.keyboard.get()
console.log( keyboard.percent, keyboard.autoBrightness )

await display.keyboard.set( 50 )
await display.keyboard.off()
await display.keyboard.on()
await display.keyboard.setAuto( false )

const inventory = await display.list()
```

See the [library reference](https://umac.pigeonposse.com/plugins/display/library) for the full API.

## ⚙️ Requirements

- macOS.
- Uses Apple private frameworks (`DisplayServices` and `CoreBrightness`). These APIs work on modern macOS versions but are undocumented and may change in future releases.
- External displays are only controllable if macOS exposes a brightness slider for them.
- A backlit built-in keyboard is required for keyboard backlight commands.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/display/)
- [CLI reference](https://umac.pigeonposse.com/plugins/display/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/display/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
