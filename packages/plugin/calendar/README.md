[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/calendar/)

# @umac-js/calendar

[![npm](https://img.shields.io/npm/v/@umac-js/calendar?style=flat-square)](https://www.npmjs.com/package/@umac-js/calendar) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/calendar/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> List calendars and events, create and remove Apple Calendar events.

## ✨ Features

- List calendars with name and color.
- List events with title, start, end, calendar, location, notes and all-day flag.
- Show upcoming events with day and result limits.
- Create timed or all-day events with duration, location and notes.
- Remove events by exact title, optionally filtered by calendar and date range.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac calendar --help
```

Or run it without installing:

```bash
npx umac calendar --help
```

The standalone `umac-calendar` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/calendar
# or
pnpm add @umac-js/calendar
# or
yarn add @umac-js/calendar
# or
bun add @umac-js/calendar
```

## 🚀 Quick start

```bash
# List all calendars
umac calendar calendars
# List all calendars as JSON
umac calendar calendars --json
# List events for today and the next 7 days
umac calendar list
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac calendar calendars` | List calendars with their name and color |
| `umac calendar list` | List events in a date range (defaults to today and the next 7 days) |
| `umac calendar upcoming` | List upcoming events from now |
| `umac calendar add` | Create a new event |
| `umac calendar remove` | Remove events matching an exact title (destructive) |

## 🧩 Library

```ts
import { Calendar } from '@umac-js/calendar'

const calendar = new Calendar()

const calendars = await calendar.calendars()
const events = await calendar.list( {
	calendar : 'Work',
	from     : '2026-12-01',
	to       : '2026-12-31',
	limit    : 20,
} )
const upcoming = await calendar.upcoming( {
	days  : 14,
	limit : 5,
} )

const created = await calendar.add( {
	title    : 'Team meeting',
	calendar : 'Work',
	start    : '2026-12-21 10:00',
	duration : 30,
	location : 'Office',
	notes    : 'Weekly sync',
} )

const removed = await calendar.remove( 'Team meeting', { calendar: 'Work' } )
```

See the [library reference](https://umac.pigeonposse.com/plugins/calendar/library) for the full API.

## ⚙️ Requirements

- macOS with the Calendar app configured.
- Automation permission for Calendar.app.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/calendar/)
- [CLI reference](https://umac.pigeonposse.com/plugins/calendar/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/calendar/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
