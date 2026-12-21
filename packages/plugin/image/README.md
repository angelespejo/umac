[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/image/)

# @umac-js/image

[![npm](https://img.shields.io/npm/v/@umac-js/image?style=flat-square)](https://www.npmjs.com/package/@umac-js/image) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/image/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Native macOS image analysis, OCR, conversion, QR, icons and background removal.

## ✨ Features

- Metadata (dimensions, format, color profile, DPI, EXIF/GPS/TIFF) with `info`.
- Native description (`--describe`), classification labels, palette extraction and aesthetics score.
- Vision OCR with languages, fast mode, custom words, language correction and bounding boxes.
- Detectors for faces (landmarks and quality), humans, animals, barcodes/QR, saliency, documents and poses.
- Image comparison with Vision feature prints.
- Convert/transform: formats, quality, resize/fit, crop, rotate, flip, padding, metadata stripping.
- Blur faces for privacy, generate QR codes and create macOS `.icns` icons.
- Remove image backgrounds to transparent PNG (macOS 14+).

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac image --help
```

Or run it without installing:

```bash
npx umac image --help
```

The standalone `umac-image` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/image
# or
pnpm add @umac-js/image
# or
yarn add @umac-js/image
# or
bun add @umac-js/image
```

## 🚀 Quick start

```bash
# Save as image-no-bg.png next to the original
umac image remove-bg image.jpg
# Save to a custom path
umac image remove-bg image.jpg result.png
# Save to a custom path using the output flag
umac image remove-bg image.jpg -o result.png
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac image remove-bg` | Remove the background of an image and save it as a transparent PNG (macOS 14+) |
| `umac image info` | Show image metadata and optional native analysis sections |
| `umac image ocr` | Extract all readable text from an image using Vision OCR |
| `umac image detect` | Run native Vision detectors (faces, humans, animals, barcodes, saliency, document, pose) |
| `umac image compare` | Compare images using Vision feature prints |
| `umac image convert` | Convert and transform an image (format, resize, crop, rotate, flip, pad, strip metadata) |
| `umac image blur-faces` | Detect faces and pixelate or blur them for privacy |
| `umac image qr` | Generate a QR code image using CoreImage |
| `umac image icon` | Create a macOS .icns icon from an image |
| `umac image enhance` | Upscale, denoise and sharpen an image with CoreImage |
| `umac image annotate` | Draw rectangles, arrows and text on an image |

## 🧩 Library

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

See the [library reference](https://umac.pigeonposse.com/plugins/image/library) for the full API.

## ⚙️ Requirements

- macOS 12 or later for Vision analysis, OCR, detection and comparison.
- macOS 14+ for `remove-bg`.
- macOS 15+ for `--aesthetics`.
- No third-party APIs or network calls: everything runs locally.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/image/)
- [CLI reference](https://umac.pigeonposse.com/plugins/image/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/image/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
