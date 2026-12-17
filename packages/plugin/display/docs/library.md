---
title: Library
description: "TypeScript API for @umac-js/display."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Display library

## Installation

```bash
npm install @umac-js/display
# or
pnpm add @umac-js/display
```

```ts
import { Display } from '@umac-js/display'

const display = new Display()

const current = await display.brightness.get()
console.log( current.percent )

await display.brightness.set( 70 )
await display.brightness.increase( 10 )
await display.brightness.decrease( 10 )
await display.brightness.set( 50, 1 ) // display index from list()

const keyboard = await display.keyboard.get()
console.log( keyboard.percent, keyboard.autoBrightness )

await display.keyboard.set( 50 )
await display.keyboard.off()
await display.keyboard.on()
await display.keyboard.setAuto( false )

const inventory = await display.list()
```

## Classes

- `Display`: exposes `brightness`, `keyboard` and `list()`.
- `Brightness`: `get(display?)`, `set(percent, display?)`, `increase(step?, display?)`, `decrease(step?, display?)`.
- `KeyboardBacklight`: `get(id?)`, `set(percent, id?)`, `on(id?)`, `off(id?)`, `setAuto(enabled, id?)`.

## Types

`DisplayInfo`, `BrightnessInfo`, `KeyboardBacklightInfo` and `DisplayInventory` are exported from the package.

## Related

- [CLI reference](/plugins/display/cli)
- [Plugin overview](/plugins/display/)
