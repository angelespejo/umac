[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/print/)

# @umac-js/print

[![npm](https://img.shields.io/npm/v/@umac-js/print?style=flat-square)](https://www.npmjs.com/package/@umac-js/print) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/print/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> List printers, submit print jobs, check status and cancel jobs with CUPS.

## ✨ Features

- List configured printers and the default destination.
- Submit files with printer, copies, landscape and duplex options.
- List queued print jobs.
- Show printer status.
- Cancel a job or all queued jobs.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac print --help
```

Or run it without installing:

```bash
npx umac print --help
```

The standalone `umac-print` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/print
# or
pnpm add @umac-js/print
# or
yarn add @umac-js/print
# or
bun add @umac-js/print
```

## 🚀 Quick start

```bash
# List configured printers
umac print printers
# List printers as JSON
umac print printers --json
# Print using the default printer
umac print print document.pdf
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac print printers` | List available CUPS printers and the default destination |
| `umac print print` | Submit a file to a printer with lp |
| `umac print jobs` | List queued print jobs |
| `umac print status` | Show printer status |
| `umac print cancel` | Cancel a print job or all queued jobs |

## 🧩 Library

```ts
import { Print } from '@umac-js/print'

const print = new Print()

const { printers, default: defaultPrinter } = await print.printers()
const statuses = await print.status()
const jobs = await print.jobs()

const job = await print.print( '~/Documents/report.pdf', {
	printer   : 'Office',
	copies    : 2,
	landscape : false,
	duplex    : true,
} )

await print.cancel( job.job ?? 'Office-42' )
await print.cancel( 'all' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/print/library) for the full API.

## ⚙️ Requirements

- macOS.
- CUPS configured with at least one printer for printing commands.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/print/)
- [CLI reference](https://umac.pigeonposse.com/plugins/print/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/print/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
