import { runAppleScript } from '@umac-js/utils'

import { Color }    from './color'
import { DarkMode } from './dark'

export class Appearance {

	darkmode = new DarkMode()
	color = new Color()

	async reloadFinder() {

		await runAppleScript( 'tell application "Finder" to quit' )
		return await runAppleScript( 'tell application "Finder" to activate' )

	}

}
