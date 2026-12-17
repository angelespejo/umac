---
title: Library
description: "TypeScript API for @umac-js/open."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Open library

## Installation

```bash
npm install @umac-js/open
# or
pnpm add @umac-js/open
```

```ts
import { Open, APP_PATH } from '@umac-js/open'

const open = new Open()

await open.run( '/path/to/file.pdf' )
await open.run( '/path/to/index.html', 'CHROME' )
await open.run( 'https://example.com', { type: 'browser-default' } )

console.log( APP_PATH.VSCODE )
```

## Methods

- `open.run(filePath?, app?)`. `app` can be a key from `APP_PATH`, a string path, a `{ value, type: 'app' | 'bundle' }` object or `{ type: 'browser-default' }`.

## Related

- [CLI reference](/plugins/open/cli)
- [Plugin overview](/plugins/open/)
