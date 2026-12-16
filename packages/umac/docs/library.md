---
title: Library
description: Programmatic usage of the umac CLI package.
order: 3
---

# umac library

The `umac` package is primarily the umbrella CLI. It exports its command IDs, aliases and the `UmacCommand` instance so the CLI can be mounted or inspected programmatically.

## Installation

```bash
npm install umac
```

## Exports

```ts
import cli, { CMD_ALIAS, CMD_ID } from 'umac'

console.log( CMD_ID )
// { OPEN: 'open', APPEARANCE: 'appearance', ..., DISPLAY: 'display' }

console.log( CMD_ALIAS )
// { workflow: 'wf', interacting: 'interact', ..., display: 'disp' }

await cli.run( [ 'image', 'info', 'photo.jpg' ] )
```

The high-level functionality of each plugin is available as a dedicated `@umac-js/<plugin>` library. See the [plugins index](/plugins/) or the [utils library](/utils/library) for shared primitives.

## Related

- [CLI reference](/cli/cli)
- [Getting started](/guide/getting-started)
- [Using umac as a library](/guide/using-as-library)
