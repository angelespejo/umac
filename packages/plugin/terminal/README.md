[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/terminal/)

# @umac-js/terminal

[![npm](https://img.shields.io/npm/v/@umac-js/terminal?style=flat-square)](https://www.npmjs.com/package/@umac-js/terminal) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/terminal/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Open Terminal and manage your login shell.

## ✨ Features

- Open the Terminal app.
- List installed shells.
- Show the current login shell.
- Change the login shell interactively or by name/path.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac terminal --help
```

Or run it without installing:

```bash
npx umac terminal --help
```

The standalone `umac-terminal` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/terminal
# or
pnpm add @umac-js/terminal
# or
yarn add @umac-js/terminal
# or
bun add @umac-js/terminal
```

## 🚀 Quick start

```bash
# Run a command in a new Terminal window
umac terminal run "echo hello" --window
# Run a command in a new tab with a profile
umac terminal run "npm test" --tab --profile Pro
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac terminal open` | Open Terminal app |
| `umac terminal shell` | Shell functions |
| `umac terminal shell list` | List all shells |
| `umac terminal shell change` | Change to another shell |
| `umac terminal shell current` | Set current shell |
| `umac terminal profiles` | List Terminal profiles |
| `umac terminal run` | Run a command in a new Terminal window or tab |
| `umac terminal split` | Split the current Terminal pane |

## 🧩 Library

```ts
import cli, { CMD } from '@umac-js/terminal'

await cli.run( [ CMD.OPEN ] )
```

See the [library reference](https://umac.pigeonposse.com/plugins/terminal/library) for the full API.

## ⚙️ Requirements

- macOS.
- Changing the shell may prompt for your password (`chsh`).

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/terminal/)
- [CLI reference](https://umac.pigeonposse.com/plugins/terminal/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/terminal/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
