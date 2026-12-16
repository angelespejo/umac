[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/app/)

# @umac-js/app

[![npm](https://img.shields.io/npm/v/@umac-js/app?style=flat-square)](https://www.npmjs.com/package/@umac-js/app) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/app/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Install, search, list and close macOS applications with Homebrew integration.

## ✨ Features

- Install, uninstall and search applications with Homebrew (installs Homebrew automatically if missing).
- List installed apps and close them by name, wildcard pattern or interactively.
- Open a picker dialog to choose which running apps to close with `--ask`.
- Manage the "Allow applications from anywhere" (unidentified apps) setting.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac app --help
```

Or run it without installing:

```bash
npx umac app --help
```

The standalone `umac-app` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/app
# or
pnpm add @umac-js/app
# or
yarn add @umac-js/app
# or
bun add @umac-js/app
```

## 🚀 Quick start

```bash
# install multiple apps
umac app app install appName1 appName2
# Uninstall multiple apps
umac app app uninstall app1 app2
# Search vpn apps
umac app app search vpn
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac app install, i` | Install apps |
| `umac app uninstall, u` | Uninstall apps using brew |
| `umac app search, s` | Search apps with brew search |
| `umac app close` | Close apps |
| `umac app undev` | Manage unidentified apps |
| `umac app list` | List apps |

## 🧩 Library

```ts
import cli, { CMD, CMD_ALIAS } from '@umac-js/app'

console.log( CMD.INSTALL, CMD_ALIAS.INSTALL )
await cli.run( [ 'install', 'rectangle' ] )
```

See the [library reference](https://umac.pigeonposse.com/plugins/app/library) for the full API.

## ⚙️ Requirements

- macOS.
- Homebrew for install/uninstall/search commands.
- Accessibility permissions may be required to close apps via System Events.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/app/)
- [CLI reference](https://umac.pigeonposse.com/plugins/app/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/app/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
