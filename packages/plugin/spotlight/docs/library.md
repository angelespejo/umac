---
title: Library
description: "TypeScript API for @umac-js/spotlight."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Spotlight library

## Installation

```bash
npm install @umac-js/spotlight
# or
pnpm add @umac-js/spotlight
```

This package is CLI-first. It exports the `cli` instance.

```ts
import cli from '@umac-js/spotlight'

await cli.run( [ '/', '--toggle' ] )
```

## Related

- [CLI reference](/plugins/spotlight/cli)
- [Plugin overview](/plugins/spotlight/)
