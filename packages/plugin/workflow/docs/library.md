---
title: Library
description: "TypeScript API for @umac-js/workflow."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Workflow library

## Installation

```bash
npm install @umac-js/workflow
# or
pnpm add @umac-js/workflow
```

```ts
import { Workflow } from '@umac-js/workflow'

const workflow = new Workflow()

const list = await workflow.list()
await workflow.copy( '/path/to/backup' )
await workflow.openDir()
await workflow.open()
await workflow.new()
```

## Methods

- `list()`, `copy(scriptServicesDir?)`, `openDir()`, `open()`, `new()`.

## Related

- [CLI reference](/plugins/workflow/cli)
- [Plugin overview](/plugins/workflow/)
