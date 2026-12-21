import {
	run,
	runJXACode,
	validateHomeDir,
} from '@umac-js/utils'
import { createHash }       from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
	lstat,
	mkdir,
	readdir,
	rm,
	stat,
} from 'node:fs/promises'
import {
	basename,
	dirname,
	extname,
	join,
} from 'node:path'

export type FileType = 'file' | 'directory' | 'symlink' | 'other'

export type FileInfo = {
	path       : string
	name       : string
	type       : FileType
	size       : number
	createdAt  : string
	modifiedAt : string
	accessedAt : string
	extension  : string
	tags       : string[]
}

export type FileSizeResult = {
	path  : string
	type  : 'file' | 'directory'
	bytes : number
}

export type RevealResult = {
	path     : string
	revealed : true
}

export type TrashResult = {
	path    : string
	trashed : boolean
	error   : string | null
}

export type ChecksumResult = {
	path      : string
	algorithm : 'sha256'
	sha256    : string
}

export type CompressResult = {
	output  : string
	sources : string[]
	method  : 'ditto' | 'zip'
}

export type UncompressResult = {
	archive     : string
	destination : string
	method      : 'ditto' | 'tar'
}

export type DuplicateGroup = {
	size   : number
	sha256 : string
	files  : string[]
}

type CommandResult = {
	code   : number
	stdout : string
	stderr : string
	failed : boolean
}

const assertOk = ( result: CommandResult, fallback: string ): void => {

	if ( result.failed )
		throw new Error( result.stderr.trim() || result.stdout.trim() || fallback )

}

const runJxa = async <T>(
	fn : string,
	args: unknown[] = [],
): Promise<T> => {

	const code = [
		`var __args = ${JSON.stringify( args )};`,
		`var __out = (${fn}).apply( null, __args );`,
		'JSON.stringify( { result: __out } );',
	].join( '\n' )

	return await runJXACode( code ) as T

}

const TRASH_SCRIPT = `function( paths ) {
	ObjC.import( 'Foundation' );
	var fm = $.NSFileManager.defaultManager;
	var results = [];
	for ( var i = 0; i < paths.length; i++ ) {
		var path = paths[i];
		var url = $.NSURL.fileURLWithPath( path );
		var error = Ref();
		var ok = false;
		var message = null;
		try {
			ok = Boolean( fm.trashItemAtURLResultingItemURLError( url, null, error ) );
			if ( !ok && error[0] ) message = ObjC.unwrap( error[0].localizedDescription );
		} catch ( e ) {
			message = String( e );
		}
		results.push( { path: path, trashed: ok, error: message } );
	}
	return results;
}`

const SET_TAGS_SCRIPT = `function( path, tags ) {
	ObjC.import( 'Foundation' );
	var url = $.NSURL.fileURLWithPath( path );
	var ok = url.setResourceValueForKeyError( $( tags ), $.NSURLTagNamesKey, null );
	return Boolean( ok );
}`

const parseMdlStrings = ( output: string ): string[] => {

	const trimmed = output.trim()
	if ( !trimmed || /^\(?null\)?$/i.test( trimmed ) ) return []

	const body             = trimmed.startsWith( '(' ) && trimmed.endsWith( ')' )
		? trimmed.slice( 1, -1 )
		: trimmed
	const values: string[] = []
	let i                  = 0

	while ( i < body.length ) {

		while ( i < body.length && /[\s,]/.test( body[i] ) ) i++
		if ( i >= body.length ) break

		if ( body[i] === '"' ) {

			i++
			let value = ''
			while ( i < body.length ) {

				const char = body[i]
				if ( char === '\\' && i + 1 < body.length ) {

					const next = body[i + 1]
					value     += next === 'n'
						? '\n'
						: next === 't'
							? '\t'
							: next === '"'
								? '"'
								: next === '\\'
									? '\\'
									: next
					i         += 2
					continue

				}
				if ( char === '"' ) {

					i++
					break

				}
				value += char
				i++

			}
			values.push( value )
			continue

		}

		const start = i
		while ( i < body.length && body[i] !== ',' && body[i] !== '\n' ) i++
		const value = body.slice( start, i ).trim()
		if ( value ) values.push( value )

	}

	return values

}

/**
 * Parses the raw output of `mdls -name kMDItemUserTags -raw`.
 *
 * @param   {string}   output - Raw `mdls` output.
 * @returns {string[]}        Finder tag names.
 */
export const parseFinderTags = ( output: string ): string[] =>
	parseMdlStrings( output )
		.map( tag => tag.replace( /\n\d+$/, '' ).trim() )
		.filter( Boolean )

/**
 * Parses the output of `du -sk`.
 *
 * @param   {string} output - Raw `du -sk` output.
 * @returns {number}        Size in bytes.
 */
