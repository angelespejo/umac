import { run } from '@umac-js/utils'

const OSA_MAX_BUFFER = 1000 * 1000 * 10

/**
 * Extracts the readable message from an `osascript` error.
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
 * Runs the JXA display script with arguments.
 *
 * @template              T
 * @param    {string}     script - JXA source code.
 * @param    {string[]}   args   - Script arguments.
 * @returns  {Promise<T>}        Parsed JSON result.
 */
export const runDisplayJxa = async <T>(
	script: string,
	args: string[],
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
