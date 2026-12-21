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
	Launch,
	type LaunchAgent,
	type LaunchLogs,
	type LaunchScope,
} from './core'

export const CMD = {
	LIST   : 'list',
	INFO   : 'info',
	STATUS : 'status',
	LOAD   : 'load',
	UNLOAD : 'unload',
	START  : 'start',
	STOP   : 'stop',
	LOGS   : 'logs',
} as const

const parsePositiveInt = ( value: string | undefined, name: string ): number | undefined => {

	if ( value === undefined ) return undefined
	const parsed = Number( value )
	if ( !Number.isInteger( parsed ) || parsed < 1 )
		throw new Error( `Invalid value for ${name}: ${value}. Use a positive integer.` )
	return parsed

}

const formatAgent = ( agent: LaunchAgent ) => {

	const lines = [
		`[${agent.loaded ? 'loaded' : 'unloaded'}] ${agent.label}`,
		`• Path      : ${agent.path}`,
		`• Scope     : ${agent.scope}`,
		`• PID       : ${agent.pid ?? '-'}`,
		`• Last exit : ${agent.lastExitCode ?? '-'}`,
		`• Command   : ${agent.programArguments.length ? agent.programArguments.join( ' ' ) : '-'}`,
		`• RunAtLoad : ${agent.runAtLoad ? 'yes' : 'no'}`,
	]
	if ( agent.startInterval !== undefined ) lines.push( `• Interval  : every ${agent.startInterval}s` )
	if ( agent.startCalendarInterval !== undefined ) lines.push( `• Calendar  : ${JSON.stringify( agent.startCalendarInterval )}` )
	if ( agent.standardOutPath ) lines.push( `• Stdout    : ${agent.standardOutPath}` )
	if ( agent.standardErrorPath ) lines.push( `• Stderr    : ${agent.standardErrorPath}` )
	return lines.join( '\n' )

}

