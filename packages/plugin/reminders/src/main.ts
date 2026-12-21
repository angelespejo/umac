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
	Reminders,
	type Reminder,
	type ReminderFilter,
} from './core'

export const CMD = {
	LISTS    : 'lists',
	LIST     : 'list',
	ADD      : 'add',
	COMPLETE : 'complete',
	REMOVE   : 'remove',
	SEARCH   : 'search',
} as const

const parsePriority = ( value: string | undefined ): number | undefined => {

	if ( value === undefined ) return undefined
	const parsed = Number( value )
	if ( !Number.isInteger( parsed ) || parsed < 0 || parsed > 9 )
		throw new Error( `Invalid priority: ${value}. Use an integer between 0 and 9.` )
	return parsed

}

const formatReminder = ( reminder: Reminder, index?: number ) => {

	const lines = [
		`${index !== undefined ? `${index + 1}. ` : ''}[${reminder.name}]`,
		`• List      : ${reminder.list}`,
		`• Status    : ${reminder.completed ? 'completed' : 'pending'}`,
		`• Due       : ${reminder.dueDate ?? 'none'}`,
		`• Priority  : ${reminder.priority}`,
		`• ID        : ${reminder.id}`,
	]
	if ( reminder.notes ) lines.push( `• Notes     : ${reminder.notes}` )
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
				value    : CMD.LISTS,
				desc     : 'List reminder lists',
				examples : [
					{
						value : '$0 lists',
						desc  : 'List all reminder lists',
					},
					{
						value : '$0 lists --json',
						desc  : 'List reminder lists as JSON',
					},
				],
			},
			{
				value : CMD.LIST,
				desc  : 'List reminders (defaults to pending reminders)',
				flags : [
					{
						value : '--list <name>',
						desc  : 'Filter by list name',
					},
					{
						value : '--all',
						desc  : 'Include completed and pending reminders',
					},
					{
						value : '--completed',
						desc  : 'Show only completed reminders',
					},
					{
						value : '--pending',
						desc  : 'Show only pending reminders (default)',
					},
					{
						value : '--from <YYYY-MM-DD[ HH:mm]>',
						desc  : 'Only reminders due on or after this date',
					},
					{
						value : '--to <YYYY-MM-DD[ HH:mm]>',
						desc  : 'Only reminders due on or before this date',
					},
				],
				examples : [
					{
						value : '$0 list',
						desc  : 'List pending reminders',
					},
					{
						value : '$0 list --list Work --all --from 2026-12-01 --to 2026-12-31',
						desc  : 'List all reminders in a list due in December',
					},
				],
			},
			{
				value      : CMD.ADD,
				posicional : '<title>',
				desc       : 'Create a new reminder',
				flags      : [
					{
						value : '--list <name>',
						desc  : 'Target list name (default "Reminders")',
					},
					{
						value : '--due <YYYY-MM-DD[ HH:mm]>',
						desc  : 'Due date and optional time',
					},
					{
						value : '--notes <text>',
						desc  : 'Reminder notes',
					},
					{
						value : '--priority <0-9>',
						desc  : 'Reminder priority (default 0)',
					},
				],
				examples : [
					{
						value : '$0 add "Buy milk" --list Home --due "2026-12-21 18:00"',
						desc  : 'Create a reminder with a due date',
					},
					{
						value : '$0 add "Call dentist" --priority 5 --notes "Ask for appointment"',
						desc  : 'Create a reminder with priority and notes',
					},
				],
			},
			{
				value      : CMD.COMPLETE,
				posicional : '<title>',
				desc       : 'Mark a reminder as completed',
				flags      : [
					{
						value : '--list <name>',
						desc  : 'Restrict the search to a list',
					},
				],
				examples : [
					{
						value : '$0 complete "Buy milk" --list Home',
						desc  : 'Complete a reminder in a list',
					},
				],
			},
			{
				value      : CMD.REMOVE,
				posicional : '<title>',
				desc       : 'Remove a reminder (destructive)',
				flags      : [
					{
						value : '--list <name>',
						desc  : 'Restrict the search to a list',
					},
				],
				examples : [
					{
						value : '$0 remove "Buy milk" --list Home',
						desc  : 'Remove a reminder from a list',
					},
				],
			},
			{
				value      : CMD.SEARCH,
				posicional : '<query>',
				desc       : 'Search reminders by name',
				flags      : [
					{
						value : '--list <name>',
						desc  : 'Restrict the search to a list',
					},
				],
				examples : [
					{
						value : '$0 search "milk" --json',
						desc  : 'Search reminders containing "milk" as JSON',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const reminders = new Reminders()

		if ( argv.existsCmd( CMD.LISTS ) ) {

			const result = await reminders.lists()
			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Lists:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( result.map( item => `• ${item.name} (${item.count} reminder(s))${item.id ? ` — ${item.id}` : ''}` ).join( '\n' ) )

			}
			return

		}

		if ( argv.existsCmd( CMD.LIST ) ) {

			const flags = [
				argv.has( 'all' ),
				argv.has( 'completed' ),
				argv.has( 'pending' ),
			]
			if ( flags.filter( Boolean ).length > 1 )
				throw new Error( 'Use only one of --all, --completed or --pending.' )

			const filter: ReminderFilter = argv.has( 'all' )
				? 'all'
				: argv.has( 'completed' )
					? 'completed'
					: 'pending'

			const result = await reminders.list( {
				list : argv.getFlagValue( 'list' ),
				filter,
				from : argv.getFlagValue( 'from' ),
				to   : argv.getFlagValue( 'to' ),
			} )

			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Reminders:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( `\n${result.map( ( reminder, index ) => formatReminder( reminder, index ) ).join( '\n\n' )}\n` )

			}
			return

		}

		if ( argv.existsCmd( CMD.ADD ) ) {

			const values = argv.getCmdValues( CMD.ADD ) || []
			const title  = values.join( ' ' ).trim()
			if ( !title ) throw new Error( 'Please specify a reminder title. Example: reminders add "Buy milk" --list Home' )

			const result = await reminders.add( {
				title,
				list     : argv.getFlagValue( 'list' ),
				due      : argv.getFlagValue( 'due' ),
				notes    : argv.getFlagValue( 'notes' ),
				priority : parsePriority( argv.getFlagValue( 'priority' ) ),
			} )

			if ( io.json ) io.data( result )
			else {

				io.success( `Reminder "${result.name}" created successfully` )
				io.out( formatReminder( result ) )

			}
			return

		}

		if ( argv.existsCmd( CMD.COMPLETE ) ) {

			const values = argv.getCmdValues( CMD.COMPLETE ) || []
			const title  = values.join( ' ' ).trim()
			if ( !title ) throw new Error( 'Please specify the reminder title to complete.' )

			const result = await reminders.complete( title, { list: argv.getFlagValue( 'list' ) } )

			if ( io.json ) io.data( result )
			else io.success( `Reminder "${result.name}" completed successfully` )
			return

		}

		if ( argv.existsCmd( CMD.REMOVE ) ) {

			const values = argv.getCmdValues( CMD.REMOVE ) || []
			const title  = values.join( ' ' ).trim()
			if ( !title ) throw new Error( 'Please specify the reminder title to remove.' )

			const result = await reminders.remove( title, { list: argv.getFlagValue( 'list' ) } )

			if ( io.json ) io.data( result )
			else io.success( `Reminder "${result.name}" removed successfully` )
			return

		}

		if ( argv.existsCmd( CMD.SEARCH ) ) {

			const values = argv.getCmdValues( CMD.SEARCH ) || []
			const query  = values.join( ' ' ).trim()
			if ( !query ) throw new Error( 'Please specify a search query.' )

			const result = await reminders.search( query, { list: argv.getFlagValue( 'list' ) } )

			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Matches:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( `\n${result.map( ( reminder, index ) => formatReminder( reminder, index ) ).join( '\n\n' )}\n` )

			}
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Reminders,
}

export type {
	AddReminderInput,
	DateParts,
	ListRemindersOptions,
	Reminder,
	ReminderFilter,
	ReminderList,
	ReminderTargetOptions,
} from './core'
