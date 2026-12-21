import {
	colorsEnabled,
	writeNdjson,
	type Argv,
	type CliIO,
} from '@umac-js/utils'
import process from 'node:process'

import { CliCore }   from './_shared'
import {
	Monitor,
	withNetworkRates,
	type NetworkActivityInfo,
	type ProcessOptions,
	type ProcessSort,
} from './monitor'
import {
	formatMemory,
	formatProcesses,
	formatSnapshot,
} from './monitor.format'

const monitor = new Monitor()

const SORT_OPTIONS: ProcessSort[] = [
	'cpu',
	'mem',
	'pid',
	'name',
]

const parsePositiveNumber = (
	value: string | undefined,
	name: string,
	fallback: number,
): number => {

	if ( value === undefined ) return fallback
	const num = Number( value )
	if ( !Number.isFinite( num ) || num <= 0 )
		throw new Error( `Invalid value for ${name}: ${value}. Expected a positive number.` )

	return num

}

const parsePositiveInteger = (
	value: string | undefined,
	name: string,
	fallback: number,
): number => {

	if ( value === undefined ) return fallback
	const num = Number( value )
	if ( !Number.isInteger( num ) || num < 1 )
		throw new Error( `Invalid value for ${name}: ${value}. Expected a positive integer.` )

	return num

}

const parseSort = ( value: string | undefined, fallback: ProcessSort = 'cpu' ): ProcessSort => {

	if ( value === undefined ) return fallback
	const normalized = value.toLowerCase() as ProcessSort
	if ( !SORT_OPTIONS.includes( normalized ) )
		throw new Error( `Invalid sort option: ${value}. Use cpu, mem, pid or name.` )

	return normalized

}

const isJsonOutput = ( {
	argv, io,
}: {
	argv : Argv
	io   : CliIO
} ): boolean => Boolean( io.json || argv.getFlagValue( 'res' ) === 'json' || argv.getFlagValue( 'r' ) === 'json' )

const sleep = ( ms: number ) => new Promise( resolve => setTimeout( resolve, ms ) )

const runWatch = async (
	options: {
		interval : number
		rows     : number
		sort     : ProcessSort
		filter?  : string
		color    : boolean
	},
): Promise<void> => {

	const write   = ( value: string ) => process.stdout.write( value )
	const cleanup = () => write( '\x1b[?25h\x1b[?1049l' )
	const exit    = () => {

		cleanup()
		process.exit( 0 )

	}

	process.once( 'SIGINT', exit )
	process.once( 'SIGTERM', exit )
	write( '\x1b[?1049h\x1b[?25l' )

	let previousNetwork: NetworkActivityInfo | undefined,
		previousTime: number | undefined

	try {

		while ( true ) {

			const started     = Date.now()
			const snapshot    = await monitor.snapshot( {
				limit  : options.rows,
				sort   : options.sort,
				filter : options.filter,
			} )
			const capturedAt  = Date.now()
			const elapsedTime = previousTime ? ( capturedAt - previousTime ) / 1000 : undefined

			if ( previousNetwork && elapsedTime )
				snapshot.network = withNetworkRates( previousNetwork, snapshot.network, elapsedTime )

			previousNetwork = snapshot.network
			previousTime    = capturedAt

			const time    = new Date( capturedAt ).toTimeString().slice( 0, 8 )
			const header  = `umac system monitor · ${time} · refresh ${options.interval}s · Ctrl+C to exit`
			const content = `${header}\n\n${formatSnapshot( snapshot, {
				color : options.color,
				width : process.stdout.columns || 120,
			} )}\n`
			write( `\x1b[2J\x1b[H${content}` )

			const elapsed = Date.now() - started
			await sleep( Math.max( 0, options.interval * 1000 - elapsed ) )

		}

	}
	finally {

		process.off( 'SIGINT', exit )
		process.off( 'SIGTERM', exit )
		cleanup()

	}

}

