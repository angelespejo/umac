import {
	formatBytes,
	infoStyle,
	liStyle,
	UmacCommand,
	underline,
	validateHomeDir,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Files } from './core'

export const CMD = {
	INFO       : 'info',
	SIZE       : 'size',
	REVEAL     : 'reveal',
	TRASH      : 'trash',
	TAGS       : 'tags',
	CHECKSUM   : 'checksum',
	COMPRESS   : 'compress',
	UNCOMPRESS : 'uncompress',
	DUPLICATES : 'duplicates',
} as const

const requireArg = ( value: string | undefined, message: string ): string => {

	if ( !value ) throw new Error( message )
	return value

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.INFO,
				posicional : '<path>',
				desc       : 'Show file metadata, type and Finder tags',
				examples   : [
					{
						value : '$0 info ~/Documents/report.pdf',
						desc  : 'Inspect a file',
					},
					{
						value : '$0 info ~/Documents/report.pdf --json',
						desc  : 'Inspect a file as JSON',
					},
				],
			},
			{
				value      : CMD.SIZE,
				posicional : '<path>',
				desc       : 'Show the size of a file or directory',
				examples   : [
					{
						value : '$0 size ~/Downloads',
						desc  : 'Show directory size',
					},
				],
			},
			{
				value      : CMD.REVEAL,
				posicional : '<path>',
				desc       : 'Reveal a file or folder in Finder',
				examples   : [
					{
						value : '$0 reveal ~/Desktop',
						desc  : 'Show the Desktop folder in Finder',
					},
				],
			},
			{
				value      : CMD.TRASH,
				posicional : '<path...>',
				desc       : 'Move files or folders to the Trash',
				examples   : [
					{
						value : '$0 trash ~/tmp/a.txt ~/tmp/b.txt',
						desc  : 'Move files to the Trash',
					},
				],
			},
			{
				value      : CMD.TAGS,
				posicional : '<path> [tags...]',
				desc       : 'Read or set Finder tags',
				examples   : [
					{
						value : '$0 tags ~/Documents/report.pdf',
						desc  : 'Read Finder tags',
					},
					{
						value : '$0 tags ~/Documents/report.pdf Work Urgent',
						desc  : 'Set Finder tags',
					},
				],
			},
			{
				value      : CMD.CHECKSUM,
				posicional : '<path>',
				desc       : 'Compute the SHA-256 checksum of a file',
				examples   : [
					{
						value : '$0 checksum ~/Downloads/file.iso',
						desc  : 'Print the SHA-256 checksum',
					},
				],
			},
			{
				value      : CMD.COMPRESS,
				posicional : '<output.zip> <paths...>',
				desc       : 'Compress files or folders into a ZIP archive',
				examples   : [
					{
						value : '$0 compress backup.zip ~/Documents',
						desc  : 'Compress a folder',
					},
					{
						value : '$0 compress assets.zip a.txt b.txt',
						desc  : 'Compress multiple paths',
					},
				],
			},
			{
				value      : CMD.UNCOMPRESS,
				posicional : '<archive> [dest]',
				desc       : 'Extract a ZIP or tar archive',
				examples   : [
					{
						value : '$0 uncompress backup.zip',
						desc  : 'Extract next to the archive',
					},
					{
						value : '$0 uncompress backup.zip ~/restore',
						desc  : 'Extract into a custom directory',
					},
				],
			},
			{
				value      : CMD.DUPLICATES,
				posicional : '<dir>',
				desc       : 'Find duplicate files by size and SHA-256',
				examples   : [
					{
						value : '$0 duplicates ~/Downloads',
						desc  : 'Find duplicate files in Downloads',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const files = new Files()

		if ( argv.existsCmd( CMD.INFO ) ) {

			const values = argv.getCmdValues( CMD.INFO ) || []
			const path   = requireArg( values[0], 'Please specify a path. Example: files info ~/Documents/report.pdf' )
			const result = await files.info( path )

			if ( io.json ) {

				io.data( result )
				return

			}

			io.out( infoStyle( [ 'Path:', result.path ] ) )
			io.out( infoStyle( [ 'Type:', result.type ] ) )
			io.out( infoStyle( [ 'Size:', `${formatBytes( result.size )} (${result.size} bytes)` ] ) )
			io.out( infoStyle( [ 'Created:', result.createdAt ] ) )
			io.out( infoStyle( [ 'Modified:', result.modifiedAt ] ) )
			io.out( infoStyle( [ 'Accessed:', result.accessedAt ] ) )
			if ( result.extension ) io.out( infoStyle( [ 'Extension:', result.extension ] ) )
			io.out( infoStyle( [ 'Tags:', result.tags.length ? result.tags.join( ', ' ) : 'none' ] ) )
			return

		}

		if ( argv.existsCmd( CMD.SIZE ) ) {

			const values = argv.getCmdValues( CMD.SIZE ) || []
			const path   = requireArg( values[0], 'Please specify a path. Example: files size ~/Downloads' )
			const result = await files.size( path )

			if ( io.json ) io.data( result )
			else io.out( `${result.path}: ${formatBytes( result.bytes )} (${result.bytes} bytes)` )
			return

		}

		if ( argv.existsCmd( CMD.REVEAL ) ) {

			const values = argv.getCmdValues( CMD.REVEAL ) || []
			const path   = requireArg( values[0], 'Please specify a path. Example: files reveal ~/Desktop' )
			const result = await files.reveal( path )

			if ( io.json ) io.data( result )
			else io.success( `Revealed in Finder: ${result.path}` )
			return

		}

		if ( argv.existsCmd( CMD.TRASH ) ) {

			const values = argv.getCmdValues( CMD.TRASH ) || []
			if ( !values.length ) throw new Error( 'Please specify at least one path. Example: files trash ~/tmp/a.txt' )

			const result = await files.trash( values )

			if ( io.json ) {

				io.data( result )
				return

			}

			for ( const item of result ) {

				if ( item.trashed ) io.success( `Moved to Trash: ${item.path}` )
				else io.warn( `Could not trash ${item.path}${item.error ? `: ${item.error}` : ''}` )

			}

			return

		}

		if ( argv.existsCmd( CMD.TAGS ) ) {

			const values = argv.getCmdValues( CMD.TAGS ) || []
			const path   = requireArg( values[0], 'Please specify a path. Example: files tags ~/file.txt Work' )
			const tags   = values.slice( 1 )
			const result = await files.tags( path, tags.length ? tags : undefined )

			if ( io.json ) {

				io.data( {
					path : validateHomeDir( path ),
					tags : result,
				} )
				return

			}

			if ( tags.length ) io.success( `Tags updated: ${result.join( ', ' ) || '(none)'}` )
			else io.out( infoStyle( [ 'Tags:', result.length ? result.join( ', ' ) : 'none' ] ) )
			return

		}

		if ( argv.existsCmd( CMD.CHECKSUM ) ) {

			const values = argv.getCmdValues( CMD.CHECKSUM ) || []
			const path   = requireArg( values[0], 'Please specify a file path. Example: files checksum ~/Downloads/file.iso' )
			const result = await files.checksum( path )

			if ( io.json ) io.data( result )
			else io.out( `${result.sha256}  ${result.path}` )
			return

		}

		if ( argv.existsCmd( CMD.COMPRESS ) ) {

			const values  = argv.getCmdValues( CMD.COMPRESS ) || []
			const output  = requireArg( values[0], 'Please specify an output archive. Example: files compress backup.zip ~/Documents' )
			const sources = values.slice( 1 )
			if ( !sources.length ) throw new Error( 'Please specify at least one path to compress.' )

			const result = await files.compress( output, sources )

			if ( io.json ) io.data( result )
			else io.success( `Archive created: ${result.output} (${result.method})` )
			return

		}

		if ( argv.existsCmd( CMD.UNCOMPRESS ) ) {

			const values  = argv.getCmdValues( CMD.UNCOMPRESS ) || []
			const archive = requireArg( values[0], 'Please specify an archive. Example: files uncompress backup.zip' )
			const result  = await files.uncompress( archive, values[1] )

			if ( io.json ) io.data( result )
			else io.success( `Extracted to: ${result.destination} (${result.method})` )
			return

		}

		if ( argv.existsCmd( CMD.DUPLICATES ) ) {

			const values = argv.getCmdValues( CMD.DUPLICATES ) || []
			const dir    = requireArg( values[0], 'Please specify a directory. Example: files duplicates ~/Downloads' )
			const result = await files.duplicates( dir )

			if ( io.json ) {

				io.data( result )
				return

			}

			if ( !result.length ) {

				io.out( infoStyle( [ 'Duplicates:', 'none found' ] ) )
				return

			}

			for ( const group of result ) {

				io.out( `\n${underline( `${formatBytes( group.size )} (${group.size} bytes) — ${group.sha256.slice( 0, 12 )}…` )}` )
				for ( const file of group.files ) io.out( liStyle( file ) )

			}

			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Files,
}

export type {
	ChecksumResult,
	CompressResult,
	DuplicateGroup,
	FileInfo,
	FileSizeResult,
	FileType,
	RevealResult,
	TrashResult,
	UncompressResult,
} from './core'
