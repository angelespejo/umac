---
title: Image
description: "Native macOS image analysis, OCR, conversion, QR, icons and background removal."
order: 9
pageClass: plugin-page
---

![umac banner](/banner.png)

# Image

`@umac-js/image` brings Apple's native imaging frameworks to the terminal and TypeScript: extract text with Vision OCR, describe and classify images, detect faces/people/animals/barcodes/salient regions/documents/poses, compare images by feature prints, extract palettes, convert and transform images, blur faces, generate QR codes, build `.icns` icons and remove backgrounds.

## Features

- Metadata (dimensions, format, color profile, DPI, EXIF/GPS/TIFF) with `info`.
- Native description (`--describe`), classification labels, palette extraction and aesthetics score.
- Vision OCR with languages, fast mode, custom words, language correction and bounding boxes.
- Detectors for faces (landmarks and quality), humans, animals, barcodes/QR, saliency, documents and poses.
- Image comparison with Vision feature prints.
- Convert/transform: formats, quality, resize/fit, crop, rotate, flip, padding, metadata stripping.
- Blur faces for privacy, generate QR codes and create macOS `.icns` icons.
- Remove image backgrounds to transparent PNG (macOS 14+).

## Requirements

- macOS 12 or later for Vision analysis, OCR, detection and comparison.
- macOS 14+ for `remove-bg`.
- macOS 15+ for `--aesthetics`.
- No third-party APIs or network calls: everything runs locally.

## Documentation

- [CLI reference](/plugins/image/cli)
- [Library reference](/plugins/image/library)
