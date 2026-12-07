import { run } from '@umac-js/utils'

import { execute } from './_shared'

export class Clipboard {

	/**
	 * Reads the current clipboard content.
	 *
	 * @returns {Promise<string>} - The clipboard content.
	 * @example
	 * const content = await clipboard.read()
	 * console.log( content )
	 */
	async read(): Promise<string> {

		return ( await execute( 'pbpaste' ) ).trim()

	}

	/**
	 * Writes text to the clipboard.
	 *
	 * @param {string} text - The text to copy.
	 * @example
	 * await clipboard.write( 'Hello world!' )
	 */
	async write( text: string ): Promise<void> {

		const result = await run( 'pbcopy', [], { input: text } )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `pbcopy failed (exit ${result.code})` )

	}

}
