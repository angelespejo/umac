[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/)

# umac

[![npm](https://img.shields.io/npm/v/umac?style=flat-square)](https://www.npmjs.com/package/umac) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Native macOS utilities and TypeScript libraries. Offline and scriptable.

**umac** groups a collection of focused macOS utilities behind one CLI (`umac`) and a set of npm libraries (`@umac-js/*`). It covers apps, files, cache, desktop, disks, display and keyboard backlight, Finder, image processing, messages, notes, Shortcuts, Spotlight, system control, Terminal, workflows and more.

## ✨ Highlights

- **Native macOS**: built on Apple frameworks (Vision, CoreImage, AppleScript, JXA, AppKit, IOKit and private display frameworks where needed).
- **No cloud calls**: everything runs locally and offline.
- **CLI + library**: use the umbrella `umac` command or import individual plugins with full TypeScript types.
- **JSON output**: every command supports machine-readable output with `--json`.
- **Homebrew ready**: install the complete CLI with a single Homebrew tap.
- **33 plugins**: App, Appearance, Audio, Bluetooth, Cache, Calendar, Defaults, Desktop, Disk, Display, Doctor, Files, Finder, Fonts, Image, Interacting, Launch, Messages, Network, Notes, Open, PDF, Print, Reminders, Run, Shortcuts, Speech, Spotlight, System, Terminal, Video, Window, Workflow.

## 📦 Installation

### Homebrew (recommended CLI)

```bash
brew tap angelespejo/umac
brew install umac
```

### npm / npx

```bash
npx umac --help
# or install globally
npm install -g umac
```

### Standalone binary

Prebuilt binaries for macOS are attached to every [GitHub release](https://github.com/angelespejo/umac/releases). Download the binary for your architecture, make it executable and move it to a directory in your `PATH`.

### Libraries

```bash
npm install @umac-js/utils
# or a specific plugin
npm install @umac-js/image
```

## 🚀 Quick start

```bash
# Diagnose your macOS environment and permissions
umac doctor

# Analyze an image (metadata, OCR, description...)
umac image info photo.jpg --describe
umac image ocr screenshot.png

# Control display and keyboard backlight
umac display brightness 70
umac display keyboard off

# Open a file in Chrome
umac open ./index.html --chrome
```

## 🔌 Plugins

| Command | Alias | Package | Description |
| --- | --- | --- | --- |
| [`umac app`](https://umac.pigeonposse.com/plugins/app/) | - | [`@umac-js/app`](https://www.npmjs.com/package/@umac-js/app) | MacOS App utils |
| [`umac appearance`](https://umac.pigeonposse.com/plugins/appearance/) | - | [`@umac-js/appearance`](https://www.npmjs.com/package/@umac-js/appearance) | MacOS appearance utils |
| [`umac audio`](https://umac.pigeonposse.com/plugins/audio/) | - | [`@umac-js/audio`](https://www.npmjs.com/package/@umac-js/audio) | MacOS audio volume, devices and media playback utils |
| [`umac bluetooth`](https://umac.pigeonposse.com/plugins/bluetooth/) | - | [`@umac-js/bluetooth`](https://www.npmjs.com/package/@umac-js/bluetooth) | MacOS Bluetooth status, device listing and power controls |
| [`umac cache`](https://umac.pigeonposse.com/plugins/cache/) | - | [`@umac-js/cache`](https://www.npmjs.com/package/@umac-js/cache) | MacOS Cache utils |
| [`umac calendar`](https://umac.pigeonposse.com/plugins/calendar/) | - | [`@umac-js/calendar`](https://www.npmjs.com/package/@umac-js/calendar) | MacOS Calendar utils |
| [`umac defaults`](https://umac.pigeonposse.com/plugins/defaults/) | - | [`@umac-js/defaults`](https://www.npmjs.com/package/@umac-js/defaults) | MacOS defaults preferences utils |
| [`umac desktop`](https://umac.pigeonposse.com/plugins/desktop/) | `desk` | [`@umac-js/desktop`](https://www.npmjs.com/package/@umac-js/desktop) | MacOS Desktop utils |
| [`umac disk`](https://umac.pigeonposse.com/plugins/disk/) | - | [`@umac-js/disk`](https://www.npmjs.com/package/@umac-js/disk) | MacOS Disk utils |
| [`umac display`](https://umac.pigeonposse.com/plugins/display/) | `disp` | [`@umac-js/display`](https://www.npmjs.com/package/@umac-js/display) | MacOS display and keyboard backlight utils |
| [`umac doctor`](https://umac.pigeonposse.com/plugins/doctor/) | - | [`@umac-js/doctor`](https://www.npmjs.com/package/@umac-js/doctor) | Check the umac environment and macOS permissions |
| [`umac files`](https://umac.pigeonposse.com/plugins/files/) | - | [`@umac-js/files`](https://www.npmjs.com/package/@umac-js/files) | MacOS file utilities |
| [`umac finder`](https://umac.pigeonposse.com/plugins/finder/) | - | [`@umac-js/finder`](https://www.npmjs.com/package/@umac-js/finder) | MacOS Finder utils |
| [`umac fonts`](https://umac.pigeonposse.com/plugins/fonts/) | - | [`@umac-js/fonts`](https://www.npmjs.com/package/@umac-js/fonts) | MacOS font management utils |
| [`umac image`](https://umac.pigeonposse.com/plugins/image/) | `img` | [`@umac-js/image`](https://www.npmjs.com/package/@umac-js/image) | MacOS image utils |
| [`umac interacting`](https://umac.pigeonposse.com/plugins/interacting/) | `interact` | [`@umac-js/interacting`](https://www.npmjs.com/package/@umac-js/interacting) | MacOS Interacting utils |
| [`umac launch`](https://umac.pigeonposse.com/plugins/launch/) | - | [`@umac-js/launch`](https://www.npmjs.com/package/@umac-js/launch) | MacOS launchd agents and daemons utils |
| [`umac messages`](https://umac.pigeonposse.com/plugins/messages/) | - | [`@umac-js/messages`](https://www.npmjs.com/package/@umac-js/messages) | MacOS Messages.app utils |
| [`umac network`](https://umac.pigeonposse.com/plugins/network/) | - | [`@umac-js/network`](https://www.npmjs.com/package/@umac-js/network) | MacOS offline network info, DNS, proxy, ping and port utils |
| [`umac notes`](https://umac.pigeonposse.com/plugins/notes/) | - | [`@umac-js/notes`](https://www.npmjs.com/package/@umac-js/notes) | MacOS Notes utils |
| [`umac open`](https://umac.pigeonposse.com/plugins/open/) | - | [`@umac-js/open`](https://www.npmjs.com/package/@umac-js/open) | Open a file, directory or URL with a specific application |
| [`umac pdf`](https://umac.pigeonposse.com/plugins/pdf/) | - | [`@umac-js/pdf`](https://www.npmjs.com/package/@umac-js/pdf) | MacOS PDF utils |
| [`umac print`](https://umac.pigeonposse.com/plugins/print/) | - | [`@umac-js/print`](https://www.npmjs.com/package/@umac-js/print) | MacOS CUPS printing utils |
| [`umac reminders`](https://umac.pigeonposse.com/plugins/reminders/) | - | [`@umac-js/reminders`](https://www.npmjs.com/package/@umac-js/reminders) | MacOS Reminders utils |
| [`umac run`](https://umac.pigeonposse.com/plugins/run/) | - | [`@umac-js/run`](https://www.npmjs.com/package/@umac-js/run) | Run multiple language scripts (jxa, osascript, python, js, bash etc) |
| [`umac shortcuts`](https://umac.pigeonposse.com/plugins/shortcuts/) | - | [`@umac-js/shortcuts`](https://www.npmjs.com/package/@umac-js/shortcuts) | MacOS Shortcuts utils |
| [`umac speech`](https://umac.pigeonposse.com/plugins/speech/) | - | [`@umac-js/speech`](https://www.npmjs.com/package/@umac-js/speech) | MacOS speech recognition, transcription and voice synthesis utils |
| [`umac spotlight`](https://umac.pigeonposse.com/plugins/spotlight/) | - | [`@umac-js/spotlight`](https://www.npmjs.com/package/@umac-js/spotlight) | MacOS Spotlight utils |
| [`umac system`](https://umac.pigeonposse.com/plugins/system/) | `sys` | [`@umac-js/system`](https://www.npmjs.com/package/@umac-js/system) | MacOS System utils |
| [`umac terminal`](https://umac.pigeonposse.com/plugins/terminal/) | `term` | [`@umac-js/terminal`](https://www.npmjs.com/package/@umac-js/terminal) | MacOS Terminal utils |
| [`umac video`](https://umac.pigeonposse.com/plugins/video/) | - | [`@umac-js/video`](https://www.npmjs.com/package/@umac-js/video) | MacOS video info, conversion, trimming, thumbnails, frames and GIF utils |
| [`umac window`](https://umac.pigeonposse.com/plugins/window/) | - | [`@umac-js/window`](https://www.npmjs.com/package/@umac-js/window) | MacOS window management utils |
| [`umac workflow`](https://umac.pigeonposse.com/plugins/workflow/) | `wf` | [`@umac-js/workflow`](https://www.npmjs.com/package/@umac-js/workflow) | MacOS Workflow utils |

Run `umac <plugin> --help` for the full command reference, or visit the [documentation site](https://umac.pigeonposse.com/plugins/).

## 📚 Documentation

- [Documentation site](https://umac.pigeonposse.com/)
- [Getting started](https://umac.pigeonposse.com/guide/getting-started)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [CLI vs library](https://umac.pigeonposse.com/guide/cli-vs-library)
- [Using umac as a library](https://umac.pigeonposse.com/guide/using-as-library)
- [umac CLI reference](https://umac.pigeonposse.com/cli/)
- [MCP, schema & completions](https://umac.pigeonposse.com/cli/mcp)
- [@umac-js/utils reference](https://umac.pigeonposse.com/utils/)
- [Contributing guide](https://umac.pigeonposse.com/guide/contributing)
- [Deploy docs to Cloudflare](https://umac.pigeonposse.com/guide/deploying-docs)

## 👨‍💻 Development

```bash
pnpm install
pnpm build
pnpm test

# Documentation site
pnpm docs:dev
pnpm docs:build
pnpm docs:readmes
pnpm docs:check
```

This repository is a monorepo managed with pnpm and released with Changesets.

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
