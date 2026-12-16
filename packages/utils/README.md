[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/utils/)

# @umac-js/utils

[![npm](https://img.shields.io/npm/v/@umac-js/utils?style=flat-square)](https://www.npmjs.com/package/@umac-js/utils) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/utils/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Shared TypeScript utilities used by umac plugins: command parsing, process execution, JXA/AppleScript helpers, filesystem helpers, output formatting and more.

## ✨ Features

- **Argument parsing**: `Argv` with long/short flags, boolean clusters, `--no-` flags and positional values.
- **Command framework**: `UmacCommand` with help output, versioning, JSON mode, colors and error handling.
- **Process utilities**: safe binary execution with `run`, `runOk`, `sh`, interactive processes and command existence checks.
- **Apple automation**: `runJXA`, `runJXACode`, `runAppleScript`, `runOsaScript` helpers.
- **Filesystem & system helpers**: path resolution, `~/` expansion, file/directory checks, `ensureDir`, temp helpers, byte formatting and shell utilities.
- **Output & styling**: `infoStyle`, `successStyle`, `warnStyle`, `errorStyle`, colors, `createIO` and prompts.
- **String helpers**: `capitalize`, `indent`, `joinUrl`, `getStringType`, matchers and more.

## 📦 Installation

```bash
npm install @umac-js/utils
# or
pnpm add @umac-js/utils
# or
yarn add @umac-js/utils
```

## 🚀 Quick start

```ts
import {
	Argv,
	UmacCommand,
	run,
	runJXA,
	runAppleScript,
	createIO,
	infoStyle,
} from '@umac-js/utils'
```

## 📚 Documentation

- [Utils overview](https://umac.pigeonposse.com/utils/)
- [Library reference](https://umac.pigeonposse.com/utils/library)
- [Contributing](https://umac.pigeonposse.com/guide/contributing)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
