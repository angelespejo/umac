[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/run/)

# @umac-js/run

[![npm](https://img.shields.io/npm/v/@umac-js/run?style=flat-square)](https://www.npmjs.com/package/@umac-js/run) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/run/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Execute scripts and inline code with JXA, Node.js, osascript, Python or Bash.

## ✨ Features

- Run inline code or files with JXA, Node.js, osascript, Python and Bash.
- Automatic handling of local files and remote URLs as input.
- Interactive terminal output for scripts.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac run --help
```

Or run it without installing:

```bash
npx umac run --help
```

The standalone `umac-run` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/run
# or
pnpm add @umac-js/run
# or
yarn add @umac-js/run
# or
bun add @umac-js/run
```

## 🚀 Quick start

```bash
# bash
umac run bash -i "echo hola"
# jxa
umac run jxa -i 'Application("System Events").currentUser().name()'
# js
umac run js -i 'console.log("hello!")'
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac run jxa` | Run jxa file script |
| `umac run node, js, ts` | Run js\|ts file script |
| `umac run osascript` | Run osascript file script |
| `umac run python` | Run python file script |
| `umac run bash` | Run bash file script |

## 🧩 Library

```ts
import cli from '@umac-js/run'

await cli.run( [ 'bash', '-i', 'echo "hello from umac"' ] )
```

See the [library reference](https://umac.pigeonposse.com/plugins/run/library) for the full API.

## ⚙️ Requirements

- macOS for JXA and osascript.
- Node.js, Python 3 and Bash as needed for the selected runtime.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/run/)
- [CLI reference](https://umac.pigeonposse.com/plugins/run/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/run/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
