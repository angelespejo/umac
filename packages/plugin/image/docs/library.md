---
title: Library
description: "TypeScript API for @umac-js/image."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Image library

## Installation

```bash
npm install @umac-js/image
# or
pnpm add @umac-js/image
```

```ts
import { Image } from '@umac-js/image'

const image = new Image()

const info = await image.info( 'photo.jpg', {
	describe : true,
	palette  : { colors: 5 },
} )

const text  = await image.ocr( 'screenshot.png', { lang: [ 'en-US' ] } )
const faces = await image.detect( 'photo.jpg', 'faces', { landmarks: true } )
const sim   = await image.compare( [ 'a.jpg', 'b.jpg' ] )

const converted = await image.convert( 'image.png', 'image.jpg', {
	format  : 'jpeg',
	quality : 85,
	width   : 1200,
} )

await image.blurFaces( 'photo.jpg', 'photo-blurred.png' )
await image.qr( 'https://example.com', 'qr.png' )
await image.icon( 'artwork.png', 'AppIcon.icns' )
await image.removeBackground( 'portrait.jpg' )
```

## Methods

- `info(input, options?)`, `describe(input, options?)`, `palette(input, colors?)`.
- `ocr(input, options?)`, `listOcrLanguages(fast?)`, `detect(input, types, options?)`, `compare(inputs)`.
- `convert(input, output?, options?)`, `blurFaces(input, output?, options?)`, `qr(text, output?, options?)`, `icon(input, output?)`, `removeBackground(input, output?)`.

All option and result types are exported from `@umac-js/image`.

## Related

- [CLI reference](/plugins/image/cli)
- [Plugin overview](/plugins/image/)
