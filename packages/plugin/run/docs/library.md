---
title: Library
description: "TypeScript API for @umac-js/run."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Run library

## Installation

```bash
npm install @umac-js/run
# or
pnpm add @umac-js/run
```

This package is CLI-first. It exports the `cli` instance.

```ts
import cli from '@umac-js/run'

await cli.run( [ 'bash', '-i', 'echo "hello from umac"' ] )
```

## Related

- [CLI reference](/plugins/run/cli)
- [Plugin overview](/plugins/run/)
