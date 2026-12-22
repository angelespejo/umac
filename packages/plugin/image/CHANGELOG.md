# @umac-js/image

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

- Updated dependencies []:
  - @umac-js/utils@3.2.1

## 3.2.0

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@3.2.0

## 3.1.1

### Patch Changes

- [`bb541ce`](https://github.com/angelespejo/umac/commit/bb541cedac01a19c8b079a7f8f43245af50cdb43) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add native image utilities to `umac image`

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

- [`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0) Thanks [@angelespejo](https://github.com/angelespejo)! - # Patch release

  Synchronize all packages at the next patch version and include internal tooling script updates.

- Updated dependencies [[`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0)]:
  - @umac-js/utils@3.1.1

## 3.1.0

### Minor Changes

- [#4](https://github.com/angelespejo/umac/pull/4) [`7d9b60d`](https://github.com/angelespejo/umac/commit/7d9b60d1ee0773b56efc0a1a761a2e6efdda6aee) Thanks [@angelespejo](https://github.com/angelespejo)! - # Harden dependencies, audit installs and synchronize package versions

  - Pin every dependency and override to an exact version and enforce it in `pnpm test`.
  - Run `pnpm audit --audit-level=high` before development installs and in CI.
  - Update direct dependencies and transitive overrides, reaching zero known vulnerabilities.
  - Replace `@jxa/run` with a local implementation based on the shared `run` helper.
  - Configure changesets `fixed` group so all workspace packages always share the same version.
  - Prepare GitHub Actions for npm Trusted Publishing (OIDC).

### Patch Changes

- Updated dependencies [[`7d9b60d`](https://github.com/angelespejo/umac/commit/7d9b60d1ee0773b56efc0a1a761a2e6efdda6aee)]:
  - @umac-js/utils@3.1.0

## 2.4.0

### Minor Changes

- [#2](https://github.com/angelespejo/umac/pull/2) [`b3162d3`](https://github.com/angelespejo/umac/commit/b3162d337e19ce255daede716f0798f344cd663f) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add `umac image remove-bg`

  New `@umac-js/image` plugin with the `image` command (`img` alias) to remove image backgrounds using Apple's Vision framework on macOS 14 (Sonoma) or later.

  - `umac image remove-bg <input> [output]` writes a transparent PNG.
  - By default the output is saved next to the input as `<name>-no-bg.png`.
  - Accepts a positional output path or `-o, --output <path>`.
  - Validates the input image, macOS version and `.png` output extension, and reports readable errors.
  - Supports `--json` output with the resolved input and output paths.
