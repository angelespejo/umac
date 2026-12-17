---
title: Library
description: "TypeScript API for @umac-js/desktop."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Desktop library

## Installation

```bash
npm install @umac-js/desktop
# or
pnpm add @umac-js/desktop
```

This package is CLI-first. Its public entry point exports the CLI and command constants.

```ts
import cli, { CMD } from '@umac-js/desktop'

await cli.run( [ CMD.CHANGE, '/path/to/wallpaper.jpg' ] )
```

## Related

- [CLI reference](/plugins/desktop/cli)
- [Plugin overview](/plugins/desktop/)
