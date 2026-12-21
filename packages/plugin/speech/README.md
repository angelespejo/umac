[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/speech/)

# @umac-js/speech

[![npm](https://img.shields.io/npm/v/@umac-js/speech?style=flat-square)](https://www.npmjs.com/package/@umac-js/speech) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/speech/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Transcribe audio and video and synthesize speech with native macOS frameworks.

## ✨ Features

- Transcribe audio or video files with `SFSpeechRecognizer` and `SFSpeechURLRecognitionRequest` via JXA.
- Choose a BCP-47 language and optionally require on-device recognition.
- List available system voices parsed from `say -v ?`.
- Speak text with a chosen voice and speaking rate.
- List locales supported by the Speech framework.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac speech --help
```

Or run it without installing:

```bash
npx umac speech --help
```

The standalone `umac-speech` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/speech
# or
pnpm add @umac-js/speech
# or
yarn add @umac-js/speech
# or
bun add @umac-js/speech
```

## 🚀 Quick start

```bash
# Transcribe a recording in English
umac speech transcribe recording.m4a --language en-US
# Transcribe on device and output JSON
umac speech transcribe recording.wav --on-device --json
# List system voices
umac speech voices
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac speech transcribe` | Transcribe an audio or video file with the Speech framework |
| `umac speech voices` | List available speech synthesis voices |
| `umac speech speak` | Speak text using the say command |
| `umac speech locales` | List locales supported by the Speech framework |

## 🧩 Library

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

See the [library reference](https://umac.pigeonposse.com/plugins/speech/library) for the full API.

## ⚙️ Requirements

- macOS with the Speech framework.
- Speech Recognition permission for the terminal or host application (System Settings > Privacy & Security > Speech Recognition).
- Transcribe uses a 5-minute timeout and waits for the final recognition result.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/speech/)
- [CLI reference](https://umac.pigeonposse.com/plugins/speech/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/speech/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
