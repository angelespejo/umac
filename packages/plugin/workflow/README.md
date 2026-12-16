[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/workflow/)

# @umac-js/workflow

[![npm](https://img.shields.io/npm/v/@umac-js/workflow?style=flat-square)](https://www.npmjs.com/package/@umac-js/workflow) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/workflow/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Manage macOS Automator workflows and Services.

## ✨ Features

- List available workflows in the Services directory.
- Copy workflows to a custom directory.
- Open the Services directory in Finder.
- Open or create workflows with Automator.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac workflow --help
```

Or run it without installing:

```bash
npx umac workflow --help
```

The standalone `umac-workflow` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/workflow
# or
pnpm add @umac-js/workflow
# or
yarn add @umac-js/workflow
# or
bun add @umac-js/workflow
```

## 🚀 Quick start

```bash
umac workflow --help
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac workflow list` | Lists all available workflows in the services directory. |
| `umac workflow copy` | Copies all workflows to the specified directory. |
| `umac workflow open-dir` | Opens the services directory in the file explorer. |
| `umac workflow open` | Prompts the user to select and open a workflow with Automator. |
| `umac workflow new` | Opens a new project in Automator. |

## 🧩 Library

```ts
import { Workflow } from '@umac-js/workflow'

const workflow = new Workflow()

const list = await workflow.list()
await workflow.copy( '/path/to/backup' )
await workflow.openDir()
await workflow.open()
await workflow.new()
```

See the [library reference](https://umac.pigeonposse.com/plugins/workflow/library) for the full API.

## ⚙️ Requirements

- macOS with Automator.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/workflow/)
- [CLI reference](https://umac.pigeonposse.com/plugins/workflow/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/workflow/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
