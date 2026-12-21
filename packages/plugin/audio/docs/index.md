---
title: Audio
description: "Control macOS volume, audio devices and media playback."
order: 1
pageClass: plugin-page
---

![umac banner](/banner.png)

# Audio

`@umac-js/audio` controls the system volume and mute state, lists audio input and output devices, switches the default output device and controls playback in Music, Spotify or `nowplaying-cli`.

## Features

- Get and set output volume (0-100), mute, and step volume up or down.
- List audio input/output devices with `system_profiler`.
- Show combined audio status (volume, mute and devices).
- Switch the default output device with `SwitchAudioSource` or a JXA CoreAudio fallback.
- Play, pause, toggle, skip and go back in Music or Spotify.
- Read the currently playing track.

## Requirements

- macOS.
- `SwitchAudioSource` (from `brew install switchaudio-osx`) is recommended for switching output devices.
- Music or Spotify for playback control; `nowplaying-cli` is used as a fallback when installed.

## Documentation

- [CLI reference](/plugins/audio/cli)
- [Library reference](/plugins/audio/library)
