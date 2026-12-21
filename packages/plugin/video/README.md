[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/video/)

# @umac-js/video

[![npm](https://img.shields.io/npm/v/@umac-js/video?style=flat-square)](https://www.npmjs.com/package/@umac-js/video) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/video/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Inspect, convert, trim and extract media from videos on macOS.

## ✨ Features

- Read duration, dimensions, frame rate, codecs and bitrate with `mdls` and AVFoundation.
- Convert videos with `avconvert` presets (aliases like `1280x720`, `960x540` or exact `Preset...` names).
- Trim videos with `--start` and `--duration`.
- Extract JPEG/PNG thumbnails at a timestamp.
- Extract frames at a count or fixed interval.
- Create animated GIFs with configurable fps and width.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac video --help
```

Or run it without installing:

```bash
npx umac video --help
```

The standalone `umac-video` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/video
# or
pnpm add @umac-js/video
# or
yarn add @umac-js/video
# or
bun add @umac-js/video
```

## 🚀 Quick start

```bash
# Inspect a video file
umac video info movie.mp4
# Inspect a video file and output JSON
umac video info movie.mp4 --json
# Convert to 720p MP4
umac video convert input.mov output.mp4 --preset 1280x720
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac video info` | Show video duration, dimensions, codecs and fps |
| `umac video convert` | Convert a video with avconvert |
| `umac video trim` | Trim a video with avconvert |
| `umac video thumbnail` | Extract a JPEG or PNG thumbnail with AVFoundation |
| `umac video frames` | Extract frames from a video into a directory |
| `umac video gif` | Create an animated GIF from a video |

## 🧩 Library

```ts
import { Video } from '@umac-js/video'

const video = new Video()

const info = await video.info( 'input.mov' )
console.log( info.duration, info.width, info.height, info.fps, info.codecs )

await video.convert( 'input.mov', 'output.mp4', '1280x720' )
await video.trim( 'input.mov', 'clip.mov', {
	start    : 5,
	duration : 10,
} )
await video.thumbnail( 'input.mov', 'thumb.png', 2 )
await video.frames( 'input.mov', './frames', { count: 5 } )
await video.frames( 'input.mov', './frames', { interval: 2 } )
await video.gif( 'input.mov', 'clip.gif', {
	fps   : 12,
	width : 640,
} )
```

See the [library reference](https://umac.pigeonposse.com/plugins/video/library) for the full API.

## ⚙️ Requirements

- macOS with the built-in `avconvert`, `mdls` and `osascript` tools.
- AVFoundation/ImageIO are used through JXA for thumbnails, frames and GIF generation.
- GIF generation is limited to 600 frames to keep processing bounded.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/video/)
- [CLI reference](https://umac.pigeonposse.com/plugins/video/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/video/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
