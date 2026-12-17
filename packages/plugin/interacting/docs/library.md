---
title: Library
description: "TypeScript API for @umac-js/interacting."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Interacting library

## Installation

```bash
npm install @umac-js/interacting
# or
pnpm add @umac-js/interacting
```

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

## Exported classes

`Notification`, `Alert`, `Dialog`, `Say`, `Prompt` and `Clipboard`. Keyboard, screen capture and Siri are available through the CLI.

## Related

- [CLI reference](/plugins/interacting/cli)
- [Plugin overview](/plugins/interacting/)
