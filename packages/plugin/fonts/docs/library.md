---
title: Library
description: "TypeScript API for @umac-js/fonts."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Fonts library

## Installation

```bash
npm install @umac-js/fonts
# or
pnpm add @umac-js/fonts
```

```ts
import { Fonts } from '@umac-js/fonts'

const fonts = new Fonts()

const all = await fonts.list()
const matches = await fonts.search( 'helvetica' )
const info = await fonts.info( '/Library/Fonts/Arial.ttf' )

await fonts.install( [ '~/Downloads/MyFont.ttf' ] )
await fonts.uninstall( 'MyFont' )

const userDir = await fonts.dir()
```

## Classes

- `Fonts`: exposes `list()`, `search(query)`, `info(path)`, `install(paths)`, `uninstall(name)`, `dir()`, `directories` and `userDirectory`. Pass `directories` in the constructor to override the scanned directories.

## Functions

`getDefaultFontDirectories()`, `isFontFile(path)`, `parseMdlFonts(output)` and `FONT_EXTENSIONS` are exported from the package.

## Types

`FontInfo`, `FontInfoDetails`, `FontDirectory`, `FontDirectoryInfo`, `FontOrigin`, `FontInstallResult`, `FontUninstallResult` and `FontsOptions` are exported from the package.

## Related

- [CLI reference](/plugins/fonts/cli)
- [Plugin overview](/plugins/fonts/)
