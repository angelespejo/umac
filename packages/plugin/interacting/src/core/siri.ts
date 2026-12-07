
import {
	escapeAppleScript,
	run,
	runAppleScript,
} from '@umac-js/utils'

export class Siri {

	/**
	 * Open Siri app.
	 */
	async open() {

		const result = await run( 'open', [ '/System/Applications/Siri.app' ] )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `open failed (exit ${result.code})` )

	}

	/**
	 * Speak the given text through Siri.
	 *
	 * @param {string} text - Text to speak.
	 * @experimental
	 */
	async speakText( text: string ) {

		const script = `
			tell application "System Events"
				keystroke "${escapeAppleScript( text )}"
				key code 36
			end tell
		`

		await runAppleScript( script )

	}

}
