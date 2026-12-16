[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/disk/)

# @umac-js/disk

[![npm](https://img.shields.io/npm/v/@umac-js/disk?style=flat-square)](https://www.npmjs.com/package/@umac-js/disk) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/disk/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Inspect disks, partitions and disk space, and eject volumes.

## ✨ Features

- List disks and their partitions.
- Show mounted volume space usage.
- Show detailed information for a disk or volume.
- Eject volumes or devices.
- Text and JSON output formats.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac disk --help
```

Or run it without installing:

```bash
npx umac disk --help
```

The standalone `umac-disk` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/disk
# or
pnpm add @umac-js/disk
# or
yarn add @umac-js/disk
# or
bun add @umac-js/disk
```

## 🚀 Quick start

```bash
# List all disks
umac disk list
# List all disks as JSON
umac disk list --res=json
# Show space usage of mounted volumes
umac disk space
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac disk list` | List disks and their partitions |
| `umac disk space` | Show disk space usage |
| `umac disk info` | Show detailed info about a disk or volume |
| `umac disk eject` | Eject a disk or volume |

## 🧩 Library

```ts
import { Disk } from '@umac-js/disk'

const disk = new Disk()

const spaces = await disk.space()
const disks  = await disk.list()
const info   = await disk.info( '/dev/disk0' )

await disk.eject( '/Volumes/MyDrive' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/disk/library) for the full API.

## ⚙️ Requirements

- macOS (`diskutil` and `df`).

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/disk/)
- [CLI reference](https://umac.pigeonposse.com/plugins/disk/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/disk/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