export const parseDuSize = ( output: string ): number => {

	const first = output.trim().split( /\s+/ )[0]
	const kb    = Number( first )

	if ( !Number.isFinite( kb ) || kb < 0 )
		throw new Error( `Could not parse du output: ${output.trim()}` )

	return Math.round( kb * 1024 )

}

const getFileType = ( stats: Awaited<ReturnType<typeof lstat>> ): FileType => {

	if ( stats.isDirectory() ) return 'directory'
	if ( stats.isFile() ) return 'file'
	if ( stats.isSymbolicLink() ) return 'symlink'
	return 'other'

}

const getDefaultExtractDirectory = ( archive: string ): string => {

	const name  = basename( archive )
	const base  = name.replace( /\.(?:tar\.(?:gz|bz2|xz)|zip|tgz|tbz2|txz|tar)$/i, '' )
	const label = base && base !== name ? base : `${name}-extracted`

	return join( dirname( archive ), label )

}

const hashFile = ( filePath: string ): Promise<string> => new Promise( ( resolve, reject ) => {

	const hash   = createHash( 'sha256' )
	const stream = createReadStream( filePath )

	stream.on( 'data', chunk => hash.update( chunk ) )
	stream.on( 'error', reject )
	stream.on( 'end', () => resolve( hash.digest( 'hex' ) ) )

} )

export class Files {

	async #readTags( path: string ): Promise<string[]> {

