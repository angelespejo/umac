---
title: Library
description: "TypeScript API for @umac-js/finder."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Finder library

## Installation

```bash
npm install @umac-js/finder
# or
pnpm add @umac-js/finder
```

```ts
import { Finder } from '@umac-js/finder'

const finder = new Finder()

const showing = await finder.files.isShowingAll()
await finder.files.showAll( true )
await finder.files.showAll( 'toggle' )

await finder.reload()
await finder.close()
```

## Related

- [CLI reference](/plugins/finder/cli)
- [Plugin overview](/plugins/finder/)
