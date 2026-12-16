[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/spotlight/)

# @umac-js/spotlight

[![npm](https://img.shields.io/npm/v/@umac-js/spotlight?style=flat-square)](https://www.npmjs.com/package/@umac-js/spotlight) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/spotlight/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Check, enable, disable or toggle Spotlight indexing for a path.

## ✨ Features

- Show whether Spotlight is enabled for a path.
- Enable, disable or toggle Spotlight for a path.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac spotlight --help
```

Or run it without installing:

```bash
npx umac spotlight --help
```

The standalone `umac-spotlight` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/spotlight
# or
pnpm add @umac-js/spotlight
# or
yarn add @umac-js/spotlight
# or
bun add @umac-js/spotlight
```

## 🚀 Quick start

```bash
umac spotlight --help
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac spotlight path` | Custom route of your system |

## 🧩 Library

```ts
import cli from '@umac-js/spotlight'

await cli.run( [ '/', '--toggle' ] )
```

See the [library reference](https://umac.pigeonposse.com/plugins/spotlight/library) for the full API.

## ⚙️ Requirements

- macOS.
- Changing Spotlight settings may require sudo depending on the target path.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/spotlight/)
- [CLI reference](https://umac.pigeonposse.com/plugins/spotlight/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/spotlight/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