export const cliMonitor: CliCore = {
	cmd : {
		value : 'monitor',
		desc  : 'Show system activity: CPU, memory, swap, disk, network and processes',
		flags : [
			{
				value : '--watch',
				desc  : 'Keep refreshing a live view in the terminal (Ctrl+C to exit)',
			},
			{
				value : '--interval <seconds>',
				desc  : 'Refresh interval for --watch (default 2)',
			},
			{
				value : '--ndjson',
				desc  : 'Stream one JSON object per line (use with --watch)',
			},
			{
				value : '--rows, -n <count>',
				desc  : 'Number of processes to show (default 15)',
			},
			{
				value : '--sort <by>',
				desc  : 'Sort processes by: cpu (default), mem, pid or name',
			},
			{
				value : '--filter <text>',
				desc  : 'Only show processes whose command contains this text',
			},
			{
				value : '-r, --res <format>',
				desc  : 'Output format: "text" (default) or "json"',
			},
		],
		examples : [
			{
				value : '$0 monitor',
				desc  : 'Take a single system activity snapshot',
			},
			{
				value : '$0 monitor --watch',
				desc  : 'Open the live system monitor',
			},
			{
				value : '$0 monitor --sort mem --rows 10',
				desc  : 'Show the top 10 processes by memory usage',
			},
			{
				value : '$0 monitor --json',
				desc  : 'Output the full snapshot as JSON',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const options = {
			rows     : parsePositiveInteger( argv.getFlagValue( 'rows' ) ?? argv.getFlagValue( 'n' ), '--rows', 15 ),
			sort     : parseSort( argv.getFlagValue( 'sort' ) ),
			filter   : argv.getFlagValue( 'filter' )?.trim() || undefined,
			interval : parsePositiveNumber( argv.getFlagValue( 'interval' ), '--interval', 2 ),
		}
		const json    = isJsonOutput( {
			argv,
			io,
		} )
		const ndjson  = argv.existsFlag( 'ndjson' )
		const watch   = argv.existsFlag( 'watch' ) && !json && process.stdout.isTTY

		if ( ndjson ) {

			const stop = () => process.exit( 0 )
			process.once( 'SIGINT', stop )
			process.once( 'SIGTERM', stop )
			while ( true ) {

				const snapshot = await monitor.snapshot( {
					limit  : options.rows,
					sort   : options.sort,
					filter : options.filter,
				} )
				writeNdjson( {
					timestamp : new Date().toISOString(),
					snapshot,
				} )
				await sleep( Math.max( 1, options.interval ) * 1000 )

			}

		}

		if ( watch ) {

			await runWatch( {
				...options,
				color : colorsEnabled(),
			} )
			return

		}

		const snapshot = await monitor.snapshot( {
			limit  : options.rows,
			sort   : options.sort,
			filter : options.filter,
		} )

		if ( json ) io.data( snapshot )
		else io.out( formatSnapshot( snapshot, {
			color : colorsEnabled(),
			width : process.stdout.columns || 120,
		} ) )

	},
}

export const cliMemory: CliCore = {
	cmd : {
		value : 'memory',
		desc  : 'Show memory usage, swap and memory pressure',
		flags : [
			{
				value : '-r, --res <format>',
				desc  : 'Output format: "text" (default) or "json"',
			},
		],
		examples : [
			{
				value : '$0 memory',
				desc  : 'Show memory, swap and pressure details',
			},
			{
				value : '$0 memory --json',
				desc  : 'Show memory details as JSON',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const memory = await monitor.memory()

		if ( isJsonOutput( {
			argv,
			io,
		} ) ) io.data( memory )
		else io.out( formatMemory( memory, { color: colorsEnabled() } ) )

	},
}

export const cliProcesses: CliCore = {
	cmd : {
		value : 'processes',
		desc  : 'List processes sorted by CPU or memory usage',
		flags : [
			{
				value : '--sort <by>',
				desc  : 'Sort processes by: cpu (default), mem, pid or name',
			},
			{
				value : '--limit, -n <count>',
				desc  : 'Number of processes to show (default 15)',
			},
			{
				value : '--filter <text>',
				desc  : 'Only show processes whose command contains this text',
			},
			{
				value : '--watch',
				desc  : 'Keep refreshing the process list (Ctrl+C to exit)',
			},
			{
				value : '--interval <seconds>',
				desc  : 'Refresh interval for --watch (default 2)',
			},
			{
				value : '--ndjson',
				desc  : 'Stream one JSON object per line (use with --watch)',
			},
			{
				value : '-r, --res <format>',
				desc  : 'Output format: "text" (default) or "json"',
			},
		],
		examples : [
			{
				value : '$0 processes',
				desc  : 'Show top processes by CPU',
			},
			{
				value : '$0 processes --sort mem --limit 10',
				desc  : 'Show top 10 processes by memory',
			},
			{
				value : '$0 processes --filter chrome --json',
				desc  : 'Filter processes and output JSON',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const options: ProcessOptions = {
			sort   : parseSort( argv.getFlagValue( 'sort' ) ),
			limit  : parsePositiveInteger( argv.getFlagValue( 'limit' ) ?? argv.getFlagValue( 'n' ), '--limit', 15 ),
			filter : argv.getFlagValue( 'filter' )?.trim() || undefined,
		}
		const json                    = isJsonOutput( {
			argv,
			io,
		} )
		const watch                   = argv.existsFlag( 'watch' )
		const ndjson                  = argv.existsFlag( 'ndjson' ) || ( watch && json )
		const interval                = parsePositiveNumber( argv.getFlagValue( 'interval' ), '--interval', 2 )

		if ( ndjson && watch ) {

			const stop = () => process.exit( 0 )
			process.once( 'SIGINT', stop )
			process.once( 'SIGTERM', stop )
			while ( true ) {

				const rows = await monitor.processes( options )
				writeNdjson( {
					timestamp : new Date().toISOString(),
					processes : rows,
				} )
				await sleep( Math.max( 1, interval ) * 1000 )

			}

		}

		if ( watch && !json && process.stdout.isTTY ) {

			const write = ( value: string ) => process.stdout.write( value )
			const stop  = () => {

				write( '\x1b[?25h' )
				process.exit( 0 )

			}

			process.once( 'SIGINT', stop )
			process.once( 'SIGTERM', stop )
			write( '\x1b[?25l' )
			while ( true ) {

				const rows = await monitor.processes( options )
				write( `\x1b[2J\x1b[Humac system processes · ${new Date().toLocaleTimeString()} · refresh ${interval}s · Ctrl+C to exit\n\n${formatProcesses( rows, {
					color : colorsEnabled(),
					width : process.stdout.columns || 120,
				} )}\n` )
				await sleep( Math.max( 1, interval ) * 1000 )

			}

		}

		const processes = await monitor.processes( options )

		if ( json ) io.data( processes )
		else io.out( formatProcesses( processes, {
			color : colorsEnabled(),
			width : process.stdout.columns || 120,
		} ) )

	},
}
