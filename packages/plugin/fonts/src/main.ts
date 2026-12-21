import {
	formatBytes,
	infoStyle,
	liStyle,
	UmacCommand,
	underline,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Fonts,
	type FontInfo,
} from './core'

export const CMD = {
	LIST      : 'list',
	SEARCH    : 'search',
	INFO      : 'info',
	INSTALL   : 'install',
	UNINSTALL : 'uninstall',
	DIR       : 'dir',
} as const

const requireArg = ( value: string | undefined, message: string ): string => {

	if ( !value ) throw new Error( message )
	return value

}

const formatFontList = ( fonts: FontInfo[] ): string => {

	if ( !fonts.length ) return infoStyle( [ 'Fonts:', 'none found' ] )

	const lines = [ underline( 'Origin  Name  Path' ), ...fonts.map( font => liStyle( `${font.origin}  ${font.name}  ${font.path}` ) ) ]

	return lines.join( '\n' )

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value    : CMD.LIST,
				desc     : 'List installed fonts in user and system directories',
				examples : [
					{
						value : '$0 list',
						desc  : 'List all detected fonts',
					},
					{
						value : '$0 list --json',
						desc  : 'List fonts as JSON',
					},
				],
			},
			{
				value      : CMD.SEARCH,
				posicional : '<query>',
				desc       : 'Search installed fonts by name or path',
				examples   : [
					{
						value : '$0 search helvetica',
						desc  : 'Find fonts matching helvetica',
					},
				],
			},
			{
				value      : CMD.INFO,
				posicional : '<path>',
				desc       : 'Show font file metadata and Spotlight font names',
				examples   : [
					{
						value : '$0 info /Library/Fonts/Arial.ttf',
						desc  : 'Inspect a font file',
					},
				],
			},
			{
				value      : CMD.INSTALL,
				posicional : '<path...>',
				desc       : 'Install font files into ~/Library/Fonts',
				examples   : [
					{
						value : '$0 install ~/Downloads/MyFont.ttf',
						desc  : 'Install a font for the current user',
					},
				],
			},
			{
				value      : CMD.UNINSTALL,
				posicional : '<name>',
				desc       : 'Remove a font from ~/Library/Fonts',
				examples   : [
					{
						value : '$0 uninstall MyFont',
						desc  : 'Uninstall a user font by name',
					},
				],
			},
			{
				value    : CMD.DIR,
				desc     : 'Show the user font directory path',
				examples : [
					{
						value : '$0 dir',
						desc  : 'Print ~/Library/Fonts',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const fonts = new Fonts()

		if ( argv.existsCmd( CMD.LIST ) ) {

			const result = await fonts.list()

			if ( io.json ) io.data( result )
			else io.out( formatFontList( result ) )
			return

		}

		if ( argv.existsCmd( CMD.SEARCH ) ) {

			const values = argv.getCmdValues( CMD.SEARCH ) || []
			const query  = requireArg( values.join( ' ' ), 'Please specify a search query. Example: fonts search helvetica' )
			const result = await fonts.search( query )

			if ( io.json ) io.data( result )
			else io.out( formatFontList( result ) )
			return

		}

		if ( argv.existsCmd( CMD.INFO ) ) {

			const values = argv.getCmdValues( CMD.INFO ) || []
			const path   = requireArg( values[0], 'Please specify a font file path. Example: fonts info /Library/Fonts/Arial.ttf' )
			const result = await fonts.info( path )

			if ( io.json ) {

				io.data( result )
				return

			}

			io.out( infoStyle( [ 'Path:', result.path ] ) )
			io.out( infoStyle( [ 'Name:', result.name ] ) )
			io.out( infoStyle( [ 'File:', result.fileName ] ) )
			io.out( infoStyle( [ 'Origin:', result.origin ] ) )
			io.out( infoStyle( [ 'Directory:', result.directory ] ) )
			io.out( infoStyle( [ 'Extension:', result.extension ] ) )
			io.out( infoStyle( [ 'Size:', `${formatBytes( result.size )} (${result.size} bytes)` ] ) )
			io.out( infoStyle( [ 'Created:', result.createdAt ] ) )
			io.out( infoStyle( [ 'Modified:', result.modifiedAt ] ) )
			io.out( infoStyle( [ 'Accessed:', result.accessedAt ] ) )
			io.out( infoStyle( [ 'Font file:', result.isFont ? 'yes' : 'no' ] ) )
			io.out( infoStyle( [ 'Fonts:', result.fonts.length ? result.fonts.join( ', ' ) : 'none' ] ) )
			return

		}

		if ( argv.existsCmd( CMD.INSTALL ) ) {

			const values = argv.getCmdValues( CMD.INSTALL ) || []
			if ( !values.length ) throw new Error( 'Please specify at least one font file. Example: fonts install ~/Downloads/MyFont.ttf' )

			const result = await fonts.install( values )

			if ( io.json ) io.data( result )
			else for ( const item of result ) io.success( `Installed font: ${item.destination}` )
			return

		}

		if ( argv.existsCmd( CMD.UNINSTALL ) ) {

			const values = argv.getCmdValues( CMD.UNINSTALL ) || []
			const name   = requireArg( values.join( ' ' ), 'Please specify a font name. Example: fonts uninstall MyFont' )
			const result = await fonts.uninstall( name )

			if ( io.json ) io.data( result )
			else io.success( `Uninstalled font: ${result.path}` )
			return

		}

		if ( argv.existsCmd( CMD.DIR ) ) {

			const result = await fonts.dir()

			if ( io.json ) io.data( result )
			else io.out( result.path )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Fonts,
}

export {
	FONT_EXTENSIONS,
	getDefaultFontDirectories,
	isFontFile,
	parseMdlFonts,
} from './core'

export type {
	FontDirectory,
	FontDirectoryInfo,
	FontInfo,
	FontInfoDetails,
	FontInstallResult,
	FontOrigin,
	FontUninstallResult,
	FontsOptions,
} from './core'
