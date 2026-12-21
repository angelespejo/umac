---
title: CLI
description: "Native macOS image analysis, OCR, conversion, QR, icons and background removal."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Image CLI

`@umac-js/image` provides the `umac image` command. Installing the package from npm also includes the standalone `umac-image` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac image --help
```

<!-- @umac:cli -->

## Notes

Add `--json` for structured output. Bounding boxes are returned both normalized (`box`) and in pixels (`pixelBox`). `convert` defaults to `<name>-converted.<ext>`, `blur-faces` to `<name>-blurred.<ext>`, `qr` to `qr.png` and `icon` to `<name>.icns`.

New in this release: OCR `--boxes`, `--layout` and `--tables` for bounding boxes, row/column layout and table extraction; `enhance` (upscale/denoise/sharpen); `annotate` (rectangles, arrows and text); `compare --diff <path>` for a visual diff image. Commands accepting an image path support `-` to read stdin.

Validate the feature set with the commands above and `--json` for structured output.
