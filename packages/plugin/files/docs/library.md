---
title: Library
description: "TypeScript API for @umac-js/files."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Files library

## Installation

```bash
npm install @umac-js/files
# or
pnpm add @umac-js/files
```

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

## Classes

- `Files`: exposes `info(path)`, `size(path)`, `reveal(path)`, `trash(paths)`, `tags(path, tags?)`, `checksum(path)`, `compress(output, paths)`, `uncompress(archive, output?)` and `duplicates(dir)`.

## Types

`FileInfo`, `FileType`, `FileSizeResult`, `RevealResult`, `TrashResult`, `ChecksumResult`, `CompressResult`, `UncompressResult` and `DuplicateGroup` are exported from the package.

## Related

- [CLI reference](/plugins/files/cli)
- [Plugin overview](/plugins/files/)
