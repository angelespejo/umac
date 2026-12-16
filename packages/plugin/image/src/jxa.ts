import {
	existsFile,
	run,
	validateHomeDir,
} from '@umac-js/utils'

const OSA_MAX_BUFFER = 1000 * 1000 * 100

/**
 * Extracts the readable message from an `osascript` error.
 *
 * `osascript` prefixes JXA errors with the script name, `execution error` and
 * the error type, and appends the numeric error code in parentheses.
 *
 * @param   {string} stderr - Raw `stderr` from `osascript`.
 * @returns {string}        - Clean error message.
 */
export const parseJxaError = ( stderr: string ): string => {

	const trimmed = stderr.trim()
	const match   = trimmed.match( /execution error:\s*(?:Error:\s*)+([\s\S]*?)(?:\s+\(-?\d+\))?$/ )

	return match?.[1]?.trim() || trimmed

}

/**
 * Runs a JXA script with `osascript`, passing arguments after `--`.
 *
 * The script must print a JSON value to be parsed as the result.
 *
 * @template              T
 * @param    {string}     script - JXA source code.
 * @param    {string[]}   [args] - Arguments available in the script `run(argv)` function.
 * @returns  {Promise<T>}        Parsed script output.
 */
export const runJxa = async <T>(
	script: string,
	args: string[] = [],
): Promise<T> => {

	const result = await run( 'osascript', [
		'-l',
		'JavaScript',
		'-e',
		script,
		'--',
		...args,
	], { maxBuffer: OSA_MAX_BUFFER } )

	if ( result.failed ) {

		const message = parseJxaError( result.stderr )
		throw new Error( message || `osascript failed (exit ${result.code})` )

	}

	const stdout = result.stdout.trim()

	if ( !stdout ) return undefined as T

	try {

		return JSON.parse( stdout ) as T

	}
	catch {

		return stdout as unknown as T

	}

}

/**
 * Returns the installed macOS product version (e.g. `15.4`).
 *
 * @returns {Promise<string>} Version string.
 */
export const getMacOSVersion = async (): Promise<string> => {

	const result = await run( 'sw_vers', [ '-productVersion' ] )

	if ( result.failed )
		throw new Error( result.stderr.trim() || `sw_vers failed (exit ${result.code})` )

	const version = result.stdout.trim()
	const major   = Number.parseInt( version.split( '.' )[0] || '', 10 )

	if ( Number.isNaN( major ) )
		throw new Error( `Could not determine the macOS version from "${version}"` )

	return version

}

/**
 * Returns the major version number of a macOS version string.
 *
 * @param   {string} version - macOS version string.
 * @returns {number}         Major version.
 */
export const getMajorVersion = ( version: string ): number =>
	Number.parseInt( version.split( '.' )[0] || '0', 10 )

/**
 * Ensures the current macOS version is at least `minMajor`.
 *
 * @param   {string}          feature  - Feature name used in error messages.
 * @param   {number}          minMajor - Minimum required major macOS version.
 * @returns {Promise<string>}          Current macOS version.
 */
export const ensureMacOSVersion = async (
	feature: string,
	minMajor: number,
): Promise<string> => {

	const version = await getMacOSVersion()

	if ( getMajorVersion( version ) < minMajor )
		throw new Error( `${feature} requires macOS ${minMajor} or later (detected macOS ${version}).` )

	return version

}

/**
 * Resolves an input path and ensures it exists as a file.
 *
 * @param   {string}          input - Input image path.
 * @returns {Promise<string>}       Resolved absolute path.
 */
export const resolveImageInput = async ( input: string ): Promise<string> => {

	const inputPath = validateHomeDir( input )

	if ( !( await existsFile( inputPath ) ) )
		throw new Error( `Input image does not exist or is not a file: ${input}` )

	return inputPath

}
