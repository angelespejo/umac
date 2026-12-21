---
title: CLI
description: "Native macOS PDF utilities built on PDFKit, CoreGraphics and Vision."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# PDF CLI

`@umac-js/pdf` provides the `umac pdf` command. Installing the package from npm also includes the standalone `umac-pdf` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac pdf --help
```

<!-- @umac:cli -->

## Notes

- Page selections are 1-based and inclusive, e.g. `--pages 1-3,5`. Out-of-range pages, malformed ranges and duplicate pages are rejected.
- `--password` unlocks encrypted input PDFs. `encrypt` uses `--user-password` and `--owner-password`; if only one is given, it is used for both roles. Pass a different `--owner-password` if you want permission restrictions to be enforced when opening with the user password (PDFKit treats equal user/owner passwords as owner access).
- If no `--allow-*` flag is passed to `encrypt`, all permissions are granted. When one or more `--allow-*` flags are passed, only those permissions are granted (PDF permissions are cumulative supersets as defined by the PDF specification).
- Default outputs are written next to the input with a suffix: `<name>-metadata.pdf`, `<name>-merged.pdf`, `<name>-split/`, `<name>-rotated.pdf`, `<name>-images.pdf`, `<name>-optimized.pdf`, `<name>-watermarked.pdf`, `<name>-encrypted.pdf` and `<name>-decrypted.pdf`.
- Writes are atomic. Passing `-o` with the same path as the input safely replaces the original after the new file has been written.
- `extract` writes `<name>-page-<n>.png` (or `.jpg`) next to the input when no output is given. With `-o`, a single selected page accepts an image file path, while multiple pages require a directory.
- `watermark` accepts text as a positional argument or `--text`, or an image with `--image`. Text stays vector and selectable in the output. Selected pages are rewritten into a new PDF; the original file is not modified.
- `optimize` uses PDFKit write options (`PDFDocumentOptimizeImagesForScreenOption`, `PDFDocumentSaveImagesAsJPEGOption`, `PDFDocumentBurnInAnnotationsOption`). The actual size reduction depends on the images in the PDF; some PDFs may not shrink.
- Add `--json` to every command for machine-readable output.

Any command that takes an input PDF accepts `-` to read the PDF from stdin. Text-based outputs work with `--json` for piping.
