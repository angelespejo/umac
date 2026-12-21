[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/finder/)

# @umac-js/finder

[![npm](https://img.shields.io/npm/v/@umac-js/finder?style=flat-square)](https://www.npmjs.com/package/@umac-js/finder) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/finder/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Reload or close Finder and toggle dotfiles visibility.

## ✨ Features

- Show, hide or toggle hidden files (dotfiles).
- Reload/restart Finder and close Finder windows.
- Reveal files, move items to the Trash, read/set Finder tags.
- Inspect the active window and calculate file/folder sizes.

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
# Show the file selected in Finder
umac finder reveal ./README.md
# Move two items to the Trash
umac finder trash ./old-file.txt ./old-folder
# Show the Finder tags of a file
umac finder tags ./README.md
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac finder close` | Close all Finder windows and force exit from Finder |
| `umac finder reload` | Reload Finder |
| `umac finder dotfiles` | Show hide or toggle dotfiles visibility |
| `umac finder reveal` | Reveal a file or folder in Finder |
| `umac finder trash` | Move files or folders to the Trash |
| `umac finder tags` | Read or set Finder tags for a file |
| `umac finder active-window` | Show the frontmost application and its active window |
| `umac finder size` | Calculate the size of a file or folder |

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