		const result = await run( 'mdls', [
			'-name',
			'kMDItemUserTags',
			'-raw',
			path,
		] )
		if ( result.failed ) return []
		return parseFinderTags( result.stdout )

	}

	/**
	 * Gets metadata and Finder tags of a file or directory.
	 *
	 * @param   {string}            path - Path to inspect.
	 * @returns {Promise<FileInfo>}      File information.
	 */
	async info( path: string ): Promise<FileInfo> {

		const resolved = validateHomeDir( path )
		const stats    = await lstat( resolved )
		const name     = basename( resolved )

		return {
			path       : resolved,
			name,
			type       : getFileType( stats ),
			size       : stats.size,
			createdAt  : stats.birthtime.toISOString(),
			modifiedAt : stats.mtime.toISOString(),
			accessedAt : stats.atime.toISOString(),
			extension  : extname( name ),
			tags       : await this.#readTags( resolved ),
		}

	}

	/**
	 * Gets the size of a file or directory in bytes.
	 *
	 * @param   {string}                  path - Path to measure.
	 * @returns {Promise<FileSizeResult>}      Size information.
	 */
	async size( path: string ): Promise<FileSizeResult> {

		const resolved = validateHomeDir( path )
		const stats    = await stat( resolved )

		if ( !stats.isDirectory() ) return {
			path  : resolved,
			type  : 'file',
			bytes : stats.size,
		}

		const result = await run( 'du', [ '-sk', resolved ] )
		assertOk( result, `Could not get the size of ${resolved}` )

		return {
			path  : resolved,
			type  : 'directory',
			bytes : parseDuSize( result.stdout ),
		}

	}

	/**
	 * Reveals a file or directory in Finder.
	 *
	 * @param   {string}                path - Path to reveal.
	 * @returns {Promise<RevealResult>}      Reveal result.
	 */
	async reveal( path: string ): Promise<RevealResult> {

		const resolved = validateHomeDir( path )
		await stat( resolved )

		const result = await run( 'open', [ '-R', resolved ] )
		assertOk( result, `Could not reveal ${resolved} in Finder` )

		return {
			path     : resolved,
			revealed : true,
		}

	}

	/**
	 * Moves files or directories to the Trash.
	 *
	 * @param   {string[]}               paths - Paths to trash.
	 * @returns {Promise<TrashResult[]>}       Per-path results.
	 */
	async trash( paths: string[] ): Promise<TrashResult[]> {

		if ( !paths.length ) throw new Error( 'Please specify at least one path to trash.' )

		const resolved = paths.map( validateHomeDir )
		const result   = await runJxa<TrashResult[]>( TRASH_SCRIPT, [ resolved ] )

		return Array.isArray( result ) ? result : []

	}

	/**
	 * Reads or sets Finder tags for a path.
	 *
	 * @param   {string}            path   - Path to update.
	 * @param   {string[]}          [tags] - Tags to set. Omit to read.
	 * @returns {Promise<string[]>}        Current or updated tags.
	 */
	async tags( path: string, tags?: string[] ): Promise<string[]> {

		const resolved = validateHomeDir( path )

		if ( tags === undefined ) return await this.#readTags( resolved )

		const normalized = tags.map( tag => tag.trim() ).filter( Boolean )
		const result     = await runJxa<boolean>( SET_TAGS_SCRIPT, [ resolved, normalized ] )

		if ( !result ) throw new Error( `Could not set Finder tags for ${resolved}` )

		return normalized

	}

	/**
	 * Computes the SHA-256 checksum of a file.
	 *
	 * @param   {string}                  path - File path.
	 * @returns {Promise<ChecksumResult>}      Checksum result.
	 */
	async checksum( path: string ): Promise<ChecksumResult> {

		const resolved = validateHomeDir( path )
		const stats    = await stat( resolved )

		if ( !stats.isFile() ) throw new Error( `Checksum requires a file path: ${resolved}` )

		const result = await run( 'shasum', [
			'-a',
			'256',
			resolved,
		] )
		assertOk( result, `Could not compute the checksum of ${resolved}` )

		const sha256 = result.stdout.trim().split( /\s+/ )[0] || ''
		if ( !/^[a-f0-9]{64}$/i.test( sha256 ) )
			throw new Error( `Unexpected shasum output for ${resolved}` )

		return {
			path      : resolved,
			algorithm : 'sha256',
			sha256    : sha256.toLowerCase(),
		}

	}

	/**
	 * Compresses one or more paths into a ZIP archive.
	 *
	 * @param   {string}                  output - Output ZIP path.
	 * @param   {string[]}                paths  - Paths to compress.
	 * @returns {Promise<CompressResult>}        Compression result.
	 */
	async compress( output: string, paths: string[] ): Promise<CompressResult> {

		if ( !paths.length ) throw new Error( 'Please specify at least one path to compress.' )

		const archive = validateHomeDir( output )
		const sources = paths.map( validateHomeDir )

		for ( const source of sources ) await stat( source )

		await mkdir( dirname( archive ), { recursive: true } )
		await rm( archive, { force: true } )

		const method = sources.length === 1 ? 'ditto' : 'zip'
		const result = method === 'ditto'
			? await run( 'ditto', [
				'-c',
				'-k',
				'--keepParent',
				sources[0],
				archive,
			] )
			: await run( 'zip', [
				'-r',
				archive,
				...sources,
			] )

		assertOk( result, `Could not create archive ${archive}` )

		return {
			output : archive,
			sources,
			method,
		}

	}

	/**
	 * Extracts a ZIP or tar archive.
	 *
	 * @param   {string}                    archive  - Archive path.
	 * @param   {string}                    [output] - Destination directory.
	 * @returns {Promise<UncompressResult>}          Extraction result.
	 */
	async uncompress( archive: string, output?: string ): Promise<UncompressResult> {

		const resolved = validateHomeDir( archive )
		const stats    = await stat( resolved )

		if ( !stats.isFile() ) throw new Error( `Archive is not a file: ${resolved}` )

		const destination = output
			? validateHomeDir( output )
			: getDefaultExtractDirectory( resolved )

		await mkdir( destination, { recursive: true } )

		const isZip  = resolved.toLowerCase().endsWith( '.zip' )
		const method = isZip ? 'ditto' : 'tar'
		const result = isZip
			? await run( 'ditto', [
				'-x',
				'-k',
				resolved,
				destination,
			] )
			: await run( 'tar', [
				'-xf',
				resolved,
				'-C',
				destination,
			] )

		assertOk( result, `Could not extract ${resolved}` )

		return {
			archive : resolved,
			destination,
			method,
		}

	}

	/**
	 * Finds duplicate files in a directory using size and SHA-256.
	 *
	 * @param   {string}                    dir - Directory to scan.
	 * @returns {Promise<DuplicateGroup[]>}     Duplicate groups.
	 */
	async duplicates( dir: string ): Promise<DuplicateGroup[]> {

		const root  = validateHomeDir( dir )
		const stats = await stat( root )

		if ( !stats.isDirectory() ) throw new Error( `Not a directory: ${root}` )

		const files: { path : string
			size               : number }[] = []

		const walk = async ( current: string ): Promise<void> => {

			const entries = await readdir( current, { withFileTypes: true } )
			for ( const entry of entries ) {

				const full = join( current, entry.name )
				if ( entry.isDirectory() ) {

					await walk( full )
					continue

				}
				if ( !entry.isFile() ) continue

				const fileStat = await stat( full )
				files.push( {
					path : full,
					size : fileStat.size,
				} )

			}

		}

		await walk( root )

		const bySize = new Map<number, string[]>()
		for ( const file of files ) {

			const group = bySize.get( file.size )
			if ( group ) group.push( file.path )
			else bySize.set( file.size, [ file.path ] )

		}

		const groups: DuplicateGroup[] = []

		for ( const [ size, paths ] of bySize ) {

			if ( paths.length < 2 ) continue

			const byHash = new Map<string, string[]>()
			for ( const filePath of paths ) {

				const sha256 = await hashFile( filePath )
				const group  = byHash.get( sha256 )
				if ( group ) group.push( filePath )
				else byHash.set( sha256, [ filePath ] )

			}

			for ( const [ sha256, duplicates ] of byHash ) {

				if ( duplicates.length < 2 ) continue
				groups.push( {
					size,
					sha256,
					files : duplicates.sort(),
				} )

			}

		}

		return groups.sort( ( a, b ) => b.size - a.size || a.files[0].localeCompare( b.files[0] ) )

	}

}
