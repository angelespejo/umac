import {
	existsFile,
	getBaseName,
	isAbsolutePath,
	promptSelect,
	readFile,
	run,
	runInteractive,
} from '@umac-js/utils'
import { env } from 'node:process'

export class Terminal {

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
