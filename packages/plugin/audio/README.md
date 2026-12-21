[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/audio/)

# @umac-js/audio

[![npm](https://img.shields.io/npm/v/@umac-js/audio?style=flat-square)](https://www.npmjs.com/package/@umac-js/audio) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/audio/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Control macOS volume, audio devices and media playback.

## ✨ Features

- Get and set output volume (0-100), mute, and step volume up or down.
- List audio input/output devices with `system_profiler`.
- Show combined audio status (volume, mute and devices).
- Switch the default output device with `SwitchAudioSource` or a JXA CoreAudio fallback.
- Play, pause, toggle, skip and go back in Music or Spotify.
- Read the currently playing track.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac audio --help
```

Or run it without installing:

```bash
npx umac audio --help
```

The standalone `umac-audio` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/audio
# or
pnpm add @umac-js/audio
# or
yarn add @umac-js/audio
# or
bun add @umac-js/audio
```

## 🚀 Quick start

```bash
# Show the current output volume
umac audio volume
# Set the output volume to 50%
umac audio volume 50
# Show the current mute state
umac audio mute
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac audio volume` | Get or set the output volume (0-100) |
| `umac audio mute` | Get or set the output mute state |
| `umac audio up` | Increase the output volume (default step 10) |
| `umac audio down` | Decrease the output volume (default step 10) |
| `umac audio status` | Show volume, mute state and audio devices |
| `umac audio devices` | List audio input and output devices |
| `umac audio output` | Show or switch the default audio output device |
| `umac audio play` | Play or resume in Spotify or Music |
| `umac audio pause` | Pause playback in Spotify or Music |
| `umac audio toggle` | Toggle play/pause in Spotify or Music |
| `umac audio next` | Skip to the next track |
| `umac audio previous` | Go back to the previous track |
| `umac audio now` | Show the currently playing track |

## 🧩 Library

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

See the [library reference](https://umac.pigeonposse.com/plugins/audio/library) for the full API.

## ⚙️ Requirements

- macOS.
- `SwitchAudioSource` (from `brew install switchaudio-osx`) is recommended for switching output devices.
- Music or Spotify for playback control; `nowplaying-cli` is used as a fallback when installed.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/audio/)
- [CLI reference](https://umac.pigeonposse.com/plugins/audio/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/audio/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
