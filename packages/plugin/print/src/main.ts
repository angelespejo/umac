import {
	Argv,
	GLOBAL_BOOLEAN_FLAGS,
	infoStyle,
	liStyle,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Print,
	type PrintOptions,
} from './core'

export const CMD = {
	PRINTERS : 'printers',
	PRINT    : 'print',
	JOBS     : 'jobs',
	STATUS   : 'status',
	CANCEL   : 'cancel',
} as const

const PRINT_BOOLEAN_FLAGS = [
	...GLOBAL_BOOLEAN_FLAGS,
	'landscape',
	'duplex',
]

const parseArgs = ( rawArgs: string[] ): Argv => new Argv( rawArgs, PRINT_BOOLEAN_FLAGS )

const requireArg = ( value: string | undefined, message: string ): string => {

	if ( !value ) throw new Error( message )
	return value

}

const parseCopies = ( args: Argv ): number | undefined => {

	if ( !args.existsFlag( 'copies' ) ) return undefined

	const raw = args.getFlagValue( 'copies' )
	if ( raw === undefined ) throw new Error( '--copies requires a value.' )

	const copies = Number( raw )
	if ( !Number.isInteger( copies ) || copies < 1 )
		throw new Error( `Invalid --copies value: ${raw}. Use a positive integer.` )

	return copies

}

const parsePrinter = ( args: Argv ): string | undefined => {

	if ( !args.existsFlag( 'printer' ) ) return undefined

	const value = args.getFlagValue( 'printer' )
	if ( !value ) throw new Error( '--printer requires a value.' )
	return value

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value    : CMD.PRINTERS,
				desc     : 'List available CUPS printers and the default destination',
				examples : [
					{
						value : '$0 printers',
						desc  : 'List configured printers',
					},
					{
						value : '$0 printers --json',
						desc  : 'List printers as JSON',
					},
				],
			},
			{
				value      : CMD.PRINT,
				posicional : '<file>',
				desc       : 'Submit a file to a printer with lp',
				flags      : [
					{
						value : '--printer <name>',
						desc  : 'Target printer (defaults to the system default)',
					},
					{
						value : '--copies <count>',
						desc  : 'Number of copies (default 1)',
					},
					{
						value : '--landscape',
						desc  : 'Print in landscape orientation',
					},
					{
						value : '--duplex',
						desc  : 'Print on both sides using long-edge binding',
					},
				],
				examples : [
					{
						value : '$0 print document.pdf',
						desc  : 'Print using the default printer',
					},
					{
						value : '$0 print report.pdf --printer Office --copies 2 --duplex',
						desc  : 'Print two duplex copies on a specific printer',
					},
				],
			},
			{
				value    : CMD.JOBS,
				desc     : 'List queued print jobs',
				examples : [
					{
						value : '$0 jobs',
						desc  : 'Show queued jobs',
					},
				],
			},
			{
				value    : CMD.STATUS,
				desc     : 'Show printer status',
				examples : [
					{
						value : '$0 status',
						desc  : 'Show status of printers',
					},
				],
			},
			{
				value      : CMD.CANCEL,
				posicional : '[job-id|all]',
				desc       : 'Cancel a print job or all queued jobs',
				examples   : [
					{
						value : '$0 cancel Office-42',
						desc  : 'Cancel job Office-42',
					},
					{
						value : '$0 cancel all',
						desc  : 'Cancel all queued jobs',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const args  = parseArgs( argv.args )
		const print = new Print()

		if ( args.existsCmd( CMD.PRINTERS ) ) {

			const result = await print.printers()

			if ( io.json ) {

				io.data( result )
				return

			}

			if ( !result.printers.length ) {

				io.out( infoStyle( [ 'Printers:', 'none configured' ] ) )
				return

			}

			io.out( infoStyle( [ 'Default:', result.default ?? 'none' ] ) )
			for ( const printer of result.printers ) {

				const marker = printer.default ? '* ' : '  '
				io.out( liStyle( `${marker}${printer.name} — ${printer.status} (${printer.enabled ? 'enabled' : 'disabled'})` ) )

			}

			return

		}

		if ( args.existsCmd( CMD.PRINT ) ) {

			const values                = args.getCmdValues( CMD.PRINT ) || []
			const file                  = requireArg( values[0], 'Please specify a file to print. Example: print print document.pdf' )
			const options: PrintOptions = {
				printer   : parsePrinter( args ),
				copies    : parseCopies( args ),
				landscape : args.existsFlag( 'landscape' ),
				duplex    : args.existsFlag( 'duplex' ),
			}
			const result                = await print.print( file, options )

			if ( io.json ) io.data( result )
			else {

				const target = result.printer ? ` to ${result.printer}` : ''
				io.success( `Print job submitted${target}: ${result.job ?? 'unknown job'} (${result.copies} copy(ies))` )

			}
			return

		}

		if ( args.existsCmd( CMD.JOBS ) ) {

			const result = await print.jobs()

			if ( io.json ) {

				io.data( result )
				return

			}

			if ( !result.length ) {

				io.out( infoStyle( [ 'Jobs:', 'none' ] ) )
				return

			}

			for ( const job of result ) {

				const size = job.size === null ? '-' : String( job.size )
				io.out( liStyle( `${job.id}  ${job.user}  ${size}  ${job.submittedAt}` ) )

			}

			return

		}

		if ( args.existsCmd( CMD.STATUS ) ) {

			const result = await print.status()

			if ( io.json ) {

				io.data( result )
				return

			}

			if ( !result.length ) {

				io.out( infoStyle( [ 'Status:', 'no printers' ] ) )
				return

			}

			for ( const printer of result )
				io.out( liStyle( `${printer.name}: ${printer.status} (${printer.enabled ? 'enabled' : 'disabled'})` ) )

			return

		}

		if ( args.existsCmd( CMD.CANCEL ) ) {

			const values = args.getCmdValues( CMD.CANCEL ) || []
			const target = requireArg( values[0], 'Please specify a job ID or "all". Example: print cancel Office-42' )
			const result = await print.cancel( target )

			if ( io.json ) io.data( result )
			else if ( result.target === 'all' ) io.success( 'Cancelled all print jobs' )
			else io.success( `Cancelled print job: ${result.target}` )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Print,
}

export {
	parseJobLine,
	parsePrinterStatusLine,
	parsePrintersOutput,
	parseStatusOutput,
} from './core'

export type {
	CancelResult,
	PrinterInfo,
	PrinterStatus,
	PrintersResult,
	PrintJob,
	PrintOptions,
	PrintResult,
} from './core'
