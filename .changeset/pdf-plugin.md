---
'umac': minor
'@umac-js/pdf': minor
---

# Add native PDF plugin

- New `@umac-js/pdf` plugin (`umac pdf` and standalone `umac-pdf`) built on public Apple frameworks: PDFKit, CoreGraphics, AppKit, ImageIO and Vision, with no external dependencies.
- Commands: `info`, `text` (with `--ocr`/`--ocr-all` Vision OCR), `search`, `outline`, `metadata`, `merge`, `split`, `extract` (render pages to PNG/JPEG), `rotate`, `from-images`, `optimize`, `watermark` (text/image, opacity, rotation, tiling), `encrypt` (passwords and granular permissions) and `decrypt`.
- Common flags: `--password`, `--pages` (1-based inclusive ranges), `-o/--output` and `--json`. Atomic writes keep originals safe when overwriting.
- New typed `Pdf` library API with exported options/results types.
- Documentation pages, generated README and registration in the `umac` CLI and docs site.
