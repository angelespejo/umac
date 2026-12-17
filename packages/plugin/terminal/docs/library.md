---
title: Library
description: "TypeScript API for @umac-js/terminal."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Terminal library

## Installation

```bash
npm install @umac-js/terminal
# or
pnpm add @umac-js/terminal
```

This package is CLI-first. It exports the CLI and command constants.

```ts
import cli, { CMD } from '@umac-js/terminal'

await cli.run( [ CMD.OPEN ] )
```

## Related

- [CLI reference](/plugins/terminal/cli)
- [Plugin overview](/plugins/terminal/)
