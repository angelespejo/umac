import {
	process,
	existsPath,
	getStringType,
	run,
	sh,
} from '@umac-js/utils'

export const APP_PATH = {
	CHROME    : '/Applications/Google Chrome.app',
	FIREFOX   : '/Applications/Firefox.app',
	SAFARI    : '/Applications/Safari.app',
	OPERA     : '/Applications/Opera.app',
	TOR       : '/Applications/Tor Browser.app',
	EDGE      : '/Applications/Microsoft Edge.app',
	BRAVE     : '/Applications/Brave Browser.app',
	VIVALVI   : '/Applications/Vivaldi.app',
	VSCODE    : '/Applications/Visual Studio Code.app',
	TEXT_EDIT : '/System/Applications/TextEdit.app',
	PREVIEW   : '/System/Applications/Preview.app',
} as const

export type OpenAppOption = string | {
	value : string
	type  : 'app' | 'bundle'
} | {
	type : 'browser-default'
}
export class Open {

	/**
	 * Retrieves the Bundle Identifier of the default web browser configured in macOS
	 * by querying LaunchServices defaults.
	 *
	 * @returns {Promise<string>} A promise that resolves to the command execution result containing the Bundle ID (e.g., "com.brave.browser").
	 */
	async #fetchDefaultBrowserBundleId(): Promise<string> {

		const result = await sh(
			`defaults read com.apple.LaunchServices/com.apple.launchservices.secure LSHandlers 2>/dev/null | awk -v RS="}" '/LSHandlerURLScheme = http/ {print $0}' | grep "LSHandlerRoleAll =" | head -n1 | cut -d '"' -f 2`,
		)

		if ( result.failed )
			throw new Error( result.stderr.trim() || 'Could not get the default browser bundle identifier' )

		const id = result.stdout.trim()
		if ( !id ) throw new Error( 'Could not detect the default browser. Use --safari, --chrome or another app flag.' )
		return id

	}

	/**
	 * Opens a file or URL with the specified application or default macOS handler.
	 *
	 * @param   {string}        filePath - The target file path or URL to open.
	 * @param   {OpenAppOption} [app]    - Target application name/path, Bundle ID object `{ value, type }`, or string.
	 * @returns {Promise<void>}
	 */
	async run( filePath = process.cwd(), app?: OpenAppOption ): Promise<void> {

		const type = getStringType( filePath )

		if ( type !== 'url' && !( await existsPath( filePath ) ) )
			throw new Error( `The provided path does not exist: ${filePath}` )

		let args: string[]

		if ( app ) {

			if ( typeof app === 'object' ) {

				if ( app.type === 'browser-default' ) {

					const id = await this.#fetchDefaultBrowserBundleId()
					args     = [
						'-b',
						id,
						filePath,
					]

				}
				else
					args = [
						app.type === 'bundle' ? '-b' : '-a',
						app.value,
						filePath,
					]

			}
			else {

				const appPath = app in APP_PATH ? APP_PATH[app as keyof typeof APP_PATH] : app || undefined
				args          = appPath
					? [
						'-a',
						appPath,
						filePath,
					]
					: [ filePath ]

			}

		}
		else {

			args = [ filePath ]

		}

		try {

			const result = await run( 'open', args )

			if ( result.failed )
				throw new Error( result.stderr.trim() || `open failed (exit ${result.code})` )

		}
		catch ( error ) {

			throw new Error(
				`Failed to open file:\n\n${error instanceof Error ? error.message : String( error )}`,
				{ cause: error },
			)

		}

	}

}
