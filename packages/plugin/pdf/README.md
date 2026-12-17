[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/pdf/)

# @umac-js/pdf

[![npm](https://img.shields.io/npm/v/@umac-js/pdf?style=flat-square)](https://www.npmjs.com/package/@umac-js/pdf) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/pdf/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Native macOS PDF utilities built on PDFKit, CoreGraphics and Vision.

## ✨ Features

- Inspect PDF metadata, page sizes, version, encryption state and permissions.
- Extract selectable text and optionally run Vision OCR on scanned pages.
- Search text across pages with match bounds and read PDF outlines/bookmarks.
- Read and update document metadata (title, author, subject, keywords, creator, producer).
- Merge PDFs, split or extract pages, and rotate pages in 90° increments.
- Create PDFs from images with `fit`, `a4` or `letter` pages, margins and background color.
- Render pages to PNG or JPEG at a configurable DPI, quality and background color.
- Optimize images with PDFKit write options and burn annotations into page content.
- Add text or image watermarks with opacity, position, rotation, tiling and page selection.
- Encrypt PDFs with user/owner passwords and granular permissions, and decrypt them.
- Atomic writes that never corrupt the original file when overwriting.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac pdf --help
```

Or run it without installing:

```bash
npx umac pdf --help
```

The standalone `umac-pdf` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/pdf
# or
pnpm add @umac-js/pdf
# or
yarn add @umac-js/pdf
# or
bun add @umac-js/pdf
```

## 🚀 Quick start

```bash
# Show PDF information and metadata
umac pdf info document.pdf
# Show PDF information as JSON
umac pdf info document.pdf --json
# Print all selectable text
umac pdf text document.pdf
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac pdf info` | Show PDF metadata, page sizes, encryption state and permissions |
| `umac pdf text` | Extract text from a PDF, optionally using Vision OCR for scanned pages |
| `umac pdf search` | Search for text in a PDF and report match bounds |
| `umac pdf outline` | Show the PDF outline or bookmarks |
| `umac pdf metadata` | Read or update PDF metadata (title, author, subject, keywords, creator, producer) |
| `umac pdf merge` | Merge multiple PDF files into one |
| `umac pdf split` | Split a PDF into pages or extract selected pages |
| `umac pdf extract` | Render PDF pages to PNG or JPEG images |
| `umac pdf rotate` | Rotate PDF pages by a multiple of 90 degrees |
| `umac pdf from-images` | Create a PDF from one or more images |
| `umac pdf optimize` | Optimize a PDF with PDFKit image options (macOS 13.4+) |
| `umac pdf watermark` | Add a text or image watermark to PDF pages |
| `umac pdf encrypt` | Encrypt a PDF with passwords and optional permissions |
| `umac pdf decrypt` | Remove password encryption from a PDF |

## 🧩 Library

```ts
import { Pdf } from '@umac-js/pdf'

const pdf = new Pdf()

const info = await pdf.info( 'document.pdf' )
console.log( info.pageCount, info.metadata.title )

const text   = await pdf.text( 'scan.pdf', { pages: '1-2', ocr: true } )
const found  = await pdf.search( 'document.pdf', 'invoice', { pages: '1-3' } )
const outline = await pdf.outline( 'book.pdf' )

const metadata = await pdf.metadata( 'document.pdf' )
await pdf.metadata( 'document.pdf', 'report.pdf', {
	title    : 'Quarterly report',
	author   : 'Angelo',
	keywords : [ 'report', 'pdf' ],
} )

await pdf.merge( [ 'a.pdf', 'b.pdf' ], 'combined.pdf' )
await pdf.split( 'document.pdf', 'parts', { chunk: 2 } )
await pdf.extractPages( 'document.pdf', '1-3', 'excerpt.pdf' )
await pdf.rotate( 'document.pdf', 90, 'rotated.pdf', { pages: '1' } )

await pdf.toImages( 'document.pdf', 'pages', {
	pages   : '1-2',
	format  : 'jpeg',
	dpi     : 150,
	quality : 90,
} )

await pdf.fromImages( [ 'page1.png', 'page2.png' ], 'scan.pdf', {
	pageSize   : 'a4',
	margin     : 36,
	background : '#ffffff',
} )

const optimized = await pdf.optimize( 'document.pdf', 'small.pdf', {
	screen          : true,
	jpeg            : true,
	burnAnnotations : false,
} )
console.log( optimized.savedBytes, optimized.savedPercent )

await pdf.watermark( 'document.pdf', 'watermarked.pdf', {
	text     : 'CONFIDENTIAL',
	opacity  : 0.25,
	rotation : 45,
	position : 'center',
	pages    : '1-3',
} )

await pdf.encrypt( 'document.pdf', 'protected.pdf', {
	userPassword  : 'secret',
	ownerPassword : 'owner',
	permissions   : 0b01010000, // allow copying (and content accessibility)
} )
await pdf.decrypt( 'protected.pdf', 'unlocked.pdf', { password: 'secret' } )
```

See the [library reference](https://umac.pigeonposse.com/plugins/pdf/library) for the full API.

## ⚙️ Requirements

- macOS. Uses public system frameworks: PDFKit, AppKit, CoreGraphics, ImageIO and Vision.
- Vision OCR requires macOS 12 or later.
- `optimize` image options (`--screen`, `--jpeg`) require macOS 13.4 or later; `--burn-annotations` requires macOS 13 or later.
- Encryption permissions require macOS 12 or later.
- Scanned PDFs have no selectable text; use `--ocr` with `text` or `umac pdf text`.
- PDFKit is not a PDF repair or linearization tool. It does not fix corrupt PDFs or apply qpdf/Ghostscript-level recompression.
- Watermarking selected pages rewrites their content stream into a new PDF (text stays vector/selectable); interactive annotations/links on those pages are flattened. The original file is left untouched.
- Complex interactive forms and digital signatures are not edited.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/pdf/)
- [CLI reference](https://umac.pigeonposse.com/plugins/pdf/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/pdf/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
