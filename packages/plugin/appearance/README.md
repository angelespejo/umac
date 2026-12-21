[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/appearance/)

# @umac-js/appearance

[![npm](https://img.shields.io/npm/v/@umac-js/appearance?style=flat-square)](https://www.npmjs.com/package/@umac-js/appearance) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/appearance/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Control macOS dark mode and accent/highlight colors.

## ✨ Features

- Toggle, enable, disable and query dark mode.
- Get and set accent color (red, orange, yellow, green, blue, purple, pink, graphite).
- Get and set highlight color.
- Reload Finder after changing colors.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac appearance --help
```

Or run it without installing:

```bash
npx umac appearance --help
```

The standalone `umac-appearance` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/appearance
# or
pnpm add @umac-js/appearance
# or
yarn add @umac-js/appearance
# or
bun add @umac-js/appearance
```

## 🚀 Quick start

```bash
# Enable dark mode from 22:00 to 07:00
umac appearance dark-mode --from 22:00 --to 07:00
# Remove the dark mode schedule
umac appearance dark-mode --unschedule
# Set a dynamic macOS wallpaper
umac appearance wallpaper dynamic
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac appearance dark-mode` | Dark mode utilities. toggle, set, get and schedule... |
| `umac appearance wallpaper` | Show, set or list wallpapers (including dynamic wallpapers) |
| `umac appearance color` | Color utilities. Like accent, highlight... |
| `umac appearance color accent` | Accent color utils |
| `umac appearance color highlight` | Highlight color utils |

## 🧩 Library

```ts
import { Appearance } from '@umac-js/appearance'

const appearance = new Appearance()

await appearance.darkmode.enable()
const isDark = await appearance.darkmode.getStatus()

await appearance.color.setAccentColor( 'blue' )
await appearance.color.setHighlightColor( 'green' )
const current = await appearance.color.getAccent()

await appearance.reloadFinder()
```

See the [library reference](https://umac.pigeonposse.com/plugins/appearance/library) for the full API.

## ⚙️ Requirements

- macOS.
- Automation permission for System Events when changing appearance settings.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/appearance/)
- [CLI reference](https://umac.pigeonposse.com/plugins/appearance/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/appearance/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
