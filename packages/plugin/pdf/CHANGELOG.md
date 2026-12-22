# @umac-js/pdf

## 3.3.2

### Patch Changes

- Fix nested command help examples inheriting the plugin command prefix (for example `umac network port ...`).

- Updated dependencies []:
  - @umac-js/utils@3.3.2

## 3.3.1

### Patch Changes

- Restore the release workflow to a macOS ARM64 runner so binarium builds both arm64 and x64 binaries; add a workflow regression test and AGENTS release rules.

- Updated dependencies []:
  - @umac-js/utils@3.3.1

## 3.3.0

### Minor Changes

- Add new plugins (audio, bluetooth, calendar, defaults, files, fonts, launch, network, print, reminders, speech, video, window), expand existing plugins (display, image, finder, interacting, appearance, system, terminal, notes, messages, pdf) and add schema, completions, piping and MCP support.

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@3.3.0

## 3.2.1

### Patch Changes

- [`767c1a5`](https://github.com/angelespejo/umac/commit/767c1a553934c04cef74a4fc5cea6c8ca37a4ad5) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add native PDF plugin

  - New `@umac-js/pdf` plugin (`umac pdf` and standalone `umac-pdf`) built on public Apple frameworks: PDFKit, CoreGraphics, AppKit, ImageIO and Vision, with no external dependencies.
  - Commands: `info`, `text` (with `--ocr`/`--ocr-all` Vision OCR), `search`, `outline`, `metadata`, `merge`, `split`, `extract` (render pages to PNG/JPEG), `rotate`, `from-images`, `optimize`, `watermark` (text/image, opacity, rotation, tiling), `encrypt` (passwords and granular permissions) and `decrypt`.
  - Common flags: `--password`, `--pages` (1-based inclusive ranges), `-o/--output` and `--json`. Atomic writes keep originals safe when overwriting.
  - New typed `Pdf` library API with exported options/results types.
  - Documentation pages, generated README and registration in the `umac` CLI and docs site.

- Updated dependencies []:
  - @umac-js/utils@3.2.1
