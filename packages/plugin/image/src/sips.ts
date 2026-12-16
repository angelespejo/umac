import { run } from '@umac-js/utils'

/**
 * Runs `sips` and throws a readable error when it fails.
 *
 * @param   {string[]}        args - `sips` arguments.
 * @returns {Promise<string>}      Standard output.
 */
export const runSips = async ( args: string[] ): Promise<string> => {

	const result = await run( 'sips', args )

	if ( result.failed ) {

		const detail = ( result.stderr || result.stdout ).trim()
		throw new Error( detail || `sips failed (exit ${result.code})` )

	}

	return result.stdout

}

/**
 * Reads image dimensions with `sips`.
 *
 * @param   {string}                                     path - Image path.
 * @returns {Promise<{ width: number; height: number }>}      Dimensions in pixels.
 */
export const getSipsDimensions = async (
	path: string,
): Promise<{
	width  : number
	height : number
}> => {

	const stdout = await runSips( [
		'-g',
		'pixelWidth',
		'-g',
		'pixelHeight',
		path,
	] )
	const width  = Number( stdout.match( /pixelWidth:\s*(\d+)/ )?.[1] )
	const height = Number( stdout.match( /pixelHeight:\s*(\d+)/ )?.[1] )

	if ( !Number.isFinite( width ) || !Number.isFinite( height ) )
		throw new Error( `Could not determine image dimensions: ${path}` )

	return {
		width,
		height,
	}

}
