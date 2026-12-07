import {
	commandExists,
	getBaseName,
	getHomeDir,
	getMatch,
	joinPath,
	PATH,
	promptMultipleSelect,
	readDir,
	run,
	runInteractive,
	sh,
} from '@umac-js/utils'

const runChecked = async ( bin: string, args: string[] ) => {

	const result = await run( bin, args )
	if ( result.failed ) throw new Error( result.stderr.trim() || `${bin} ${args.join( ' ' )} failed (exit ${result.code})` )
	return result.stdout

}

export class Brew {

	async exists(): Promise<boolean> {

		return await commandExists( 'brew' )

	}

	async install() {

		// The official installer is a shell pipeline: the shell is required here.
		const result = await sh( 'NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"' )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Homebrew installation failed' )
		return result.stdout

	}

	async execCmd( args: string[] ) {

		if ( !( await this.exists() ) ) await this.install()
		return await runChecked( 'brew', args )

	}

}

export class Apps {

	#brew = new Brew()

	async #osascript( script: string ) {

		return ( await runChecked( 'osascript', [ '-e', script ] ) ).trim()

	}

	async getOpenApps() {

		const backgroundApps = ( await this.#osascript( 'tell application "System Events" to get name of (processes where background only is true)' ) )
			.split( ', ' )
			.map( app => app.trim() )

		const foregroundApps = ( await this.#osascript( 'tell application "System Events" to get name of (processes where background only is false)' ) )
			.split( ', ' )
			.map( app => app.trim() )

		const all      = await this.getAll()
		const included = all.filter( d => [ ...backgroundApps, ...foregroundApps ].includes( d.name ) )

		return included.map( app => ( {
			value      : app.name,
			path       : app.path,
			background : backgroundApps.includes( app.name ),
		} ) )

	}

	async askClose( onClose?: ( app: string ) => Promise<unknown> ) {

		const openApps  = await this.getOpenApps()
		const closeApps = await promptMultipleSelect( 'Select app to be closed', openApps.map( d => d.value ) )

		if ( !closeApps.length ) return false

		for ( const app of closeApps ) {

			await run( 'killall', [ app ] )
			onClose?.( app )

		}

		return true

	}

	async close( pattern: string[], onClose?: ( app: string ) => Promise<unknown> ) {

		const openApps  = await this.getOpenApps()
		const closeApps = getMatch( openApps.map( d => d.value ), pattern )

		if ( !closeApps.length ) return false

		for ( const app of closeApps ) {

			await run( 'killall', [ app ] )
			onClose?.( app )

		}

		return true

	}

	async getAll( filter?: string[] ) {

		const dirs = [
			PATH.APPLICATIONS_DIR,
			PATH.SYS_APPLICATIONS_DIR,
			joinPath( getHomeDir(), 'Applications' ),
		]

		const paths: string[] = []

		for ( const dir of dirs ) {

			try {

				const files = await readDir( dir )
				for ( const file of files ) {

					if ( file.name.endsWith( '.app' ) ) paths.push( joinPath( dir, file.name ) )

				}

			}
			catch {

				// Directory does not exist (e.g. no ~/Applications): ignore.
				continue

			}

		}

		const getName = ( v: string ) => getBaseName( v ).replaceAll( '.app', '' )
		const apps    = paths.map( path => ( {
			name : getName( path ),
			path,
		} ) )

		if ( !filter ) return apps

		const matched = getMatch( apps.map( d => d.name ), filter )
		return apps.filter( d => matched.includes( d.name ) )

	}

	async install( apps: string[] ) {

		return await this.#brew.execCmd( [
			'install',
			'--cask',
			...apps,
		] )

	}

	async uninstall( apps: string[] ) {

		return await this.#brew.execCmd( [
			'uninstall',
			'--cask',
			...apps,
		] )

	}

	async search( query: string ) {

		return await this.#brew.execCmd( [
			'search',
			'--cask',
			'--desc',
			query,
		] )

	}

	async getUndevPermissions( ) {

		const result = await run( 'spctl', [ '--status' ] )
		if ( result.failed ) return true // Error means Gatekeeper is enabled
		return ( result.stdout + result.stderr ).includes( 'assessments disabled' )

	}

	async settUndevPermissions( action: boolean | 'toggle' ) {

		if ( action === 'toggle' ) action = !( await this.getUndevPermissions() )

		const code = await runInteractive( 'sudo', [ 'spctl', action ? '--master-disable' : '--master-enable' ] )
		if ( code !== 0 ) throw new Error( 'Could not change the Gatekeeper status.' )

		await run( 'killall', [ 'Finder' ] )
		return true

	}

}
