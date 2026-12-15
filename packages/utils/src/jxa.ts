import process from 'node:process'

import { run } from './exec'

const OSA_MAX_BUFFER = 1000 * 1000 * 100

const executeInOsa = async <T>( code: string, args: unknown[] = [] ): Promise<T> => {

	const result = await run( 'osascript', [ '-l', 'JavaScript' ], {
		input     : code,
		maxBuffer : OSA_MAX_BUFFER,
		env       : {
			...process.env,
			OSA_ARGS : JSON.stringify( args ),
		},
	} )

	if ( result.failed )
		throw new Error( result.stderr.trim() || `osascript failed (exit ${result.code})` )

	if ( result.stderr ) console.error( result.stderr )

	const stdout = result.stdout.toString()

	if ( !stdout ) return undefined as T

	try {

		const parsed = JSON.parse( stdout.trim() )
		if ( parsed && typeof parsed === 'object' && 'result' in parsed )
			return parsed.result as T
		return parsed as T

	}
	catch {

		return stdout.trim() as unknown as T

	}

}

/**
 * Runs raw JXA code with `osascript`, returning the value produced by the script.
 *
 * @param   {string}           jxaCode - JXA source code.
 * @returns {Promise<unknown>}         - Script output.
 */
export const runJXACode = ( jxaCode: string ): Promise<unknown> => executeInOsa( jxaCode )

/**
 * Runs a JXA function in `osascript` and serializes the arguments.
 *
 * The function is converted with `toString()`, so it must be self-contained
 * (no references to variables outside its own scope).
 *
 * @param   {(...args: any[]) => unknown} jxaCodeFunction - JXA function to execute.
 * @param   {...any[]}                    args            - Arguments passed to the function.
 * @returns {Promise<T>}                                  Script result.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export const runJXA = <T>(
	jxaCodeFunction: ( ...args: any[] ) => unknown,
	...args: any[]
): Promise<T> => {

	const code = `
ObjC.import('stdlib');
var args = JSON.parse($.getenv('OSA_ARGS'));
var fn   = (${jxaCodeFunction.toString()});
var out  = fn.apply(null, args);
JSON.stringify({ result: out });
`

	return executeInOsa<T>( code, args )

}
/* eslint-enable @typescript-eslint/no-explicit-any */
