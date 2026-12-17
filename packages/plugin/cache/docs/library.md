---
title: Library
description: "TypeScript API for @umac-js/cache."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Cache library

## Installation

```bash
npm install @umac-js/cache
# or
pnpm add @umac-js/cache
```

This package is CLI-first. Its public entry point exports the CLI and command constants (`CMD`).

```ts
import cli, { CMD } from '@umac-js/cache'

console.log( CMD.LIST )
await cli.run( [ 'list' ] )
```

## Related

- [CLI reference](/plugins/cache/cli)
- [Plugin overview](/plugins/cache/)
