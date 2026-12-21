[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/interacting/)

# @umac-js/interacting

[![npm](https://img.shields.io/npm/v/@umac-js/interacting?style=flat-square)](https://www.npmjs.com/package/@umac-js/interacting) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/interacting/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Notifications, dialogs, alerts, speech, prompts, clipboard, keyboard, screen capture and Siri.

## ✨ Features

- Show native notifications, alerts and dialogs.
- Speak text with `say`.
- Prompt for input, selections, colors, files and folders.
- Read and write the system clipboard.
- Simulate keyboard presses and text input.
- Capture screenshots and record screen videos.
- Interact with Siri.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac interacting --help
```

Or run it without installing:

```bash
npx umac interacting --help
```

The standalone `umac-interacting` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/interacting
# or
pnpm add @umac-js/interacting
# or
yarn add @umac-js/interacting
# or
bun add @umac-js/interacting
```

## 🚀 Quick start

```bash
# Capture full screen to screenshot.png
umac interacting screen capture -o ./screenshot.png
# Capture a 400x300 region at (100,100)
umac interacting screen capture -o ./region.png --mode 100,100,400,300
# Capture a window (requires interaction)
umac interacting screen capture --output ./window.png --mode window
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac interacting notification` | Set a macOS notification |
| `umac interacting dialog` | Set a macOS dialog |
| `umac interacting alert` | Set a macOS alert |
| `umac interacting say` | Display voice message |
| `umac interacting siri` | Interact with Siri |
| `umac interacting screen` | Capture screenshots or record screen videos |
| `umac interacting screen capture` | Capture a screenshot |
| `umac interacting screen record` | Record a screen video |
| `umac interacting keyboard` | Simulate keyboard input using AppleScript |
| `umac interacting keyboard write` | Type a string using keystrokes |
| `umac interacting keyboard press` | Press a key or key combination |
| `umac interacting keyboard codes` | Show key codes available |
| `umac interacting keyboard modifiers` | Show modifiers available |
| `umac interacting clipboard` | Read, write, inspect or manage clipboard history and images |
| `umac interacting clipboard read` | Read the current clipboard content |
| `umac interacting clipboard write` | Write text to the clipboard (use - to read from stdin) |
| `umac interacting clipboard info` | Show clipboard content types and text |
| `umac interacting clipboard image` | Save the image in the clipboard to a PNG file |
| `umac interacting clipboard copy-image` | Copy an image file to the clipboard |
| `umac interacting clipboard history` | List, clear or pick entries from the clipboard history |
| `umac interacting clipboard record` | Record the current clipboard in the history |
| `umac interacting dictation` | Check, enable or trigger macOS dictation |
| `umac interacting prompt` | Set custom prompts like, text, choices, files, color etc |
| `umac interacting prompt file` | Folder prompt |
| `umac interacting prompt folder` | Folder prompt |
| `umac interacting prompt color` | Color prompt |
| `umac interacting prompt select` | Select prompt |
| `umac interacting prompt input` | File prompt |

## 🧩 Library

```ts
import {
	Notification,
	Alert,
	Dialog,
	Say,
	Prompt,
	Clipboard,
} from '@umac-js/interacting'

await new Notification().run( {
	title : 'umac',
	desc  : 'Build finished',
	sound : 'Glass',
} )

const ok = await new Alert().run( { desc: 'Continue?' } )
await new Dialog().run( { desc: 'Choose an option', extraButton: 'More' } )
await new Say().run( 'Hello from umac' )

const answer = await new Prompt().input( { desc: 'Your name?' } )
const choice = await new Prompt().select( {
	desc  : 'Pick one',
	items : [ 'A', 'B' ],
} )

await new Clipboard().write( 'hello' )
const text = await new Clipboard().read()
```

See the [library reference](https://umac.pigeonposse.com/plugins/interacting/library) for the full API.

## ⚙️ Requirements

- macOS.
- Accessibility permission for keyboard simulation.
- Screen Recording permission for screen capture/recording.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/interacting/)
- [CLI reference](https://umac.pigeonposse.com/plugins/interacting/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/interacting/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
