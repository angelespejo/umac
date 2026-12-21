[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/files/)

# @umac-js/files

[![npm](https://img.shields.io/npm/v/@umac-js/files?style=flat-square)](https://www.npmjs.com/package/@umac-js/files) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/files/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Inspect, tag, trash, compress and find duplicate files on macOS.

## ✨ Features

- Show file metadata, type, dates and Finder tags.
- Calculate the size of files and directories.
- Reveal files in Finder and move them to the Trash.
- Read and write Finder tags.
- Compute SHA-256 checksums.
- Compress and extract ZIP or tar archives.
- Find duplicate files by size and SHA-256.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac files --help
```

Or run it without installing:

```bash
npx umac files --help
```

The standalone `umac-files` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/files
# or
pnpm add @umac-js/files
# or
yarn add @umac-js/files
# or
bun add @umac-js/files
```

## 🚀 Quick start

```bash
# Inspect a file
umac files info ~/Documents/report.pdf
# Inspect a file as JSON
umac files info ~/Documents/report.pdf --json
# Show directory size
umac files size ~/Downloads
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac files info` | Show file metadata, type and Finder tags |
| `umac files size` | Show the size of a file or directory |
| `umac files reveal` | Reveal a file or folder in Finder |
| `umac files trash` | Move files or folders to the Trash |
| `umac files tags` | Read or set Finder tags |
| `umac files checksum` | Compute the SHA-256 checksum of a file |
| `umac files compress` | Compress files or folders into a ZIP archive |
| `umac files uncompress` | Extract a ZIP or tar archive |
| `umac files duplicates` | Find duplicate files by size and SHA-256 |

## 🧩 Library

```ts
import { Files } from '@umac-js/files'

const files = new Files()

const info = await files.info( '~/Documents/report.pdf' )
const size = await files.size( '~/Downloads' )

await files.reveal( '~/Desktop' )
await files.trash( [ '~/tmp/a.txt' ] )

const tags = await files.tags( '~/Documents/report.pdf' )
await files.tags( '~/Documents/report.pdf', [ 'Work', 'Urgent' ] )

const checksum = await files.checksum( '~/Downloads/file.iso' )
await files.compress( 'backup.zip', [ '~/Documents' ] )
await files.uncompress( 'backup.zip', '~/restore' )

const groups = await files.duplicates( '~/Downloads' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/files/library) for the full API.

## ⚙️ Requirements

- macOS.
- Finder tags use Spotlight metadata (`mdls`) and Foundation resource values.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/files/)
- [CLI reference](https://umac.pigeonposse.com/plugins/files/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/files/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
