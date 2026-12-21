---
title: Library
description: "TypeScript API for @umac-js/calendar."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Calendar library

## Installation

```bash
npm install @umac-js/calendar
# or
pnpm add @umac-js/calendar
```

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

## Methods

- `calendars()`: list calendars with name and color.
- `list(options?)`: list events by calendar, date range and limit.
- `upcoming(options?)`: list upcoming events for a number of days and limit.
- `add(input)`: create an event with start, optional end or duration, location, notes and all-day flag.
- `remove(title, options?)`: remove events matching an exact title, optionally filtered by calendar and date range.

## Types

`CalendarInfo`, `CalendarEvent`, `ListEventsOptions`, `UpcomingEventsOptions`, `AddEventInput`, `RemoveEventsOptions` and `DateParts` are exported from the package.

## Related

- [CLI reference](/plugins/calendar/cli)
- [Plugin overview](/plugins/calendar/)
