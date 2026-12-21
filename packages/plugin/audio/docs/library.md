---
title: Library
description: "TypeScript API for @umac-js/audio."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Audio library

## Installation

```bash
npm install @umac-js/audio
# or
pnpm add @umac-js/audio
```

```ts
import { Audio } from '@umac-js/audio'

const audio = new Audio()

const volume = await audio.volume.get()
console.log( volume.outputVolume )

await audio.volume.set( 50 )
await audio.volume.up( 10 )
await audio.volume.down( 5 )
await audio.volume.setMuted( true )
console.log( await audio.volume.isMuted() )

const devices = await audio.devices.list()
console.log( devices.outputs, devices.inputs )

await audio.devices.setOutput( 'External Headphones' )

await audio.player.play()
await audio.player.pause()
await audio.player.toggle()
await audio.player.next()
await audio.player.previous()

const track = await audio.player.now()
const status = await audio.status()
```

## Classes

- `Audio`: exposes `volume`, `devices`, `player` and `status()`.
- `VolumeControl`: `get()`, `set(value)`, `isMuted()`, `setMuted(muted)`, `up(step?)`, `down(step?)`.
- `AudioDevices`: `list()`, `setOutput(name)`.
- `MediaPlayer`: `play()`, `pause()`, `toggle()`, `next()`, `previous()`, `now()`.

## Types

`VolumeSettings`, `AudioDevice`, `AudioDeviceList`, `AudioStatus`, `OutputSwitchResult`, `PlayerActionResult` and `TrackInfo` are exported from the package.

## Related

- [CLI reference](/plugins/audio/cli)
- [Plugin overview](/plugins/audio/)
