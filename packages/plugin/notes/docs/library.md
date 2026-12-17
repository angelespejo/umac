---
title: Library
description: "TypeScript API for @umac-js/notes."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Notes library

## Installation

```bash
npm install @umac-js/notes
# or
pnpm add @umac-js/notes
```

```ts
import { Notes } from '@umac-js/notes'

const notes = new Notes()

await notes.add( 'Shopping List' )
await notes.open( [ 'Work', 'Projects', 'Ideas' ] )
await notes.addFolder( [ 'Work', 'Projects' ] )
const list = await notes.get()
await notes.move( 'Shopping List', [ 'Work' ] )
await notes.rename( 'Shopping List', 'Groceries' )
await notes.rm( 'Groceries' )
```

## Methods

- `open(target?)`, `openNew(target?)`, `add(target)`, `rm(target)`, `exists(target)`.
- `addFolder(folder)`, `rmFolder(folder, { onlyNotes? })`, `existsFolder(folder)`.
- `get(filter?)`, `move(source, destFolder)`, `rename(target, newName)`.

## Related

- [CLI reference](/plugins/notes/cli)
- [Plugin overview](/plugins/notes/)
