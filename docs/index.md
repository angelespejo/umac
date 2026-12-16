---
layout: home
title: umac
description: Native terminal utilities and TypeScript libraries for macOS.
hero:
  name: umac
  text: Terminal utilities for macOS
  tagline: Native, offline, scriptable tools for your Mac — from the CLI or as TypeScript libraries.
  image:
    src: /banner.png
    alt: umac
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Browse plugins
      link: /plugins/
    - theme: alt
      text: GitHub
      link: https://github.com/angelespejo/umac
features:
  - title: Native macOS
    details: Built on Apple frameworks such as Vision, CoreImage, AppKit, AppleScript and JXA. Everything runs locally and offline.
  - title: CLI + Library
    details: Use the umbrella umac CLI, a standalone plugin binary, or import plugins as fully typed TypeScript libraries.
  - title: Homebrew ready
    details: Install the complete CLI with brew tap angelespejo/umac && brew install umac.
  - title: 19 plugins
    details: Apps, cache, desktop, disks, display and keyboard backlight, Finder, images, Messages, Notes, Shortcuts, Spotlight, system, Terminal, workflows and more.
---

## Quick installation

```bash
# Homebrew (recommended CLI)
brew tap angelespejo/umac
brew install umac

# or run with npx
npx umac --help
```

```ts
import { Image } from '@umac-js/image'
import { Display } from '@umac-js/display'

const image = new Image()
const info  = await image.info( 'photo.jpg', { describe: true } )

const display = new Display()
await display.brightness.set( 70 )
```

Start with the [Getting started guide](/guide/getting-started), explore every [plugin](/plugins/) or read how to [use umac as a library](/guide/using-as-library).
