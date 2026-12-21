---
title: Library
description: "TypeScript API for @umac-js/video."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Video library

## Installation

```bash
npm install @umac-js/video
# or
pnpm add @umac-js/video
```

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

## Classes

- `Video`: `info(file)`, `convert(input, output?, preset?)`, `trim(input, output, options)`, `thumbnail(input, output?, time?)`, `frames(input, outputDir, options?)`, `gif(input, output?, options?)`.

## Utilities

- `VIDEO_PRESETS`: list of supported `avconvert` presets.
- `resolvePreset(value)`: resolves preset aliases to a full preset name.

## Types

`VideoInfo`, `ConvertResult`, `TrimOptions`, `TrimResult`, `ThumbnailResult`, `FrameInfo`, `FramesOptions`, `FramesResult`, `GifOptions` and `GifResult` are exported from the package.

## Related

- [CLI reference](/plugins/video/cli)
- [Plugin overview](/plugins/video/)
