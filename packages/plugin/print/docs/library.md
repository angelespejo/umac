---
title: Library
description: "TypeScript API for @umac-js/print."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Print library

## Installation

```bash
npm install @umac-js/print
# or
pnpm add @umac-js/print
```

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

## Classes

- `Print`: exposes `printers()`, `status()`, `jobs()`, `print(file, options?)` and `cancel(target?)`.

## Functions

`parsePrinterStatusLine(line)`, `parsePrintersOutput(output)`, `parseJobLine(line)` and `parseStatusOutput(output)` are exported from the package.

## Types

`PrinterInfo`, `PrinterStatus`, `PrintersResult`, `PrintJob`, `PrintOptions`, `PrintResult` and `CancelResult` are exported from the package.

## Related

- [CLI reference](/plugins/print/cli)
- [Plugin overview](/plugins/print/)
