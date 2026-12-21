---
title: Library
description: "TypeScript API for @umac-js/window."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Window library

## Installation

```bash
npm install @umac-js/window
# or
pnpm add @umac-js/window
```

```ts
import { WindowManager } from '@umac-js/window'

const windows = new WindowManager()

const apps = await windows.list()
const active = await windows.active()

await windows.focus( 'Safari' )
await windows.focus( 'Safari', 'Apple Support' )

await windows.move( 'Safari', 100, 80 )
await windows.resize( 'Safari', 1200, 800, { title: 'Apple Support' } )
await windows.minimize( 'Safari' )
await windows.maximize( 'Safari' )
await windows.tile( 'Safari', 'left' )
```

## Classes

- `WindowManager`: exposes `list()`, `active()`, `focus(app, title?)`, `move(app, x, y, options?)`, `resize(app, width, height, options?)`, `minimize(app, options?)`, `maximize(app, options?)` and `tile(app, mode, options?)`.

## Types

`WindowBounds`, `WindowInfo`, `AppWindows`, `ActiveWindow`, `TileMode`, `WindowTargetOptions`, `WindowFocusResult`, `WindowMoveResult`, `WindowResizeResult`, `WindowMinimizeResult`, `WindowBoundsResult` and `WindowTileResult` are exported from the package.

## Related

- [CLI reference](/plugins/window/cli)
- [Plugin overview](/plugins/window/)
