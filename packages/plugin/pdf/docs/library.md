---
title: Library
description: "TypeScript API for @umac-js/pdf."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# PDF library

## Installation

```bash
npm install @umac-js/pdf
# or
pnpm add @umac-js/pdf
```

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

## Classes

- `Pdf`: exposes all PDF operations. Every method validates inputs, resolves paths (`~/` supported) and writes outputs atomically.

## Methods

- `info(input, options?)`: metadata, file size, page sizes/rotations, version, encryption state and permissions.
- `text(input, options?)`: extract text from selected pages. Use `ocr: true` for pages with no selectable text or `ocrAll: true` to force Vision OCR.
- `search(input, query, options?)`: find text occurrences with page number and bounds. Use `caseSensitive: true` for exact case.
- `outline(input, options?)`: read the PDF bookmark tree.
- `metadata(input, options?)`: read metadata.
- `metadata(input, output?, fields, options?)`: write metadata fields (`title`, `author`, `subject`, `keywords`, `creator`, `producer`). Use `null` to remove a field.
- `merge(inputs, output?, options?)`: merge PDFs; default output is `<first-name>-merged.pdf`.
- `split(input, output?, options?)`: split into individual pages, page chunks (`chunk`), or extract selected pages into one PDF (`pages` without `each`/`chunk`).
- `extractPages(input, pages, output?, options?)`: convenience wrapper around `split` for extracting pages into one PDF.
- `rotate(input, degrees, output?, options?)`: rotate selected pages; `degrees` must be a multiple of 90.
- `toImages(input, output?, options?)`: render pages to PNG/JPEG with `dpi`, `quality`, `background` and `pages`.
- `fromImages(images, output?, options?)`: create a PDF from images with `pageSize` (`fit`, `a4`, `letter`), `margin` and `background`.
- `optimize(input, output?, options?)`: use PDFKit screen/JPEG optimization and optional annotation burn-in; returns before/after sizes.
- `encrypt(input, output?, options?)`: set user/owner passwords and a permissions bitmask (`PDFAccessPermissions` bits).
- `decrypt(input, output?, options?)`: remove encryption from an encrypted PDF.
- `watermark(input, output?, options?)`: add a text or image watermark with `opacity`, `position`, `rotation`, `fontSize`, `color`, `pages`, `tile` and `password`.

## Types

`PdfInfo`, `PdfPageInfo`, `PdfPermissions`, `PdfMetadata`, `PdfMetadataFields`, `PdfTextResult`, `PdfTextOptions`, `PdfSearchResult`, `PdfSearchOptions`, `PdfOutlineItem`, `PdfOutlineResult`, `PdfMetadataWriteResult`, `PdfMergeResult`, `PdfSplitResult`, `PdfSplitOptions`, `PdfExtractResult`, `PdfExtractOptions`, `PdfImageFormat`, `PdfFromImagesOptions`, `PdfFromImagesResult`, `PdfOptimizeOptions`, `PdfOptimizeResult`, `PdfEncryptOptions`, `PdfDecryptOptions`, `PdfWatermarkOptions`, `PdfWatermarkResult`, `PdfWatermarkPosition`, `PdfPasswordOptions` and `PageSpec` are exported from the package.

## Notes

- `permissions` in `encrypt` is a bitmask: `1` low-quality printing, `2` high-quality printing, `4` document changes, `8` page assembly, `16` content copying, `32` content accessibility, `64` commenting, `128` form field entry. Omit it to allow all permissions. Provide a different `ownerPassword` than `userPassword` if permission restrictions should apply when opening with the user password.
- Page selections are 1-based inclusive strings (`'1-3,5'`) or arrays of page numbers (`[1, 2, 5]`).
- Outputs default to a sibling file with a suffix. Writes go to a temporary file and are atomically moved/replaced into place.
- Watermarked pages are rewritten with vector text preserved; original files are never modified.
- PDFKit does not repair corrupt PDFs, linearize files or provide qpdf/Ghostscript-level compression. Optimization effectiveness depends on the source PDF.

## Related

- [CLI reference](/plugins/pdf/cli)
- [Plugin overview](/plugins/pdf/)
