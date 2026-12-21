---
title: Library
description: "TypeScript API for @umac-js/defaults."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Defaults library

## Installation

```bash
npm install @umac-js/defaults
# or
pnpm add @umac-js/defaults
```

```ts
import { Defaults } from '@umac-js/defaults'

const defaults = new Defaults()

const value = await defaults.get( 'com.apple.finder', 'AppleShowAllFiles' )
const domain = await defaults.get( 'com.apple.finder' )

await defaults.set( 'com.example.app', 'enabled', 'true', { type: 'bool' } )
await defaults.set( 'com.example.app', 'retries', '3' )

await defaults.delete( 'com.example.app', 'retries' )
await defaults.delete( 'com.example.app' )

const domains = await defaults.domains()
const exported = await defaults.exportDomain( 'com.apple.finder' )
await defaults.exportDomain( 'com.apple.finder', '~/finder.plist' )
await defaults.importDomain( 'com.apple.finder', '~/finder.plist' )
```

## Classes

- `Defaults`: exposes `get(domain, key?)`, `set(domain, key, value, options?)`, `delete(domain, key?)`, `domains()`, `exportDomain(domain, file?)` and `importDomain(domain, file)`.

## Types

`DefaultsType`, `DefaultsValueType`, `DefaultsGetResult`, `DefaultsSetOptions`, `DefaultsSetResult`, `DefaultsDeleteResult`, `DefaultsExportResult` and `DefaultsImportResult` are exported from the package.

## Related

- [CLI reference](/plugins/defaults/cli)
- [Plugin overview](/plugins/defaults/)
