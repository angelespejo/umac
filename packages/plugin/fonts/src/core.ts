import {
	run,
	validateHomeDir,
} from '@umac-js/utils'
import {
	copyFile,
	mkdir,
	readdir,
	rm,
	stat,
} from 'node:fs/promises'
import { homedir } from 'node:os'
import {
	basename,
	dirname,
	extname,
	join,
	sep,
} from 'node:path'

import type { Dirent } from 'node:fs'

export const FONT_EXTENSIONS = [
	'.ttf',
	'.otf',
	'.ttc',
	'.dfont',
] as const

export type FontOrigin = 'user' | 'system'

export type FontDirectory = {
	path   : string
	origin : FontOrigin
}

export type FontInfo = {
	name       : string
	fileName   : string
	path       : string
	directory  : string
	origin     : FontOrigin
	extension  : string
	size       : number
	modifiedAt : string
}

export type FontInfoDetails = FontInfo & {
	createdAt  : string
	accessedAt : string
	isFont     : boolean
	fonts      : string[]
}

export type FontInstallResult = {
	source      : string
	destination : string
	installed   : true
}

export type FontUninstallResult = {
	name    : string
	path    : string
	removed : true
}

export type FontDirectoryInfo = {
	path   : string
	exists : boolean
}

export type FontsOptions = {
	directories? : FontDirectory[]
}

