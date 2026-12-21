---
title: CLI
description: "Control macOS volume, audio devices and media playback."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Audio CLI

`@umac-js/audio` provides the `umac audio` command. Installing the package from npm also includes the standalone `umac-audio` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac audio --help
```

<!-- @umac:cli -->

## Notes

Volume values are percentages from 0 to 100. Use `mute on` or `mute off` to change the mute state; running `mute` without a value prints the current state. Switching output devices requires `SwitchAudioSource` (`brew install switchaudio-osx`) for reliable results; otherwise a CoreAudio JXA attempt is made.
