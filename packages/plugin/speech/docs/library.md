---
title: Library
description: "TypeScript API for @umac-js/speech."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Speech library

## Installation

```bash
npm install @umac-js/speech
# or
pnpm add @umac-js/speech
```

```ts
import { Speech } from '@umac-js/speech'

const speech = new Speech()

const transcription = await speech.transcribe( 'recording.m4a', {
	language : 'en-US',
	onDevice : false,
} )
console.log( transcription.text, transcription.confidence )

const voices = await speech.voices()
console.log( voices[0]?.name )

await speech.speak( 'Hello from umac', {
	voice : 'Alex',
	rate  : 180,
} )

const locales = await speech.locales()
```

## Classes

- `Speech`: `transcribe(file, options?)`, `voices()`, `speak(text, options?)`, `locales()`.

## Utilities

- `parseVoices(output)`: parses raw `say -v ?` output.

## Types

`Voice`, `TranscribeOptions`, `TranscriptionResult`, `SpeakOptions` and `SpeakResult` are exported from the package.

## Related

- [CLI reference](/plugins/speech/cli)
- [Plugin overview](/plugins/speech/)
