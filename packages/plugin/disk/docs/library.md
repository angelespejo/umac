---
title: Library
description: "TypeScript API for @umac-js/disk."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Disk library

## Installation

```bash
npm install @umac-js/disk
# or
pnpm add @umac-js/disk
```

```ts
import { Disk } from '@umac-js/disk'

const disk = new Disk()

const spaces = await disk.space()
const disks  = await disk.list()
const info   = await disk.info( '/dev/disk0' )

await disk.eject( '/Volumes/MyDrive' )
```

## Methods

- `disk.space()`: mounted volume usage.
- `disk.list()`: disks and partitions.
- `disk.info(volume)`: detailed volume/device info.
- `disk.eject(volume)`: eject a disk or volume.

## Related

- [CLI reference](/plugins/disk/cli)
- [Plugin overview](/plugins/disk/)
