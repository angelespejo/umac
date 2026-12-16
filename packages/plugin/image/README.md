# @umac-js/image

[![Web](https://img.shields.io/badge/Web-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com)
[![About Us](https://img.shields.io/badge/About%20Us-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com/about)
[![Donate](https://img.shields.io/badge/Donate-pink?style=for-the-badge&logoColor=white)](https://pigeonposse.com/contribute)
[![Twitter](https://img.shields.io/badge/Twitter-black?style=for-the-badge&logoColor=white&logo=twitter)](https://twitter.com/pigeonposse_)
[![Instagram](https://img.shields.io/badge/Instagram-black?style=for-the-badge&logoColor=white&logo=instagram)](https://www.instagram.com/pigeon.posse/)
[![Medium](https://img.shields.io/badge/Medium-black?style=for-the-badge&logoColor=white&logo=medium)](https://medium.com/@pigeonposse)

[![BANNER](https://github.com/angelespejo/umac//blob/main/docs/public/banner.png?raw=true)](https://github.com/angelespejo/umac)

[![License](https://img.shields.io/github/license/pigeonposse/umac?style=for-the-badge&color=green&logoColor=white)](/LICENSE)
[![Version](https://img.shields.io/npm/v/umac?style=for-the-badge&color=blue&label=Version)](https://www.npmjs.com/package/umac)


MacOS image utils

## Table of contents

- [🍎 umac (toolkit)](#-umac-toolkit)
- [🗝 Prerequisites](#-prerequisites)
- [🚀 Quick start](#-quick-start)
  - [JavaScript / TypeScript library](#javascript--typescript-library)
  - [CLI](#cli)
  - [Use Executable](#use-executable)
- [🔑 Installation](#-installation)
- [➕ More](#-more)
- [👨‍💻 Development](#-development)
- [❤️ Donate](#-donate)
- [📜 License](#-license)
- [✨ About us](#-about-us)


## 🍎 umac (toolkit)

**umac** is a toolkit with terminal utilities for **macOS** 🍎: install apps, force close apps, clear cache, add desk notifications, change shell, and more.

[Read more](https://github.com/angelespejo/umac/)

## 🗝 Prerequisites

- A system based on **DarwinOS**, that is, any **Apple** computer 🍎

## 🚀 Quick start

### JavaScript / TypeScript library

You can also use `umac` as a **JS** / **TS** library directly in your project.

### CLI

Quickly run the command line with:

```bash
npx umac <command> [...flags]
```

### Use Executable

You can download the binary directly from the [releases](https://github.com/angelespejo/umac/releases) section


## 🔑 Installation

```bash 
npm install @umac-js/image
# or
pnpm install @umac-js/image
# or
yarn add @umac-js/image
# or
bun add @umac-js/image
# or
deno add @umac-js/image
```

## ⚙️ Usage

All utilities run **natively and offline** using macOS frameworks (Vision, CoreImage, ImageIO, AppKit) and built-in tools (`sips`, `iconutil`). No third-party APIs or network calls are used. The alias `umac img` works too.

### Image metadata and analysis

```bash
# Basic metadata: dimensions, format, color, DPI, profile, EXIF/GPS/TIFF
umac image info image.jpg

# Native description summary (labels, text, faces, people, animals, barcodes, colors, aesthetics)
umac image info image.jpg --describe

# Specific analysis sections
umac image info image.jpg --palette --colors 6
umac image info screenshot.png --labels --top 5
umac image info screenshot.png --ocr --lang es-ES,en-US
umac image info photo.jpg --faces --landmarks --quality
umac image info photo.jpg --barcodes --humans --animals --saliency
umac image info photo.jpg --aesthetics
umac image info image.jpg --all --json
```

Requires macOS 12 or later for Vision analysis. Aesthetics scoring requires macOS 15 or later and is omitted from `--describe` / `--all` on older versions.

### OCR (text extraction)

```bash
umac image ocr screenshot.png
umac image ocr image.jpg result.txt
umac image ocr image.jpg result.json --lang es-ES,en-US
umac image ocr screenshot.png --fast --no-correction --custom-words umac,cli
umac image ocr --list-languages
```

Options: `--lang <codes>`, `--fast`, `--no-correction`, `--custom-words <words>`, `--min-height <0-1>`, `--auto-language` (macOS 13+), `--list-languages`, `-o, --output <path>` (`.txt` or `.json`). JSON includes lines with confidence and normalized/pixel bounding boxes.

### Detection

One command for all Vision detectors: `faces`, `humans`, `animals`, `barcodes`, `saliency`, `document`, `pose`.

```bash
umac image detect faces photo.jpg --landmarks --quality
umac image detect barcodes qr.png
umac image detect faces,barcodes photo.jpg --json
umac image detect all image.png
```

Results include normalized bounding boxes (`box`) and pixel boxes (`pixelBox`). `--landmarks` adds facial landmark region point counts and `--quality` adds face capture quality scores. `document` requires macOS 12 or later (results with zero confidence are omitted). `pose` reports body and hand pose joints.

### Compare images

```bash
umac image compare photo1.jpg photo2.jpg
umac image compare a.png b.png c.png --json
```

Uses Vision feature prints. Returns all pairs with raw `distance` (0 = identical, larger = more different) and `similarity` (`1 / (1 + distance)`).

### Convert and transform images

```bash
umac image convert image.png result.jpg --format jpeg --quality 85
umac image convert image.jpg --width 800
umac image convert image.jpg --width 800 --height 600 --fit cover
umac image convert image.jpg --max 1200
umac image convert image.jpg --crop 400x300 --crop-offset 20,40
umac image convert image.jpg --rotate 90 --flip horizontal
umac image convert image.png --pad 1200x1200 --background "#ffffff"
umac image convert photo.jpg --strip-metadata clean.jpg
```

Supported output formats: `png`, `jpeg`, `heic`, `tiff`, `gif`, `bmp`, `avif`, `jp2`. Pipeline order: rotate → flip → crop → resize → pad → strip metadata → encode. By default saves `<name>-converted.<ext>` next to the input.

### Blur faces (privacy)

```bash
umac image blur-faces photo.jpg
umac image blur-faces photo.jpg result.png --style blur --strength 30
```

Options: `--style pixelate|blur` (default `pixelate`), `--strength <n>` (pixel size or blur radius), `--margin <0-1>` (default `0.15`), `-o, --output <path>`. If no faces are detected the image is saved unchanged. Default output: `<name>-blurred.<ext>`.

### Generate QR codes

```bash
umac image qr "https://example.com"
umac image qr "hello" code.png --size 1024 --margin 4 --error-correction H
```

Options: `--size <px>` (32-4096, default 512), `--margin <modules>` (0-32, default 4), `--error-correction L|M|Q|H` (default `M`), `-o, --output <path>`. Default output: `qr.png` in the current directory. Decode QR codes with `umac image detect barcodes`.

### macOS icons

```bash
umac image icon artwork.png
umac image icon artwork.png AppIcon.icns
```

Generates all required icon sizes and packages them into a `.icns` file using `sips` and `iconutil`. Non-square images are center-cropped. Default output: `<name>.icns`.

### Remove background

Remove the background of an image using Apple's Vision framework and save it as a transparent PNG. Requires macOS 14 (Sonoma) or later.

```bash
umac image remove-bg image.jpg
# or
umac image remove-bg image.jpg result.png
# or
umac image remove-bg image.jpg -o result.png
```

By default, the result is saved next to the original as `image-no-bg.png`.

### JavaScript / TypeScript library

```ts
import { Image } from '@umac-js/image'

const image = new Image()

const info  = await image.info( 'image.jpg', { describe: true, palette: { colors: 5 } } )
const text  = await image.ocr( 'screenshot.png', { lang: [ 'es-ES' ] } )
const faces = await image.detect( 'photo.jpg', 'faces' )
const diff  = await image.compare( [ 'a.jpg', 'b.jpg' ] )
const out   = await image.convert( 'image.png', 'image.jpg', { format: 'jpeg', quality: 85 } )
const icon  = await image.icon( 'artwork.png' )
await image.blurFaces( 'photo.jpg' )
await image.qr( 'https://example.com' )
```

## ➕ More

- 🍎 [Umac](https://github.com/angelespejo/umac/tree/main/packages/umac)
- ⚒️ [Utils](https://github.com/angelespejo/umac/tree/main/packages/utils)
- 🔌 [Plugins](https://github.com/angelespejo/umac/tree/main/packages/plugin)
  - [App](https://github.com/angelespejo/umac/tree/main/packages/plugin/app)
  - [Appearance](https://github.com/angelespejo/umac/tree/main/packages/plugin/appearance)
  - [Cache](https://github.com/angelespejo/umac/tree/main/packages/plugin/cache)
  - [Desktop](https://github.com/angelespejo/umac/tree/main/packages/plugin/desktop)
  - [Disk](https://github.com/angelespejo/umac/tree/main/packages/plugin/disk)
  - [Doctor](https://github.com/angelespejo/umac/tree/main/packages/plugin/doctor)
  - [Finder](https://github.com/angelespejo/umac/tree/main/packages/plugin/finder)
  - [Image](https://github.com/angelespejo/umac/tree/main/packages/plugin/image)
  - [Interacting](https://github.com/angelespejo/umac/tree/main/packages/plugin/interacting)
  - [Messages](https://github.com/angelespejo/umac/tree/main/packages/plugin/messages)
  - [Notes](https://github.com/angelespejo/umac/tree/main/packages/plugin/notes)
  - [Open](https://github.com/angelespejo/umac/tree/main/packages/plugin/open)
  - [Run](https://github.com/angelespejo/umac/tree/main/packages/plugin/run)
  - [Shortcuts](https://github.com/angelespejo/umac/tree/main/packages/plugin/shortcuts)
  - [Spotlight](https://github.com/angelespejo/umac/tree/main/packages/plugin/spotlight)
  - [Terminal](https://github.com/angelespejo/umac/tree/main/packages/plugin/terminal)
  - [System](https://github.com/angelespejo/umac/tree/main/packages/plugin/system)
  - [Workflow](https://github.com/angelespejo/umac/tree/main/packages/plugin/workflow)


---

## 👨‍💻 Development

__umac__ is an open-source project and its development is open to anyone who wants to participate.

[![Issues](https://img.shields.io/badge/Issues-grey?style=for-the-badge)](https://github.com/angelespejo/umac/issues)
[![Pull requests](https://img.shields.io/badge/Pulls-grey?style=for-the-badge)]({{const.REPO_URL}}pulls)
[![Read more](https://img.shields.io/badge/Read%20more-grey?style=for-the-badge)]({{const.pkg.homepage}})

## ❤️ Donate

Help us to develop more interesting things.

[![Donate](https://img.shields.io/badge/Donate-grey?style=for-the-badge)](https://github.com/sponsors/angelespejo)

## 📜 License

This software is licensed with __[MIT](https://github.com/angelespejo/umac/blob/main/LICENSE)__.

[![Read more](https://img.shields.io/badge/Read-more-grey?style=for-the-badge)](https://github.com/angelespejo/umac/blob/main/LICENSE)

## ✨ About us

*PigeonPosse* is a __code development collective__ focused on creating practical and interesting tools that help developers and users enjoy a more agile and comfortable experience. Our projects cover various programming sectors and we do not have a thematic limitation in terms of projects.

[![More](https://img.shields.io/badge/Read-more-grey?style=for-the-badge)](https://github.com/pigeonposse)




---

[![Web](https://img.shields.io/badge/Web-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com)
[![About Us](https://img.shields.io/badge/About%20Us-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com/about)
[![Donate](https://img.shields.io/badge/Donate-pink?style=for-the-badge&logoColor=white)](https://pigeonposse.com/contribute)
[![Twitter](https://img.shields.io/badge/Twitter-black?style=for-the-badge&logoColor=white&logo=twitter)](https://twitter.com/pigeonposse_)
[![Instagram](https://img.shields.io/badge/Instagram-black?style=for-the-badge&logoColor=white&logo=instagram)](https://www.instagram.com/pigeon.posse/)
[![Medium](https://img.shields.io/badge/Medium-black?style=for-the-badge&logoColor=white&logo=medium)](https://medium.com/@pigeonposse)

<!--

██████╗ ██╗ ██████╗ ███████╗ ██████╗ ███╗   ██╗██████╗  ██████╗ ███████╗███████╗███████╗
██╔══██╗██║██╔════╝ ██╔════╝██╔═══██╗████╗  ██║██╔══██╗██╔═══██╗██╔════╝██╔════╝██╔════╝
██████╔╝██║██║  ███╗█████╗  ██║   ██║██╔██╗ ██║██████╔╝██║   ██║███████╗███████╗█████╗  
██╔═══╝ ██║██║   ██║██╔══╝  ██║   ██║██║╚██╗██║██╔═══╝ ██║   ██║╚════██║╚════██║██╔══╝  
██║     ██║╚██████╔╝███████╗╚██████╔╝██║ ╚████║██║     ╚██████╔╝███████║███████║███████╗
╚═╝     ╚═╝ ╚═════╝ ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝      ╚═════╝ ╚══════╝╚══════╝╚══════╝
█████╗█████╗█████╗█████╗█████╗█████╗█████╗█████╗█████╗                                  
╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝                                  
██╗   ██╗███╗   ███╗ █████╗  ██████╗                                                    
██║   ██║████╗ ████║██╔══██╗██╔════╝                                                    
██║   ██║██╔████╔██║███████║██║                                                         
██║   ██║██║╚██╔╝██║██╔══██║██║                                                         
╚██████╔╝██║ ╚═╝ ██║██║  ██║╚██████╗                                                    
 ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝ ╚═════╝                                                    

- Author: [Angelo](https://github.com/angelespejo)



-->

