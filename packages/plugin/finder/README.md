[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/finder/)

# @umac-js/finder

[![npm](https://img.shields.io/npm/v/@umac-js/finder?style=flat-square)](https://www.npmjs.com/package/@umac-js/finder) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/finder/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Reload or close Finder and toggle dotfiles visibility.

## ✨ Features

- Show, hide or toggle hidden files (dotfiles).
- Reload/restart Finder.
- Close all Finder windows and force exit Finder.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac finder --help
```

Or run it without installing:

```bash
npx umac finder --help
```

The standalone `umac-finder` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/finder
# or
pnpm add @umac-js/finder
# or
yarn add @umac-js/finder
# or
bun add @umac-js/finder
```

## 🚀 Quick start

```bash
umac finder --help
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac finder close` | Close all Finder windows and force exit from Finder |
| `umac finder reload` | Reload Finder |
| `umac finder dotfiles` | Show hide or toggle dotfiles visibility |

## 🧩 Library

```ts
import { Finder } from '@umac-js/finder'

const finder = new Finder()

const showing = await finder.files.isShowingAll()
await finder.files.showAll( true )
await finder.files.showAll( 'toggle' )

await finder.reload()
await finder.close()
```

See the [library reference](https://umac.pigeonposse.com/plugins/finder/library) for the full API.

## ⚙️ Requirements

- macOS.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/finder/)
- [CLI reference](https://umac.pigeonposse.com/plugins/finder/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/finder/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