const formatLogs = ( logs: LaunchLogs ) => {

	const lines: string[] = []
	const render          = ( name: string, log: LaunchLogs['stdout'] ) => {

		if ( !log ) {

			lines.push( `${name}: (not configured)` )
			return

		}

		lines.push( `${name}: ${log.path}${log.exists ? '' : ' (missing)'}` )
		if ( log.lines.length === 0 ) lines.push( '  (no output)' )
		else lines.push( ...log.lines.map( line => `  ${line}` ) )

	}

	render( 'stdout', logs.stdout )
	render( 'stderr', logs.stderr )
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
				value : CMD.LIST,
				desc  : 'List launch agents and daemons with their launchctl status',
				flags : [
					{
						value : '--user',
						desc  : 'Scan ~/Library/LaunchAgents (default)',
					},
					{
						value : '--system',
						desc  : 'Scan /Library/LaunchAgents and /Library/LaunchDaemons',
					},
					{
						value : '--all',
						desc  : 'Scan user and system locations',
					},
				],
				examples : [
					{
						value : '$0 list',
						desc  : 'List user launch agents',
					},
					{
						value : '$0 list --all --json',
						desc  : 'List all launch agents and daemons as JSON',
					},
				],
			},
			{
				value      : CMD.INFO,
				posicional : '<label|path>',
				desc       : 'Show parsed details and plist path for a job',
				examples   : [
					{
						value : '$0 info com.example.agent',
						desc  : 'Show details for a job',
					},
				],
			},
			{
				value      : CMD.STATUS,
				posicional : '<label>',
				desc       : 'Show whether a job is loaded, its PID and last exit code',
				examples   : [
					{
						value : '$0 status com.example.agent',
						desc  : 'Show launchd status for a job',
					},
				],
			},
			{
				value      : CMD.LOAD,
				posicional : '<label|path>',
				desc       : 'Load a job with launchctl bootstrap (falls back to load -w)',
				examples   : [
					{
						value : '$0 load com.example.agent',
						desc  : 'Load a user launch agent',
					},
					{
						value : '$0 load /Library/LaunchDaemons/com.example.daemon.plist',
						desc  : 'Load a system daemon (may require sudo)',
					},
				],
			},
			{
				value      : CMD.UNLOAD,
				posicional : '<label|path>',
				desc       : 'Unload a job with launchctl bootout (falls back to unload -w)',
				examples   : [
					{
						value : '$0 unload com.example.agent',
						desc  : 'Unload a user launch agent',
					},
				],
			},
			{
				value      : CMD.START,
				posicional : '<label>',
				desc       : 'Start a loaded job with launchctl kickstart -k',
				examples   : [
					{
						value : '$0 start com.example.agent',
						desc  : 'Start a loaded job',
					},
				],
			},
			{
				value      : CMD.STOP,
				posicional : '<label>',
				desc       : 'Stop a loaded job with launchctl kill SIGTERM',
				examples   : [
					{
						value : '$0 stop com.example.agent',
						desc  : 'Stop a loaded job',
					},
				],
			},
			{
				value      : CMD.LOGS,
				posicional : '<label>',
				desc       : 'Read the last lines of StandardOutPath and StandardErrorPath',
				flags      : [
					{
						value : '--lines <n>',
						desc  : 'Number of trailing lines (default 20)',
					},
				],
				examples : [
					{
						value : '$0 logs com.example.agent --lines 50',
						desc  : 'Show the last 50 lines of the job logs',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const launch = new Launch()

		if ( argv.existsCmd( CMD.LIST ) ) {

			const flags = [
				argv.has( 'user' ),
				argv.has( 'system' ),
				argv.has( 'all' ),
			]
			if ( flags.filter( Boolean ).length > 1 )
				throw new Error( 'Use only one of --user, --system or --all.' )

			const scope: LaunchScope = argv.has( 'all' )
				? 'all'
				: argv.has( 'system' )
					? 'system'
					: 'user'

			const result = await launch.list( scope )

			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Launch jobs:', `${result.length}` ] ) )
				if ( result.length === 0 ) return
				io.out( `\n${result.map( formatAgent ).join( '\n\n' )}\n` )

			}
			return

		}

		if ( argv.existsCmd( CMD.INFO ) ) {

			const values = argv.getCmdValues( CMD.INFO ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label or plist path.' )

			const result = await launch.info( target )
			if ( io.json ) io.data( result )
			else io.out( formatAgent( result ) )
			return

		}

		if ( argv.existsCmd( CMD.STATUS ) ) {

			const values = argv.getCmdValues( CMD.STATUS ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label.' )

			const result = await launch.status( target )
			if ( io.json ) io.data( result )
			else {

				io.out( [
					`${result.label}: ${result.loaded ? 'loaded' : 'not loaded'}`,
					`• PID       : ${result.pid ?? '-'}`,
					`• Last exit : ${result.lastExitCode ?? '-'}`,
					`• Path      : ${result.path ?? '-'}`,
				].join( '\n' ) )

			}
			return

		}

		if ( argv.existsCmd( CMD.LOAD ) ) {

			const values = argv.getCmdValues( CMD.LOAD ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label or plist path.' )

			const result = await launch.load( target )
			if ( io.json ) io.data( result )
			else {

				io.success( `Job "${result.label}" loaded successfully${result.fallback ? ' (fallback load -w)' : ''}` )
				if ( result.requiresSudo ) io.warn( [ 'System job', 'Administrator privileges (sudo) may be required' ] )

			}
			return

		}

		if ( argv.existsCmd( CMD.UNLOAD ) ) {

			const values = argv.getCmdValues( CMD.UNLOAD ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label or plist path.' )

			const result = await launch.unload( target )
			if ( io.json ) io.data( result )
			else {

				io.success( `Job "${result.label}" unloaded successfully${result.fallback ? ' (fallback unload -w)' : ''}` )
				if ( result.requiresSudo ) io.warn( [ 'System job', 'Administrator privileges (sudo) may be required' ] )

			}
			return

		}

		if ( argv.existsCmd( CMD.START ) ) {

			const values = argv.getCmdValues( CMD.START ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label.' )

			const result = await launch.start( target )
			if ( io.json ) io.data( result )
			else {

				io.success( `Job "${result.label}" started successfully` )
				if ( result.requiresSudo ) io.warn( [ 'System job', 'Administrator privileges (sudo) may be required' ] )

			}
			return

		}

		if ( argv.existsCmd( CMD.STOP ) ) {

			const values = argv.getCmdValues( CMD.STOP ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label.' )

			const result = await launch.stop( target )
			if ( io.json ) io.data( result )
			else {

				io.success( `Job "${result.label}" stopped successfully` )
				if ( result.requiresSudo ) io.warn( [ 'System job', 'Administrator privileges (sudo) may be required' ] )

			}
			return

		}

		if ( argv.existsCmd( CMD.LOGS ) ) {

			const values = argv.getCmdValues( CMD.LOGS ) || []
			const target = values[0]
			if ( !target ) throw new Error( 'Please specify a job label.' )

			const result = await launch.logs( target, parsePositiveInt( argv.getFlagValue( 'lines' ), '--lines' ) )
			if ( io.json ) io.data( result )
			else io.out( formatLogs( result ) )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Launch,
}

export type {
	CalendarInterval,
	LaunchAction,
	LaunchActionResult,
	LaunchAgent,
	LaunchctlEntry,
	LaunchctlMap,
	LaunchLog,
	LaunchLogs,
	LaunchScope,
	LaunchScopeName,
	LaunchStatus,
} from './core'
