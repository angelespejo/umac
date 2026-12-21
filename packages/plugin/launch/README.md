[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/launch/)

# @umac-js/launch

[![npm](https://img.shields.io/npm/v/@umac-js/launch?style=flat-square)](https://www.npmjs.com/package/@umac-js/launch) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/launch/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Inspect and control macOS launchd agents and daemons.

## ✨ Features

- List user, system or all launch agents and daemons with loaded state, PID and last exit code.
- Parse plist XML fields: Label, ProgramArguments, RunAtLoad, StartInterval, StartCalendarInterval and log paths.
- Show job details, status and plist path.
- Load/unload jobs with `launchctl bootstrap`/`bootout` and `load -w`/`unload -w` fallback.
- Start/stop loaded jobs with `launchctl kickstart`/`kill`.
- Read the last lines of StandardOutPath and StandardErrorPath logs.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac launch --help
```

Or run it without installing:

```bash
npx umac launch --help
```

The standalone `umac-launch` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/launch
# or
pnpm add @umac-js/launch
# or
yarn add @umac-js/launch
# or
bun add @umac-js/launch
```

## 🚀 Quick start

```bash
# List user launch agents
umac launch list
# List all launch agents and daemons as JSON
umac launch list --all --json
# Show details for a job
umac launch info com.example.agent
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac launch list` | List launch agents and daemons with their launchctl status |
| `umac launch info` | Show parsed details and plist path for a job |
| `umac launch status` | Show whether a job is loaded, its PID and last exit code |
| `umac launch load` | Load a job with launchctl bootstrap (falls back to load -w) |
| `umac launch unload` | Unload a job with launchctl bootout (falls back to unload -w) |
| `umac launch start` | Start a loaded job with launchctl kickstart -k |
| `umac launch stop` | Stop a loaded job with launchctl kill SIGTERM |
| `umac launch logs` | Read the last lines of StandardOutPath and StandardErrorPath |

## 🧩 Library

```ts
import { Launch } from '@umac-js/launch'

const launch = new Launch()

const agents = await launch.list( 'user' )
const details = await launch.info( 'com.example.agent' )
const status = await launch.status( 'com.example.agent' )

await launch.load( 'com.example.agent' )
await launch.start( 'com.example.agent' )
const logs = await launch.logs( 'com.example.agent', 50 )
await launch.stop( 'com.example.agent' )
await launch.unload( 'com.example.agent' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/launch/library) for the full API.

## ⚙️ Requirements

- macOS.
- For system LaunchDaemons, administrator privileges (`sudo`) may be required.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/launch/)
- [CLI reference](https://umac.pigeonposse.com/plugins/launch/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/launch/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
