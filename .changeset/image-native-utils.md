---
'umac': patch
'@umac-js/image': patch
---

# Add native image utilities to `umac image`

Expand `@umac-js/image` with offline, native macOS utilities built on Vision, CoreImage, ImageIO, AppKit, `sips` and `iconutil`.

- `umac image info <input>`: metadata plus optional `--describe`, `--palette`, `--labels`, `--ocr`, `--faces`, `--humans`, `--animals`, `--barcodes`, `--saliency`, `--aesthetics` and `--all` sections.
- `umac image ocr <input> [output]`: Vision OCR with languages, fast mode, custom words, language detection, line boxes and `.txt` / `.json` output.
- `umac image detect <type> <input>`: `faces`, `humans`, `animals`, `barcodes`, `saliency`, `document` and `pose` detectors (or `all` / comma-separated lists).
- `umac image compare <a> <b...>`: pairwise image similarity using Vision feature prints.
- `umac image convert <input> [output]`: format conversion, quality, resize/fit, crop, rotate, flip, padding, background color and metadata stripping.
- `umac image blur-faces <input> [output]`: face detection with pixelation or blur for privacy.
- `umac image qr <text> [output]`: QR code generation with size, margin and error correction level.
- `umac image icon <input> [output]`: `.icns` generation with `sips` and `iconutil`.
- Library API extended with matching `Image` methods and exported TypeScript types.
- Unit tests for palette extraction, analysis normalizers, conversion pipeline and tool wrappers.
