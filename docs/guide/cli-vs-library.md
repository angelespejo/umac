---
title: CLI vs library
description: Understand the different ways to use umac.
order: 3
---

# CLI vs library

umac is distributed in three complementary forms.

## The umbrella CLI: `umac`

```bash
brew tap angelespejo/umac
brew install umac

umac image info photo.jpg --describe
umac display brightness 70
```

- One binary containing every plugin.
- Commands follow the pattern `umac <plugin> <command> [flags]`.
- Some plugins have short aliases (`img` for `image`, `disp` for `display`, `sys` for `system`, `desk` for `desktop`, `term` for `terminal`, `wf` for `workflow`, `interact` for `interacting`).
- Every command supports `--json` for scripting and CI.

## Standalone plugin binaries: `umac-<plugin>`

Each plugin package ships its own executable:

```bash
npm install @umac-js/image
umac-image info photo.jpg --describe
```

They accept the same commands and flags as the umbrella CLI, without the `umac <plugin>` prefix. This is useful when you only need one plugin.

## TypeScript libraries: `@umac-js/*`

Import plugin classes directly in your code:

```ts
import { Image } from '@umac-js/image'
import { Display } from '@umac-js/display'
import { Appearance } from '@umac-js/appearance'

const image = new Image()
const result = await image.ocr( 'screenshot.png', { lang: [ 'en-US' ] } )

const display = new Display()
await display.brightness.set( 60 )
```

- Full TypeScript types and JSDoc.
- Same native implementation as the CLI.
- Some plugins are CLI-first and only export their command constants; this is noted in each plugin's library page.

## Which one should I use?

| Goal | Recommended |
| --- | --- |
| Run a command from the terminal | Homebrew `umac` CLI |
| Use one utility inside a script or CI | `umac <plugin> ... --json` |
| Call functionality from Node.js/TypeScript | `@umac-js/<plugin>` library |
| Build your own macOS CLI | `@umac-js/utils` helpers |

## JSON output

Commands that support structured output accept the global `--json` flag:

```bash
umac image info photo.jpg --labels --json
umac display list --json
umac disk space --json
```

In JSON mode informational logs are suppressed and only machine-readable data is printed to stdout.
