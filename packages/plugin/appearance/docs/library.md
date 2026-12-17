---
title: Library
description: "TypeScript API for @umac-js/appearance."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Appearance library

## Installation

```bash
npm install @umac-js/appearance
# or
pnpm add @umac-js/appearance
```

```ts
import { Appearance } from '@umac-js/appearance'

const appearance = new Appearance()

await appearance.darkmode.enable()
const isDark = await appearance.darkmode.getStatus()

await appearance.color.setAccentColor( 'blue' )
await appearance.color.setHighlightColor( 'green' )
const current = await appearance.color.getAccent()

await appearance.reloadFinder()
```

## Methods

- `appearance.darkmode`: `toggle()`, `enable()`, `disable()`, `getStatus()`.
- `appearance.color`: `getAccent()`, `getHighlight()`, `setAccentColor(color)`, `setHighlightColor(color)`.
- `appearance.reloadFinder()`.

## Related

- [CLI reference](/plugins/appearance/cli)
- [Plugin overview](/plugins/appearance/)
