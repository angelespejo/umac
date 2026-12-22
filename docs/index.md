---
layout: home
title: umac
description: Native terminal utilities and TypeScript libraries for macOS.
hero:
  name: '<img src="/logo.png" alt="umac" class="hero-logo">'
  text: Native macOS utilities
  tagline: Native and scriptable tools for your Mac - from the CLI or as TypeScript libraries.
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
  - title: 33 plugins
    details: Apps, audio, Bluetooth, calendar, defaults, display, files, Finder, fonts, image, Messages, network, Notes, PDF, print, speech, system, terminal, video, window, workflows and more.
  - title: MCP for AI agents
    details: Local stdio MCP server for Claude, OpenCode, Cursor and VS Code, plus JSON schemas, shell completions and stdin/stdout piping.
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

Start with the [Getting started guide](/guide/getting-started), explore every [plugin](/plugins/), read the [MCP, schema & completions guide](/cli/mcp) or learn how to [use umac as a library](/guide/using-as-library).
