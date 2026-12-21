---
title: Library
description: "TypeScript API for @umac-js/reminders."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Reminders library

## Installation

```bash
npm install @umac-js/reminders
# or
pnpm add @umac-js/reminders
```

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

## Methods

- `lists()`: list reminder lists with id, name and count.
- `list(options?)`: list reminders by list, completion filter and due date range.
- `add(input)`: create a reminder with due date, notes and priority.
- `complete(title, options?)`: mark the first matching incomplete reminder as completed.
- `remove(title, options?)`: remove the first reminder matching an exact title.
- `search(query, options?)`: search reminders whose name contains the query.

## Types

`ReminderList`, `Reminder`, `ReminderFilter`, `ListRemindersOptions`, `AddReminderInput`, `ReminderTargetOptions` and `DateParts` are exported from the package.

## Related

- [CLI reference](/plugins/reminders/cli)
- [Plugin overview](/plugins/reminders/)
