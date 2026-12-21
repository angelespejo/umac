import {
	infoStyle,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Calendar,
	type CalendarEvent,
} from './core'

export const CMD = {
	CALENDARS : 'calendars',
	LIST      : 'list',
	UPCOMING  : 'upcoming',
	ADD       : 'add',
	REMOVE    : 'remove',
} as const

const parsePositiveInt = ( value: string | undefined, name: string ): number | undefined => {

	if ( value === undefined ) return undefined
	const parsed = Number( value )
	if ( !Number.isInteger( parsed ) || parsed < 1 )
		throw new Error( `Invalid value for ${name}: ${value}. Use a positive integer.` )
	return parsed

}

const formatEvent = ( event: CalendarEvent, index?: number ) => {

	const lines = [
		`${index !== undefined ? `${index + 1}. ` : ''}[${event.title}]`,
		`• Calendar : ${event.calendar}`,
		`• Start    : ${event.start}`,
		`• End      : ${event.end}`,
	]
	if ( event.allDay ) lines.push( '• All day  : yes' )
	if ( event.location ) lines.push( `• Location : ${event.location}` )
	if ( event.notes ) lines.push( `• Notes    : ${event.notes}` )
	return lines.join( '\n' )

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value    : CMD.CALENDARS,
				desc     : 'List calendars with their name and color',
				examples : [
					{
						value : '$0 calendars',
						desc  : 'List all calendars',
					},
					{
						value : '$0 calendars --json',
						desc  : 'List all calendars as JSON',
					},
				],
			},
			{
				value : CMD.LIST,
				desc  : 'List events in a date range (defaults to today and the next 7 days)',
				flags : [
					{
						value : '--calendar <name>',
						desc  : 'Filter by calendar name',
					},
					{
						value : '--from <YYYY-MM-DD[ HH:mm]>',
						desc  : 'Start of the range',
					},
					{
						value : '--to <YYYY-MM-DD[ HH:mm]>',
						desc  : 'End of the range',
					},
					{
						value : '--limit <n>',
						desc  : 'Maximum number of events',
					},
				],
				examples : [
					{
						value : '$0 list',
						desc  : 'List events for today and the next 7 days',
					},
					{
						value : '$0 list --calendar Work --from 2026-12-01 --to 2026-12-31 --limit 20',
						desc  : 'List events in a calendar for a date range',
					},
				],
			},
			{
				value : CMD.UPCOMING,
				desc  : 'List upcoming events from now',
				flags : [
					{
						value : '--days <n>',
						desc  : 'Number of days ahead to look (default 7)',
					},
					{
						value : '--limit <n>',
						desc  : 'Maximum number of events (default 10)',
					},
				],
				examples : [
					{
						value : '$0 upcoming',
						desc  : 'Show upcoming events',
					},
					{
						value : '$0 upcoming --days 30 --limit 5 --json',
						desc  : 'Show the next 5 events in the next 30 days as JSON',
					},
				],
			},
			{
				value      : CMD.ADD,
				posicional : '<title>',
				desc       : 'Create a new event',
				flags      : [
					{
						value : '--calendar <name>',
						desc  : 'Target calendar name',
					},
					{
						value : '--start <YYYY-MM-DD HH:mm>',
						desc  : 'Event start date and time',
					},
					{
						value : '--end <YYYY-MM-DD HH:mm>',
						desc  : 'Event end date and time',
					},
					{
						value : '--duration <minutes>',
						desc  : 'Event duration in minutes (default 60)',
					},
					{
						value : '--location <text>',
						desc  : 'Event location',
					},
					{
						value : '--notes <text>',
						desc  : 'Event notes',
					},
					{
						value : '--all-day',
						desc  : 'Create an all-day event',
					},
				],
				examples : [
					{
						value : '$0 add "Team meeting" --calendar Work --start "2026-12-21 10:00" --duration 30',
						desc  : 'Create a 30 minute event',
					},
					{
						value : '$0 add "Holiday" --calendar Home --start "2026-12-25 00:00" --all-day --notes "Day off"',
						desc  : 'Create an all-day event',
					},
				],
			},
			{
				value      : CMD.REMOVE,
				posicional : '<title>',
				desc       : 'Remove events matching an exact title (destructive)',
				flags      : [
					{
						value : '--calendar <name>',
						desc  : 'Restrict removal to a calendar',
					},
					{
						value : '--from <YYYY-MM-DD[ HH:mm]>',
						desc  : 'Only remove events starting at or after this date',
					},
					{
						value : '--to <YYYY-MM-DD[ HH:mm]>',
						desc  : 'Only remove events starting at or before this date',
					},
				],
				examples : [
					{
						value : '$0 remove "Team meeting" --calendar Work',
						desc  : 'Remove matching events from the Work calendar',
					},
					{
						value : '$0 remove "Holiday" --from 2026-12-25 --to 2026-12-25 --json',
						desc  : 'Remove matching events in a date range as JSON',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const calendar = new Calendar()

		if ( argv.existsCmd( CMD.CALENDARS ) ) {

			const result = await calendar.calendars()
			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Calendars:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( result.map( item => `• ${item.name}${item.color ? ` (${item.color})` : ''}` ).join( '\n' ) )

			}
			return

		}

		if ( argv.existsCmd( CMD.LIST ) ) {

			const result = await calendar.list( {
				calendar : argv.getFlagValue( 'calendar' ),
				from     : argv.getFlagValue( 'from' ),
				to       : argv.getFlagValue( 'to' ),
				limit    : parsePositiveInt( argv.getFlagValue( 'limit' ), '--limit' ),
			} )

			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Events:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( `\n${result.map( ( event, index ) => formatEvent( event, index ) ).join( '\n\n' )}\n` )

			}
			return

		}

		if ( argv.existsCmd( CMD.UPCOMING ) ) {

			const result = await calendar.upcoming( {
				days  : parsePositiveInt( argv.getFlagValue( 'days' ), '--days' ),
				limit : parsePositiveInt( argv.getFlagValue( 'limit' ), '--limit' ),
			} )

			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Upcoming events:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( `\n${result.map( ( event, index ) => formatEvent( event, index ) ).join( '\n\n' )}\n` )

			}
			return

		}

		if ( argv.existsCmd( CMD.ADD ) ) {

			const values   = argv.getCmdValues( CMD.ADD ) || []
			const title    = values.join( ' ' ).trim()
			const calName  = argv.getFlagValue( 'calendar' )
			const start    = argv.getFlagValue( 'start' )
			const end      = argv.getFlagValue( 'end' )
			const duration = argv.getFlagValue( 'duration' )
			const location = argv.getFlagValue( 'location' )
			const notes    = argv.getFlagValue( 'notes' )
			const allDay   = argv.existsFlag( 'all-day' )

			if ( !title ) throw new Error( 'Please specify an event title. Example: calendar add "Meeting" --calendar Work --start "2026-12-21 10:00"' )
			if ( !calName ) throw new Error( 'Please specify a calendar with --calendar <name>.' )
			if ( !start ) throw new Error( 'Please specify a start date with --start "YYYY-MM-DD HH:mm".' )

			let durationValue: number | undefined
			if ( duration !== undefined ) {

				durationValue = Number( duration )
				if ( !Number.isFinite( durationValue ) || durationValue <= 0 )
					throw new Error( `Invalid value for --duration: ${duration}. Use a positive number of minutes.` )

			}

			const result = await calendar.add( {
				title,
				calendar : calName,
				start,
				end,
				duration : durationValue,
				location,
				notes,
				allDay,
			} )

			if ( io.json ) io.data( result )
			else {

				io.success( `Event "${result.title}" created successfully` )
				io.out( formatEvent( result ) )

			}
			return

		}

		if ( argv.existsCmd( CMD.REMOVE ) ) {

			const values = argv.getCmdValues( CMD.REMOVE ) || []
			const title  = values.join( ' ' ).trim()
			if ( !title ) throw new Error( 'Please specify the exact title of the event to remove.' )

			const result = await calendar.remove( title, {
				calendar : argv.getFlagValue( 'calendar' ),
				from     : argv.getFlagValue( 'from' ),
				to       : argv.getFlagValue( 'to' ),
			} )

			if ( io.json ) io.data( result )
			else io.success( `${result.length} event(s) removed successfully` )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	Calendar,
	cli,
}

export type {
	AddEventInput,
	CalendarEvent,
	CalendarInfo,
	DateParts,
	ListEventsOptions,
	RemoveEventsOptions,
	UpcomingEventsOptions,
} from './core'
