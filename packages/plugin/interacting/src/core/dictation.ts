import {
	run,
	runAppleScript,
} from '@umac-js/utils'

export class Dictation {

	async status(): Promise<{
		enabled    : boolean
		autoEnable : boolean | null
		assistant  : boolean | null
	}> {

		const readBool = async ( domain: string, key: string ): Promise<boolean | null> => {

			const result = await run( 'defaults', [
				'read',
				domain,
				key,
			] )
			if ( result.failed ) return null
			const value = result.stdout.trim().toLowerCase()
			return value === '1' || value === 'true' || value === 'yes'

		}

		return {
			enabled    : ( await readBool( 'com.apple.assistant.support', 'Dictation Enabled' ) ) ?? false,
			autoEnable : await readBool( 'com.apple.HIToolbox', 'AppleDictationAutoEnable' ),
			assistant  : await readBool( 'com.apple.assistant.support', 'Assistant Enabled' ),
		}

	}

	async setEnabled( enabled: boolean ): Promise<{
		enabled : boolean
	}> {

		const result = await run( 'defaults', [
			'write',
			'com.apple.assistant.support',
			'Dictation Enabled',
			'-bool',
			enabled ? 'true' : 'false',
		] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not update dictation preference.' )
		return { enabled }

	}

	async start(): Promise<{
		triggered : boolean
	}> {

		// Default macOS dictation shortcut is double-tap Fn/Globe (key code 63).
		await runAppleScript( `tell application "System Events"
	key code 63
	delay 0.15
	key code 63
end tell` )
		return { triggered: true }

	}

	async stop(): Promise<{
		triggered : boolean
	}> {

		await runAppleScript( `tell application "System Events"
	key code 53
end tell` )
		return { triggered: true }

	}

}
