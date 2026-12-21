import { runAppleScript } from '@umac-js/utils'

import { Color }    from './color'
import { DarkMode } from './dark'
import {
	DarkModeSchedule,
	Wallpaper,
} from './schedule'

export class Appearance {

	darkmode = new DarkMode()
	color = new Color()
	schedule = new DarkModeSchedule()
	wallpaper = new Wallpaper()

	async reloadFinder() {

		await runAppleScript( 'tell application "Finder" to quit' )
		return await runAppleScript( 'tell application "Finder" to activate' )

	}

}
