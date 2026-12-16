---
title: Using umac as a library
description: Import umac plugins and utilities in your TypeScript projects.
order: 4
---

# Using umac as a library

Every plugin that exposes a public API is published as `@umac-js/<plugin>`. Shared low-level helpers live in `@umac-js/utils`.

## Installation

```bash
npm install @umac-js/image
# or pnpm add / yarn add / bun add
```

## Example: image utilities

```ts
import { Image } from '@umac-js/image'

const image = new Image()

const info = await image.info( 'photo.jpg', {
	describe : true,
	palette  : { colors: 5 },
} )

const text  = await image.ocr( 'screenshot.png', { lang: [ 'en-US' ] } )
const faces = await image.detect( 'photo.jpg', 'faces', { quality: true } )
const out   = await image.convert( 'photo.png', 'photo.jpg', {
	format  : 'jpeg',
	quality : 85,
	width   : 1200,
} )
```

## Example: display and keyboard backlight

```ts
import { Display } from '@umac-js/display'

const display = new Display()

const current = await display.brightness.get()
console.log( `${current.percent}%` )

await display.brightness.set( 70 )
await display.keyboard.set( 40 )
await display.keyboard.setAuto( false )
```

## Example: appearance

```ts
import { Appearance } from '@umac-js/appearance'

const appearance = new Appearance()

await appearance.darkmode.enable()
await appearance.color.setAccentColor( 'blue' )
```

## Error handling

Library methods throw `Error` instances with readable messages when validation fails or a native macOS command fails:

```ts
try {

	await display.brightness.set( 150 )

}
catch ( error ) {

	console.error( ( error as Error ).message )
	// "Brightness must be a number between 0 and 100."

}
```

## Plugin APIs

Each plugin page includes a **Library** section with its exported classes, methods and examples. Browse the [plugins index](/plugins/) to find them.
