---
title: Library
description: "TypeScript API for @umac-js/app."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# App library

## Installation

```bash
npm install @umac-js/app
# or
pnpm add @umac-js/app
```

The package is CLI-first. Its entry point exports the CLI instance and command constants; the internal application helpers are not part of the public API.

```ts
import cli, { CMD, CMD_ALIAS } from '@umac-js/app'

console.log( CMD.INSTALL, CMD_ALIAS.INSTALL )
await cli.run( [ 'install', 'rectangle' ] )
```

## Related

- [CLI reference](/plugins/app/cli)
- [Plugin overview](/plugins/app/)
