---
title: PDF
description: "Native macOS PDF utilities built on PDFKit, CoreGraphics and Vision."
order: 14
pageClass: plugin-page
---

![umac banner](/banner.png)

# PDF

`@umac-js/pdf` provides native macOS PDF utilities from the terminal or TypeScript. It can inspect metadata, extract text (including Vision OCR for scanned pages), search, read outlines, edit metadata, merge, split, extract pages, rotate, create PDFs from images, render pages to PNG/JPEG, optimize, watermark, encrypt and decrypt PDFs. Everything runs locally using public Apple frameworks, with no external dependencies.

## Features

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

## Requirements

- macOS. Uses public system frameworks: PDFKit, AppKit, CoreGraphics, ImageIO and Vision.
- Vision OCR requires macOS 12 or later.
- `optimize` image options (`--screen`, `--jpeg`) require macOS 13.4 or later; `--burn-annotations` requires macOS 13 or later.
- Encryption permissions require macOS 12 or later.
- Scanned PDFs have no selectable text; use `--ocr` with `text` or `umac pdf text`.
- PDFKit is not a PDF repair or linearization tool. It does not fix corrupt PDFs or apply qpdf/Ghostscript-level recompression.
- Watermarking selected pages rewrites their content stream into a new PDF (text stays vector/selectable); interactive annotations/links on those pages are flattened. The original file is left untouched.
- Complex interactive forms and digital signatures are not edited.

## Documentation

- [CLI reference](/plugins/pdf/cli)
- [Library reference](/plugins/pdf/library)
