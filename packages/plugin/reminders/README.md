[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/reminders/)

# @umac-js/reminders

[![npm](https://img.shields.io/npm/v/@umac-js/reminders?style=flat-square)](https://www.npmjs.com/package/@umac-js/reminders) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/reminders/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> List, create, complete, search and remove Apple Reminders.

## ✨ Features

- List reminder lists with counts.
- List pending, completed or all reminders, filtered by list and due date range.
- Create reminders with due date, notes and priority.
- Complete, remove and search reminders by title.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac reminders --help
```

Or run it without installing:

```bash
npx umac reminders --help
```

The standalone `umac-reminders` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/reminders
# or
pnpm add @umac-js/reminders
# or
yarn add @umac-js/reminders
# or
bun add @umac-js/reminders
```

## 🚀 Quick start

```bash
# List all reminder lists
umac reminders lists
# List reminder lists as JSON
umac reminders lists --json
# List pending reminders
umac reminders list
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac reminders lists` | List reminder lists |
| `umac reminders list` | List reminders (defaults to pending reminders) |
| `umac reminders add` | Create a new reminder |
| `umac reminders complete` | Mark a reminder as completed |
| `umac reminders remove` | Remove a reminder (destructive) |
| `umac reminders search` | Search reminders by name |

## 🧩 Library

```ts
import { Reminders } from '@umac-js/reminders'

const reminders = new Reminders()

const lists = await reminders.lists()
const pending = await reminders.list( {
	list   : 'Work',
	filter : 'pending',
	from   : '2026-12-01',
	to     : '2026-12-31',
} )

const created = await reminders.add( {
	title    : 'Buy milk',
	list     : 'Home',
	due      : '2026-12-21 18:00',
	notes    : 'Semi-skimmed',
	priority : 5,
} )

await reminders.complete( 'Buy milk', { list: 'Home' } )
const matches = await reminders.search( 'milk' )
await reminders.remove( 'Buy milk', { list: 'Home' } )
```

See the [library reference](https://umac.pigeonposse.com/plugins/reminders/library) for the full API.

## ⚙️ Requirements

- macOS with the Reminders app configured.
- Automation permission for Reminders.app.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/reminders/)
- [CLI reference](https://umac.pigeonposse.com/plugins/reminders/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/reminders/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
