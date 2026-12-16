[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/doctor/)

# @umac-js/doctor

[![npm](https://img.shields.io/npm/v/@umac-js/doctor?style=flat-square)](https://www.npmjs.com/package/@umac-js/doctor) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/doctor/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Diagnose the umac environment, tools and macOS permissions.

## ✨ Features

- Check environment, permissions, security and umac configuration groups.
- Human-readable report with hints for failed checks.
- JSON output for CI pipelines.
- Open System Settings panes directly for failing checks with `--fix`.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac doctor --help
```

Or run it without installing:

```bash
npx umac doctor --help
```

The standalone `umac-doctor` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/doctor
# or
pnpm add @umac-js/doctor
# or
yarn add @umac-js/doctor
# or
bun add @umac-js/doctor
```

## 🚀 Quick start

```bash
# Run all checks
umac doctor
# Machine-readable output (useful for CI)
umac doctor --json
# Only check macOS permissions
umac doctor --only permissions
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac doctor` | Diagnose the umac environment: tools, macOS permissions and security settings |

## 🧩 Library

```ts
import { Doctor } from '@umac-js/doctor'

const doctor = new Doctor()

const results = await doctor.run()
for ( const check of results ) {

	console.log( check.id, check.status, check.detail )

}
```

See the [library reference](https://umac.pigeonposse.com/plugins/doctor/library) for the full API.

## ⚙️ Requirements

- macOS.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/doctor/)
- [CLI reference](https://umac.pigeonposse.com/plugins/doctor/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/doctor/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
