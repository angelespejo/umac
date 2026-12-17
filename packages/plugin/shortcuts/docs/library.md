---
title: Library
description: "TypeScript API for @umac-js/shortcuts."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Shortcuts library

## Installation

```bash
npm install @umac-js/shortcuts
# or
pnpm add @umac-js/shortcuts
```

```ts
import { Shortcuts } from '@umac-js/shortcuts'

const shortcuts = new Shortcuts()

const list = await shortcuts.list( { identifiers: true } )
const output = await shortcuts.run( 'My Shortcut', {
	input      : 'photo.jpg',
	output     : 'resized.jpg',
	outputType : 'public.jpeg',
} )

await shortcuts.open()
await shortcuts.view( 'My Shortcut' )
```

## Methods

- `list( { folder?, folders?, identifiers? } )`.
- `run(name, { input?, output?, outputType? })`.
- `view(name)`, `open()`.

## Related

- [CLI reference](/plugins/shortcuts/cli)
- [Plugin overview](/plugins/shortcuts/)
