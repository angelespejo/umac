---
title: Speech
description: "Transcribe audio and video and synthesize speech with native macOS frameworks."
order: 3
pageClass: plugin-page
---

![umac banner](/banner.png)

# Speech

`@umac-js/speech` wraps the macOS Speech framework and the built-in `say` command to transcribe audio or video files, list voices, speak text and inspect supported recognition locales.

## Features

- Transcribe audio or video files with `SFSpeechRecognizer` and `SFSpeechURLRecognitionRequest` via JXA.
- Choose a BCP-47 language and optionally require on-device recognition.
- List available system voices parsed from `say -v ?`.
- Speak text with a chosen voice and speaking rate.
- List locales supported by the Speech framework.

## Requirements

- macOS with the Speech framework.
- Speech Recognition permission for the terminal or host application (System Settings > Privacy & Security > Speech Recognition).
- Transcribe uses a 5-minute timeout and waits for the final recognition result.

## Documentation

- [CLI reference](/plugins/speech/cli)
- [Library reference](/plugins/speech/library)
