import {
	escapeAppleScript,
	existsFile,
	getBaseName,
	isAbsolutePath,
	joinPath,
	promptSelect,
	readFile,
	run,
	runAppleScript,
	runInteractive,
} from '@umac-js/utils'
import {
	mkdtemp,
	rm,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { env }    from 'node:process'

export class Terminal {

	async getProfiles(): Promise<string[]> {

		const dir  = await mkdtemp( joinPath( tmpdir(), 'umac-terminal-' ) )
		const file = joinPath( dir, 'terminal.plist' )

		try {

			const exp = await run( 'defaults', [
				'export',
				'com.apple.Terminal',
				file,
			] )
			if ( exp.failed ) return []
			const xml = await run( 'plutil', [
				'-convert',
				'xml1',
				'-o',
				'-',
				file,
			], { maxBuffer: 20 * 1024 * 1024 } )
			if ( xml.failed ) return []
			const lines              = xml.stdout.split( '\n' )
			const settings: string[] = []
			let inSettings           = false,
				depth                = 0,
				defaultProfile       = ''
			for ( let i = 0; i < lines.length; i++ ) {

				const line = lines[i].trim()
				if ( line === '<key>Default Window Settings</key>' && lines[i + 1] ) {

					const match = lines[i + 1].match( /<string>(.*?)<\/string>/ )
					if ( match ) defaultProfile = match[1]

				}
				if ( line === '<key>Window Settings</key>' ) {

					inSettings = true
					depth      = 0
					continue

				}
				if ( inSettings ) {

					if ( line === '<dict>' ) depth++
					else if ( line === '</dict>' ) {

						depth--
						if ( depth <= 0 ) inSettings = false

					}
					else if ( depth === 1 ) {

						const match = line.match( /^<key>(.*?)<\/key>$/ )
						if ( match && ![ 'CommandString', 'RunCommandAsShell' ]?.includes( match[1] ) ) settings.push( match[1].replace( /&amp;/g, '&' ).replace( /&lt;/g, '<' ).replace( /&gt;/g, '>' ) )

					}

				}

			}
			const keys = [ ...new Set( settings ) ]
			return defaultProfile && keys.includes( defaultProfile )
				? [ defaultProfile, ...keys.filter( key => key !== defaultProfile ) ]
				: keys

		}
		catch {

			return []

		}
		finally {

			await rm( dir, {
				recursive : true,
				force     : true,
			} )

		}

	}

	async defaultProfile(): Promise<string | null> {

		const profiles = await this.getProfiles()
		return profiles[0] ?? null

	}

	async runCommand(
		command: string,
		options: {
			mode?    : 'window' | 'tab'
			profile? : string
		} = {},
	) {

		if ( !command.trim() ) throw new Error( 'Please specify a command to run.' )
		const mode            = options.mode ?? 'window'
		const escaped         = escapeAppleScript( command )
		const profile         = options.profile ? escapeAppleScript( options.profile ) : undefined
		const lines: string[] = [ 'tell application "Terminal"', '\tactivate' ]
		if ( profile ) lines.push( `\tif (count of (every settings set whose name is "${profile}")) = 0 then error "Terminal profile not found: ${profile}"` )

		if ( mode === 'tab' ) {

			lines.push( '\tif (count of windows) = 0 then' )
			lines.push( `\t\tdo script "${escaped}"` )
			lines.push( '\telse' )
			if ( profile ) lines.push( `\t\tset current settings of selected tab of front window to settings set "${profile}"` )
			lines.push( `\t\tdo script "${escaped}" in (make new tab at end of tabs of front window)` )
			lines.push( '\tend if' )

		}
		else {

			if ( profile ) {

				lines.push( `\tset targetWindow to (make new window with properties {profile:"${profile}"})` )
				lines.push( `\tdo script "${escaped}" in targetWindow` )

			}
			else lines.push( `\tdo script "${escaped}"` )

		}
		lines.push( 'end tell' )

		return await runAppleScript( lines.join( '\n' ) )

	}

	async splitPane( options: { command?: string } = {} ) {

		const command = options.command
		const script  = command
			? `tell application "Terminal"
	activate
	if (count of windows) = 0 then
		do script "${escapeAppleScript( command )}"
	else
		tell application "System Events" to keystroke "d" using command down
		delay 0.3
		do script "${escapeAppleScript( command )}" in selected tab of front window
	end if
end tell`
			: `tell application "Terminal"
	activate
	if (count of windows) > 0 then
		tell application "System Events" to keystroke "d" using command down
	else
		do script ""
		delay 0.2
		tell application "System Events" to keystroke "d" using command down
	end if
end tell`

		return await runAppleScript( script )

	}

	async getShellList() {

		const content = await readFile( '/etc/shells', 'utf-8' )
		return content
			.split( '\n' )
			.map( line => line.trim() )
			.filter( line => line !== '' && !line.startsWith( '#' ) )

	}

	getCurrentShell(): string {

		return env.SHELL ? getBaseName( env.SHELL ) : 'unknown'

	}

	async #resolveShell( name: string ): Promise<string> {

		if ( isAbsolutePath( name ) ) return name

		const shells = await this.getShellList()
		const match  = shells.find( shell => shell === name || getBaseName( shell ) === name )
		if ( match ) return match

		const candidates = [ `/bin/${name}`, `/opt/homebrew/bin/${name}` ]

		for ( const candidate of candidates ) {

			if ( await existsFile( candidate ) ) return candidate

		}

		throw new Error( `Shell not found: ${name}` )

	}

	async changeShell( shellName?: string ) {

		if ( !shellName ) {

			const shells = await this.getShellList()
			const curr   = this.getCurrentShell()

			if ( shells.length === 0 ) return

			const selected = await promptSelect( 'Select a shell to change:', shells.filter( d => getBaseName( d ) !== curr ) )

			shellName = selected

		}

		const shellPath = await this.#resolveShell( shellName )

		const code = await runInteractive( 'chsh', [ '-s', shellPath ] )
		if ( code !== 0 ) throw new Error( `Could not change the shell to ${shellPath}` )

		return shellPath

	}

	async open() {

		const result = await run( 'open', [ '-a', 'Terminal' ] )
		return result.stdout

	}

}
