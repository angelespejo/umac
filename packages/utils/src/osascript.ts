import { run } from './exec'

/**
 * Escapes a value so it can be embedded inside an AppleScript string literal
 * (`"..."`).
 *
 * AppleScript interprets `\"`, `\\`, `\n` and `\t`, so all of them are escaped
 * together with carriage returns.
 *
 * @param value
 * @example
 * `tell application "Notes" to make new note with properties {name:"${escapeAppleScript( title )}"}`
 */
export const escapeAppleScript = ( value: string ): string => {

	return value
		.replace( /\\/g, '\\\\' )
		.replace( /"/g, '\\"' )
		.replace( /\r\n?/g, '\\n' )
		.replace( /\n/g, '\\n' )
		.replace( /\t/g, '\\t' )

}

/**
 * Runs an AppleScript passed through **stdin** (`osascript -`).
 *
 * Avoids the quoting hell of `osascript -e '<script>'`: single quotes,
 * newlines and `$` inside the script are no longer a problem.
 *
 * @param script - AppleScript source.
 * @param args   - Optional arguments passed to the script `on run argv` handler.
 * @returns      Trimmed stdout.
 */
export const runAppleScript = async ( script: string, args: string[] = [] ): Promise<string> => {

	const result = await run( 'osascript', [ '-', ...args ], { input: script } )

	if ( result.failed )
		throw new Error( `AppleScript failed (exit ${result.code}):\n${( result.stderr || result.stdout ).trim()}` )

	return result.stdout.trim()

}
