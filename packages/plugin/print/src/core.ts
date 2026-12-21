import {
	run,
	validateHomeDir,
} from '@umac-js/utils'
import { stat } from 'node:fs/promises'

export type PrinterInfo = {
	name    : string
	status  : string
	enabled : boolean
	default : boolean
}

export type PrinterStatus = {
	name    : string
	status  : string
	enabled : boolean
}

export type PrintersResult = {
	printers : PrinterInfo[]
	default  : string | null
}

export type PrintJob = {
	id          : string
	printer     : string
	number      : number | null
	user        : string
	size        : number | null
	submittedAt : string
}

export type PrintOptions = {
	printer?   : string
	copies?    : number
	landscape? : boolean
	duplex?    : boolean
}

export type PrintResult = {
	file      : string
	printer   : string | null
	copies    : number
	landscape : boolean
	duplex    : boolean
	job       : string | null
	output    : string
}

export type CancelResult = {
	target    : string
	cancelled : true
}

type CommandResult = {
	code   : number
	stdout : string
	stderr : string
	failed : boolean
}

const assertOk = ( result: CommandResult, fallback: string ): void => {

	if ( result.failed )
		throw new Error( result.stderr.trim() || result.stdout.trim() || fallback )

}

/**
 * Parses a single `lpstat -p` printer line.
 *
 * @param   {string}                              line - Output line.
 * @returns {Omit<PrinterInfo, 'default'> | null}      Parsed printer information.
 */
export const parsePrinterStatusLine = (
	line: string,
): Omit<PrinterInfo, 'default'> | null => {

	const trimmed = line.trim()
	const match   = trimmed.match( /^printer\s+(\S+)\s+(.*)$/ )
	if ( !match ) return null

	const name    = match[1]
	const rest    = match[2].trim()
	const enabled = !/disabled/i.test( rest )
	let status    = rest.replace( /\.$/, '' )

	if ( /disabled/i.test( rest ) ) status = 'disabled'
	else if ( /\bis idle\b/i.test( rest ) ) status = 'idle'
	else if ( /\bnow printing\b/i.test( rest ) ) status = 'printing'
	else if ( /\bis processing\b/i.test( rest ) ) status = 'processing'
	else if ( /\bis stopped\b/i.test( rest ) ) status = 'stopped'

	return {
		name,
		status,
		enabled,
	}

}

/**
 * Parses the combined output of `lpstat -p -d`.
 *
 * @param   {string}         output - Raw `lpstat` output.
 * @returns {PrintersResult}        Printers and default destination.
 */
export const parsePrintersOutput = ( output: string ): PrintersResult => {

	let defaultName               = null as string | null
	const printers: PrinterInfo[] = []

	for ( const line of output.split( '\n' ) ) {

		const trimmed = line.trim()
		if ( !trimmed ) continue

		const defaultMatch = trimmed.match( /^system default destination:\s*(\S+)/i )
		if ( defaultMatch ) {

			defaultName = defaultMatch[1]
			continue

		}

		const parsed = parsePrinterStatusLine( trimmed )
		if ( parsed ) printers.push( {
			...parsed,
			default : false,
		} )

	}

	return {
		printers : printers.map( printer => ( {
			...printer,
			default : printer.name === defaultName,
		} ) ),
		default : defaultName,
	}

}

/**
 * Parses a single `lpstat -o` job line.
 *
 * @param   {string}          line - Output line.
 * @returns {PrintJob | null}      Parsed job information.
 */
export const parseJobLine = ( line: string ): PrintJob | null => {

	const trimmed = line.trim()
	if ( !trimmed || /^no entries/i.test( trimmed ) ) return null

	const parts = trimmed.split( /\s+/ )
	if ( parts.length < 2 ) return null

	const id   = parts[0]
	const user = parts[1] ?? ''
	let index  = 2,
		size   = null as number | null

	if ( index < parts.length && /^\d+$/.test( parts[index] ) ) {

		size = Number( parts[index] )
		index++

	}

	const idMatch = id.match( /^(.*)-(\d+)$/ )
	const printer = idMatch?.[1] ?? id
	const number  = idMatch?.[2] ? Number( idMatch[2] ) : null

	return {
		id,
		printer,
		number,
		user,
		size,
		submittedAt : parts.slice( index ).join( ' ' ),
	}

}

/**
 * Parses the output of `lpstat -p`.
 *
 * @param   {string}          output - Raw `lpstat -p` output.
 * @returns {PrinterStatus[]}        Printer statuses.
 */
