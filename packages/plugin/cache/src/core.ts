import {
	existsPath,
	formatBytes,
	getBaseName,
	getPathsData,
	joinPath,
	PATH,
	promptSelect,
	readDir,
	removePathIfExist,
	run,
	runInteractive,
	type CliIO,
} from '@umac-js/utils'

export class Cache {

	/**
	 * Opens the cache directory in the default file manager application.
	 * The cache directory is located at `~/Library/Caches`.
	 *
	 * @returns {Promise<string>} - A promise that resolves to the stdout of the executed command.
	 */
	async openDir() {

		const result = await run( 'open', [ PATH.CACHE_DIR ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || `Could not open ${PATH.CACHE_DIR}` )
		return result.stdout

	}

	/**
	 * Lists the cache entries sorted by size (largest first).
	 */
	async list() {

		const pathsData = await getPathsData( PATH.CACHE_DIR )

		return pathsData
			.sort( ( a, b ) => b.size - a.size )
			.map( item => ( {
				name      : item.name,
				size      : item.size,
				sizeLabel : formatBytes( item.size ),
			} ) )

	}

	/**
	 * Removes the given cache entries (by name) from `~/Library/Caches`.
	 *
	 * @param   {string[]}          names - Entry names to remove.
	 * @returns {Promise<string[]>}       Names that were removed.
	 */
	async remove( names: string[] ): Promise<string[]> {

		const removed: string[] = []

		for ( const name of names ) {

			const safeName = getBaseName( name )
			if ( !safeName || safeName === '.' || safeName === '..' ) continue

			const path = joinPath( PATH.CACHE_DIR, safeName )
			if ( !( await existsPath( path ) ) ) continue

			await removePathIfExist( path )
			removed.push( safeName )

		}

		return removed

	}

	/**
	 * Removes every entry inside `~/Library/Caches`, keeping the directory itself.
	 * Entries that cannot be removed (permissions) are skipped.
	 *
	 * @returns {Promise<string[]>} Names of the removed entries.
	 */
	async removeAll(): Promise<string[]> {

		let entries: Awaited<ReturnType<typeof readDir>>

		try {

			entries = await readDir( PATH.CACHE_DIR )

		}
		catch {

			return []

		}

		const removed: string[] = []

		for ( const entry of entries ) {

			try {

				await removePathIfExist( joinPath( PATH.CACHE_DIR, entry.name ) )
				removed.push( entry.name )

			}
			catch {

				// Entry in use or protected: skip it instead of failing everything.
				continue

			}

		}

		return removed

	}

	/**
	 * Ask the user to select a cache type to remove from the cache directory.
	 * If the user selects 'All', the cache directory will be removed after
	 * confirming the action.
	 * If the user selects a specific cache type, that cache type will be removed.
	 *
	 * @param   {CliIO}                       io - IO helpers, used to confirm the removal of all cache.
	 * @returns {Promise<string | undefined>}    The path of the cache type that was removed, or `undefined` if cancelled.
	 */
	async askForRemove( io: CliIO ): Promise<string | undefined> {

		const dir       = PATH.CACHE_DIR
		const pathsData = await getPathsData( dir )

		// Calculate total size for 'All'
		const totalSize = pathsData.reduce( ( acc, item ) => acc + item.size, 0 )

		// Sort paths by size in descending order (largest first)
		const sortedPaths = pathsData.sort( ( a, b ) => b.size - a.size )

		const paths = sortedPaths.map( v => ( {
			value : v.name,
			desc  : `(${formatBytes( v.size )})`,
		} ) )

		const allOption = {
			value : 'All',
			desc  : `(${formatBytes( totalSize )})`,
		}

		const select = await promptSelect( 'Select a cache type to remove:', [ allOption, ...paths ] )
		const path   = select === 'All' ? dir : joinPath( dir, select )

		if ( select === 'All' ) {

			const confirmed = await io.confirm( `Remove all cache from ${dir}?` )
			if ( !confirmed ) return undefined

		}

		await removePathIfExist( path )

		return path

	}

	/**
	 * Clears the system DNS cache on macOS.
	 *
	 * This method runs the following commands:
	 * - `sudo dscacheutil -flushcache`
	 * - `sudo killall -HUP mDNSResponder`
	 *
	 * Breakdown:
	 * - `dscacheutil -flushcache`: Flushes the directory service cache, including
	 * legacy DNS entries on older versions of macOS.
	 * - `sudo killall -HUP mDNSResponder`: Restarts the mDNSResponder daemon,
	 * which is responsible for DNS resolution on macOS, effectively clearing the DNS cache.
	 *
	 * Useful for resolving DNS-related issues, such as when a domain's IP has changed
	 * and the system is still using a cached version.
	 *
	 * @returns {Promise<void>} A promise that resolves when the DNS cache has been cleared.
	 */
	async removeSystemCache() {

		const flushed = await runInteractive( 'sudo', [ 'dscacheutil', '-flushcache' ] )
		if ( flushed !== 0 ) throw new Error( 'Could not flush the DNS cache.' )

		const restarted = await runInteractive( 'sudo', [
			'killall',
			'-HUP',
			'mDNSResponder',
		] )
		if ( restarted !== 0 ) throw new Error( 'Could not restart mDNSResponder.' )

	}

}
