---
title: Video
description: "Inspect, convert, trim and extract media from videos on macOS."
order: 2
pageClass: plugin-page
---

![umac banner](/banner.png)

# Video

`@umac-js/video` provides native macOS video utilities built on `avconvert`, `mdls`, and AVFoundation/ImageIO through JXA. It can inspect metadata, convert and trim with system presets, extract thumbnails and frames, and generate animated GIFs without external npm dependencies.

## Features

- Read duration, dimensions, frame rate, codecs and bitrate with `mdls` and AVFoundation.
- Convert videos with `avconvert` presets (aliases like `1280x720`, `960x540` or exact `Preset...` names).
- Trim videos with `--start` and `--duration`.
- Extract JPEG/PNG thumbnails at a timestamp.
- Extract frames at a count or fixed interval.
- Create animated GIFs with configurable fps and width.

## Requirements

- macOS with the built-in `avconvert`, `mdls` and `osascript` tools.
- AVFoundation/ImageIO are used through JXA for thumbnails, frames and GIF generation.
- GIF generation is limited to 600 frames to keep processing bounded.

## Documentation

- [CLI reference](/plugins/video/cli)
- [Library reference](/plugins/video/library)