export const parseStatusOutput = ( output: string ): PrinterStatus[] => {

	const statuses: PrinterStatus[] = []
	for ( const line of output.split( '\n' ) ) {

		const parsed = parsePrinterStatusLine( line )
		if ( parsed ) statuses.push( parsed )

	}
	return statuses

}

const isNoDestinationsError = ( stderr: string ): boolean =>
	/no destinations|no printers|no system default|destinos|destinations|no se han/i.test( stderr )

export class Print {

	/**
	 * Lists configured CUPS printers and the default destination.
	 *
	 * @returns {Promise<PrintersResult>} Printers and default printer.
	 */
	async printers(): Promise<PrintersResult> {

		const result = await run( 'lpstat', [ '-p', '-d' ] )

		if ( result.failed && isNoDestinationsError( result.stderr ) )
			return {
				printers : [],
				default  : null,
			}

		assertOk( result, 'Could not list printers.' )
		return parsePrintersOutput( result.stdout )

	}

	/**
	 * Gets the status of configured printers.
	 *
	 * @returns {Promise<PrinterStatus[]>} Printer statuses.
	 */
	async status(): Promise<PrinterStatus[]> {

		const result = await run( 'lpstat', [ '-p' ] )

		if ( result.failed && isNoDestinationsError( result.stderr ) ) return []

		assertOk( result, 'Could not get printer status.' )
		return parseStatusOutput( result.stdout )

	}

	/**
	 * Lists queued print jobs.
	 *
	 * @returns {Promise<PrintJob[]>} Queued jobs.
	 */
	async jobs(): Promise<PrintJob[]> {

		const result = await run( 'lpstat', [ '-o' ] )

		if ( result.failed && /no entries|no destinations|destinos|no hay/i.test( result.stderr ) ) return []

		assertOk( result, 'Could not list print jobs.' )

		return result.stdout
			.split( '\n' )
			.map( line => parseJobLine( line ) )
			.filter( ( job ): job is PrintJob => Boolean( job ) )

	}

	/**
	 * Submits a file to a CUPS printer.
	 *
	 * @param   {string}               file      - File to print.
	 * @param   {PrintOptions}         [options] - Print options.
	 * @returns {Promise<PrintResult>}           Print result.
	 */
	async print( file: string, options: PrintOptions = {} ): Promise<PrintResult> {

		const resolved = validateHomeDir( file )
		const stats    = await stat( resolved )

		if ( !stats.isFile() ) throw new Error( `Not a file: ${resolved}` )

		const copies = options.copies ?? 1
		if ( !Number.isInteger( copies ) || copies < 1 )
			throw new Error( `Invalid copies value: ${String( options.copies )}. Use a positive integer.` )

		let printer: string | undefined
		if ( options.printer !== undefined ) {

			const trimmed = options.printer.trim()
			if ( !trimmed || trimmed.startsWith( '-' ) )
				throw new Error( `Invalid printer name: ${options.printer}` )
			printer = trimmed

		}

		const args: string[] = []

		if ( printer ) args.push( '-d', printer )
		if ( copies !== 1 ) args.push( '-n', String( copies ) )
		if ( options.landscape ) args.push( '-o', 'landscape' )
		if ( options.duplex ) args.push( '-o', 'sides=two-sided-long-edge' )
		args.push( resolved )

		const result = await run( 'lp', args )
		assertOk( result, `Could not submit ${resolved} to the printer.` )

		const output = result.stdout.trim()
		const match  = output.match( /request id is\s+(\S+)/ )

		return {
			file      : resolved,
			printer   : printer ?? null,
			copies,
			landscape : Boolean( options.landscape ),
			duplex    : Boolean( options.duplex ),
			job       : match?.[1] ?? null,
			output,
		}

	}

	/**
	 * Cancels a print job or all queued jobs.
	 *
	 * @param   {string}                [target] - Job ID or "all".
	 * @returns {Promise<CancelResult>}          Cancel result.
	 */
	async cancel( target?: string ): Promise<CancelResult> {

		const value = target?.trim()
		if ( !value ) throw new Error( 'Please specify a job ID or "all".' )

		if ( value.toLowerCase() === 'all' ) {

			const result = await run( 'cancel', [ '-a' ] )
			assertOk( result, 'Could not cancel all print jobs.' )
			return {
				target    : 'all',
				cancelled : true,
			}

		}

		if ( value.startsWith( '-' ) )
			throw new Error( `Invalid job ID: ${value}` )

		const result = await run( 'cancel', [ value ] )
		assertOk( result, `Could not cancel print job ${value}.` )

		return {
			target    : value,
			cancelled : true,
		}

	}

}
