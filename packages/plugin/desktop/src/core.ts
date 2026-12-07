import {
	copyFile,
	ensureDir,
	escapeAppleScript,
	existsDir,
	existsFile,
	existsPath,
	getBaseName,
	isPath,
	joinPath,
	PATH,
	promptSelect,
	readDir,
	removePathIfExist,
	resolvePath,
	runAppleScript,
	validateHomeDir,
} from '@umac-js/utils'

export class Desktop {

	#wallpapersDir = PATH.WALLPAPERS_DIR

	private deskPicksFolder( sys: boolean = false ): string {

		return sys
			? PATH.SYS_DESK_PICS_DIR
			: this.#wallpapersDir

	}

	private async deskPicsValidate( filePath: string ): Promise<boolean> {

		return await existsFile( filePath )

	}

	async deskPicsAdd( filePath: string, sys: boolean = false ): Promise<string> {

		const source = await this.#resolveDeskPic( filePath, this.deskPicksFolder( sys ) )

		if ( !source || !( await this.deskPicsValidate( source ) ) )
			throw new Error( `The provided file does not exist: ${filePath}` )

		const dest     = this.#wallpapersDir
		const destPath = joinPath( dest, getBaseName( source ) )

		await ensureDir( dest )

		if ( !( await existsFile( destPath ) ) )
			await copyFile( {
				input  : source,
				output : destPath,
			} )

		return destPath

	}

	async deskPicsAddDir( dirPath: string, sys: boolean = false ): Promise<string[]> {

		const target    = validateHomeDir( dirPath )
		const sourceDir = await existsDir( target )
			? resolvePath( target )
			: joinPath( this.deskPicksFolder( sys ), target )

		if ( !( await existsDir( sourceDir ) ) )
			throw new Error( `The provided directory does not exist: ${dirPath}` )

		const dest = this.#wallpapersDir

		await ensureDir( dest )

		const files           = await readDir( sourceDir )
		const added: string[] = []

		for ( const file of files ) {

			if ( !file.isFile() ) continue

			const destPath = joinPath( dest, file.name )

			if ( await existsFile( destPath ) ) continue

			await copyFile( {
				input  : joinPath( sourceDir, file.name ),
				output : destPath,
			} )
			added.push( destPath )

		}

		return added

	}

	async deskPicsChange( filePath: string, sys: boolean = false ): Promise<string> {

		const dest     = this.deskPicksFolder( sys )
		const resolved = await this.#resolveDeskPic( filePath, dest )

		if ( !resolved || !( await existsFile( resolved ) ) )
			throw new Error( `The provided picture does not exist: ${filePath}` )

		const script = `tell application "System Events" to set picture of every desktop to "${escapeAppleScript( resolved )}"`

		await runAppleScript( script )

		return resolved

	}

	async deskPicsRemove(): Promise<string> {

		const folder = this.#wallpapersDir
		let files: Awaited<ReturnType<typeof readDir>>

		try {

			files = await readDir( folder )

		}
		catch {

			files = []

		}

		const names = files
			.filter( file => file.isFile() && !file.name.startsWith( '.' ) )
			.map( file => file.name )

		if ( !names.length )
			throw new Error( `No desktop pictures found in: ${folder}` )

		const selected = await promptSelect( 'Select a picture to remove:', names )
		const filePath = joinPath( folder, selected )

		await removePathIfExist( filePath )

		return filePath

	}

	async deskPicsRemoveArgs( files: string[] ): Promise<string[]> {

		const folder            = this.#wallpapersDir
		const removed: string[] = []

		for ( const file of files ) {

			const name = getBaseName( file )

			if ( !name || name === '.' || name === '..' ) continue

			const filePath = joinPath( folder, name )

			if ( !( await existsPath( filePath ) ) ) continue

			await removePathIfExist( filePath )
			removed.push( filePath )

		}

		return removed

	}

	async deskPics( action: 'add' | 'change' | 'remove', value?: string, sys: boolean = false ) {

		if ( action === 'add' ) {

			if ( !value ) throw new Error( 'You need to provide a file path' )
			await this.deskPicsAdd( value, sys )

		}
		else if ( action === 'change' ) {

			if ( !value ) throw new Error( 'You need to provide a file path' )
			await this.deskPicsChange( value, sys )

		}
		else if ( action === 'remove' ) {

			if ( value ) await this.deskPicsRemoveArgs( value.split( ',' ).map( name => name.trim() ) )
			else await this.deskPicsRemove()

		}

	}

	async #resolveDeskPic( filePath: string, folder: string ): Promise<string | undefined> {

		const target = validateHomeDir( filePath )

		if ( await existsFile( target ) ) return resolvePath( target )

		if ( isPath( target ) ) return undefined

		return joinPath( folder, target )

	}

}