const parseMdlList = ( output: string ): string[] => {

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
 * Parses the raw output of `mdls -name kMDItemFonts -raw`.
 *
 * @param   {string}   output - Raw `mdls` output.
 * @returns {string[]}        Font PostScript names.
 */
export const parseMdlFonts = ( output: string ): string[] => parseMdlList( output )

/**
 * Checks whether a file name has a supported macOS font extension.
 *
 * @param   {string}  path - File name or path.
 * @returns {boolean}      Whether it is a font file.
 */
export const isFontFile = ( path: string ): boolean =>
	( FONT_EXTENSIONS as readonly string[] ).includes( extname( path ).toLowerCase() )

/**
 * Returns the default macOS font directories.
 *
 * @returns {FontDirectory[]} Font directories with their origin.
 */
export const getDefaultFontDirectories = (): FontDirectory[] => {

	const home = homedir()

	return [
		{
			path   : join( home, 'Library/Fonts' ),
			origin : 'user',
		},
		{
			path   : '/Library/Fonts',
			origin : 'system',
		},
		{
			path   : '/System/Library/Fonts',
			origin : 'system',
		},
		{
			path   : '/Network/Library/Fonts',
			origin : 'system',
		},
	]

}

const scanDirectory = async (
	directory: string,
	origin: FontOrigin,
): Promise<FontInfo[]> => {

	const fonts: FontInfo[] = []

	const walk = async ( current: string ): Promise<void> => {

		let entries: Dirent[]
		try {

			entries = await readdir( current, { withFileTypes: true } )

		}
		catch {

			return

		}

		for ( const entry of entries ) {

			const full = join( current, entry.name )
			if ( entry.isDirectory() ) {

				await walk( full )
				continue

			}
			if ( !entry.isFile() || !isFontFile( entry.name ) ) continue

			try {

				const stats = await stat( full )
				fonts.push( {
					name       : basename( entry.name, extname( entry.name ) ),
					fileName   : entry.name,
					path       : full,
					directory  : directory,
					origin,
					extension  : extname( entry.name ).toLowerCase(),
					size       : stats.size,
					modifiedAt : stats.mtime.toISOString(),
				} )

			}
			catch {

				continue

			}

		}

	}

	await walk( directory )
	return fonts

}

export class Fonts {

	#directories : FontDirectory[]

	constructor( options: FontsOptions = {} ) {

		this.#directories = options.directories ?? getDefaultFontDirectories()

	}

	/**
	 * Configured font directories.
	 *
	 * @returns {FontDirectory[]} Font directories.
	 */
	get directories(): FontDirectory[] {

		return this.#directories.map( directory => ( { ...directory } ) )

	}

	/**
	 * User font directory path (~/Library/Fonts).
	 *
	 * @returns {string} User font directory.
	 */
	get userDirectory(): string {

		return this.#directories.find( directory => directory.origin === 'user' )?.path
			?? join( homedir(), 'Library/Fonts' )

	}

	/**
	 * Scans all configured font directories recursively.
	 *
	 * @returns {Promise<FontInfo[]>} Installed fonts.
	 */
	async list(): Promise<FontInfo[]> {

		const groups = await Promise.all( this.#directories.map( directory =>
			scanDirectory( directory.path, directory.origin ),
		) )

		return groups
			.flat()
			.sort( ( a, b ) =>
				a.name.localeCompare( b.name ) || a.path.localeCompare( b.path ),
			)

	}

	/**
	 * Searches fonts by name or path tokens.
	 *
	 * @param   {string}              query - Search query.
	 * @returns {Promise<FontInfo[]>}       Matching fonts.
	 */
	async search( query: string ): Promise<FontInfo[]> {

		const tokens = query.trim().toLowerCase().split( /\s+/ ).filter( Boolean )
		const fonts  = await this.list()
		if ( !tokens.length ) return fonts

		return fonts.filter( font => {

			const haystack = `${font.name} ${font.fileName} ${font.path}`.toLowerCase()
			return tokens.every( token => haystack.includes( token ) )

		} )

	}

	/**
	 * Gets metadata and Spotlight font names for a font file.
	 *
	 * @param   {string}                   path - Font file path.
	 * @returns {Promise<FontInfoDetails>}      Font details.
	 */
	async info( path: string ): Promise<FontInfoDetails> {

		const resolved = validateHomeDir( path )
		const stats    = await stat( resolved )

		if ( !stats.isFile() ) throw new Error( `Not a file: ${resolved}` )

		const directory     = this.#directories.find( item =>
			resolved === item.path || resolved.startsWith( `${item.path}${sep}` ),
		)
		const origin        = directory?.origin ?? 'system'
		const fileName      = basename( resolved )
		const extension     = extname( fileName )
		let fonts: string[] = []

		const result = await run( 'mdls', [
			'-name',
			'kMDItemFonts',
			'-raw',
			resolved,
		] )
		if ( !result.failed ) fonts = parseMdlFonts( result.stdout )

		return {
			name       : basename( fileName, extension ),
			fileName,
			path       : resolved,
			directory  : directory?.path ?? dirname( resolved ),
			origin,
			extension  : extension.toLowerCase(),
			size       : stats.size,
			modifiedAt : stats.mtime.toISOString(),
			createdAt  : stats.birthtime.toISOString(),
			accessedAt : stats.atime.toISOString(),
			isFont     : isFontFile( fileName ),
			fonts,
		}

	}

	/**
	 * Copies font files into the user font directory.
	 *
	 * @param   {string[]}                     paths - Font file paths.
	 * @returns {Promise<FontInstallResult[]>}       Install results.
	 */
	async install( paths: string[] ): Promise<FontInstallResult[]> {

		if ( !paths.length ) throw new Error( 'Please specify at least one font file.' )

		const destinationDir               = this.userDirectory
		const results: FontInstallResult[] = []

		for ( const input of paths ) {

			const resolved = validateHomeDir( input )
			const stats    = await stat( resolved )

			if ( !stats.isFile() ) throw new Error( `Not a file: ${resolved}` )
			if ( !isFontFile( resolved ) )
				throw new Error( `Unsupported font file (expected .ttf, .otf, .ttc or .dfont): ${resolved}` )

			await mkdir( destinationDir, { recursive: true } )
			const destination = join( destinationDir, basename( resolved ) )
			await copyFile( resolved, destination )
			results.push( {
				source    : resolved,
				destination,
				installed : true,
			} )

		}

		return results

	}

	/**
	 * Removes a font from the user font directory.
	 *
	 * @param   {string}                       name - Font name or file name.
	 * @returns {Promise<FontUninstallResult>}      Uninstall result.
	 */
	async uninstall( name: string ): Promise<FontUninstallResult> {

		const query = name.trim()
		if ( !query ) throw new Error( 'Please specify a font name to uninstall.' )

		const userDir = this.userDirectory
		const fonts   = await scanDirectory( userDir, 'user' )
		const lower   = query.toLowerCase()
		const target  = fonts.find( font => font.fileName.toLowerCase() === lower )
			?? fonts.find( font => font.name.toLowerCase() === lower )

		if ( !target )
			throw new Error( `Font "${query}" was not found in ${userDir}.` )

		await rm( target.path, { force: true } )

		return {
			name    : query,
			path    : target.path,
			removed : true,
		}

	}

	/**
	 * Returns the user font directory path and whether it exists.
	 *
	 * @returns {Promise<FontDirectoryInfo>} Directory information.
	 */
	async dir(): Promise<FontDirectoryInfo> {

		const path = this.userDirectory
		try {

			const stats = await stat( path )
			return {
				path,
				exists : stats.isDirectory(),
			}

		}
		catch {

			return {
				path,
				exists : false,
			}

		}

	}

}
