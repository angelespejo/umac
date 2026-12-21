import {
	mkdtemp, readFile, rm, writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import {
	extname,
	join,
} from 'node:path'
import process from 'node:process'

export const readStdin = async (): Promise<Buffer> => {

	if ( process.stdin.isTTY )
		throw new Error( 'No input on stdin. Pipe data or pass a file path instead of "-".' )

	const chunks: Buffer[] = []

	for await ( const chunk of process.stdin )
		chunks.push( typeof chunk === 'string' ? Buffer.from( chunk ) : chunk )

	return Buffer.concat( chunks )

}

export const readStdinText = async (): Promise<string> => ( await readStdin() ).toString( 'utf8' )

export type ResolvedInput = {
	path      : string
	temporary : boolean
	cleanup   : () => Promise<void>
}

/**
 * Resolves a CLI input path. `-` reads stdin into a temporary file so native
 * tools that require a path can consume piped data.
 *
 * @param   {string}                 input        - Input path or `-`.
 * @param   {object}                 options      - Optional extension and temp name.
 * @param                            options.ext
 * @param                            options.name
 * @returns {Promise<ResolvedInput>}              Resolved path and cleanup helper.
 */
export const resolveInput = async (
	input: string,
	options: {
		ext?  : string
		name? : string
	} = {},
): Promise<ResolvedInput> => {

	if ( input !== '-' ) return {
		path      : input,
		temporary : false,
		cleanup   : async () => {},
	}

	const buffer = await readStdin()
	const dir    = await mkdtemp( join( tmpdir(), 'umac-' ) )
	const ext    = options.ext ? ( options.ext.startsWith( '.' ) ? options.ext : `.${options.ext}` ) : ''
	const file   = join( dir, `${options.name ?? 'input'}${ext}` )

	await writeFile( file, buffer )

	return {
		path      : file,
		temporary : true,
		cleanup   : async () => {

			await rm( dir, {
				recursive : true,
				force     : true,
			} )

		},
	}

}

/**
 * Runs a callback with a resolved input path and cleans up temporary files.
 *
 * @param   {string}     input        - Input path or `-`.
 * @param   {object}     options      - Extension metadata.
 * @param                options.ext
 * @param                options.name
 * @param   {Function}   fn           - Callback receiving the path.
 * @returns {Promise<T>}              Callback result.
 */
export const withInput = async <T>(
	input: string,
	options: {
		ext?  : string
		name? : string
	},
	fn: ( path: string ) => Promise<T>,
): Promise<T> => {

	const resolved = await resolveInput( input, options )
	try {

		return await fn( resolved.path )

	}
	finally {

		await resolved.cleanup()

	}

}

/**
 * Writes output either to stdout (`-` or undefined when stdout requested) or
 * to a file.
 *
 * @param   {string | undefined}        output - Output path; `-` means stdout.
 * @param   {string | Buffer | unknown} data   - Data to write.
 * @returns {Promise<void>}
 */
export const writeOutput = async (
	output: string | undefined,
	data: string | Buffer | unknown,
): Promise<void> => {

	const content = Buffer.isBuffer( data )
		? data
		: typeof data === 'string'
			? data
			: JSON.stringify( data )

	if ( output === '-' ) {

		process.stdout.write( content )
		if ( typeof content === 'string' && !content.endsWith( '\n' ) && data !== undefined && typeof data !== 'string' )
			process.stdout.write( '\n' )
		return

	}

	if ( output === undefined ) {

		process.stdout.write( content )
		return

	}

	await writeFile( output, content )

}

/**
 * Writes a single NDJSON record to stdout.
 *
 * @param value
 */
export const writeNdjson = ( value: unknown ): void => {

	process.stdout.write( `${JSON.stringify( value )}\n` )

}

/**
 * Reads a text file or stdin when the path is `-`.
 *
 * @param input
 */
export const readTextInput = async ( input: string ): Promise<string> => {

	if ( input === '-' ) return await readStdinText()
	return await readFile( input, 'utf8' )

}

/**
 * Returns the extension of an input path without leading dot.
 *
 * @param input
 */
export const getInputExtension = ( input: string ): string => extname( input ).replace( /^\./, '' )

/**
 * Sleep helper shared by streaming commands.
 *
 * @param ms
 */
export const sleepMs = ( ms: number ) => new Promise( resolve => setTimeout( resolve, ms ) )
