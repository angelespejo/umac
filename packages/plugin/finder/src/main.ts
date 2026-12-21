import {
	infoStyle,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Finder } from './core'

export const CMD = {
	RELOAD        : 'reload',
	DOTFILES      : 'dotfiles',
	CLOSE         : 'close',
	REVEAL        : 'reveal',
	TRASH         : 'trash',
	TAGS          : 'tags',
	ACTIVE_WINDOW : 'active-window',
	SIZE          : 'size',
} as const
const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value : CMD.CLOSE,
				desc  : 'Close all Finder windows and force exit from Finder',
				meta  : {
					readOnly    : false,
					destructive : true,
				},
			},
			{
				value : CMD.RELOAD,
				desc  : 'Reload Finder',
			},
			{
				value : CMD.DOTFILES,
				desc  : 'Show hide or toggle dotfiles visibility',
				flags : [
					{
						value : '--toggle',
						desc  : 'Toggle dotfile visibility',
					},
					{
						value : '--enable',
						desc  : 'Enable dotfile visibility',
					},
					{
						value : '--disable',
						desc  : 'Disable dotfile visibility',
					},
				],
			},
			{
				value      : CMD.REVEAL,
				posicional : 'path',
				desc       : 'Reveal a file or folder in Finder',
				meta       : { readOnly: true },
				examples   : [
					{
						value : '$0 reveal ./README.md',
						desc  : 'Show the file selected in Finder',
					},
				],
			},
			{
				value      : CMD.TRASH,
				posicional : 'path...',
				desc       : 'Move files or folders to the Trash',
				meta       : { destructive: true },
				examples   : [
					{
						value : '$0 trash ./old-file.txt ./old-folder',
						desc  : 'Move two items to the Trash',
					},
				],
			},
			{
				value      : CMD.TAGS,
				posicional : 'path [tags...]',
				desc       : 'Read or set Finder tags for a file',
				examples   : [
					{
						value : '$0 tags ./README.md',
						desc  : 'Show the Finder tags of a file',
					},
					{
						value : '$0 tags ./README.md Work Important',
						desc  : 'Set Finder tags',
					},
				],
			},
			{
				value : CMD.ACTIVE_WINDOW,
				desc  : 'Show the frontmost application and its active window',
				meta  : { readOnly: true },
			},
			{
				value      : CMD.SIZE,
				posicional : 'path',
				desc       : 'Calculate the size of a file or folder',
				meta       : { readOnly: true },
				examples   : [
					{
						value : '$0 size ~/Downloads',
						desc  : 'Show the total size of a folder',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const finder = new Finder()

		if ( argv.existsCmd( CMD.CLOSE ) ) {

			await finder.close()
			io.success( `Finder was closed successfully` )

		}
		else if ( argv.existsCmd( CMD.RELOAD ) ) {

			await finder.reload()
			io.success( `Finder was reloaded successfully` )

		}
		else if ( argv.existsCmd( CMD.DOTFILES ) ) {

			const flag = argv.existsFlag( 'disable' )
				? false
				: argv.existsFlag( 'enable' )
					? true
					: argv.existsFlag( 'toggle' )
						? 'toggle'
						: 'status'

			const status = ( flag === 'status' )
				? await finder.files.isShowingAll()
				: await finder.files.showAll( flag )

			if ( io.json ) io.data( { dotfiles: status } )
			else io.log( infoStyle( [ 'Dot files:', status ? 'enabled' : 'disabled' ] ) )

		}
		else if ( argv.existsCmd( CMD.REVEAL ) ) {

			const path = argv.getPositionalAfter( CMD.REVEAL )
			if ( !path ) throw new Error( 'Please specify a path to reveal.' )
			const result = await finder.reveal( path )
			if ( io.json ) io.data( result )
			else io.success( `Revealed ${result.path}` )

		}
		else if ( argv.existsCmd( CMD.TRASH ) ) {

			const paths  = argv.getCmdValues( CMD.TRASH ) || []
			const result = await finder.trash( paths )
			if ( io.json ) io.data( result )
			else io.success( `Moved ${result.length} item(s) to the Trash` )

		}
		else if ( argv.existsCmd( CMD.TAGS ) ) {

			const values = argv.getCmdValues( CMD.TAGS ) || []
			const path   = values[0]
			if ( !path ) throw new Error( 'Please specify a path. Example: finder tags ./README.md' )
			const tags   = values.slice( 1 )
			const result = tags.length
				? await finder.files.setTags( path, tags )
				: await finder.files.getTags( path )

			if ( io.json ) io.data( {
				path,
				tags : result,
			} )
			else if ( tags.length ) io.success( `Tagged "${path}" with ${result.length} tag(s)` )
			else io.log( infoStyle( [ 'Tags:', result.length ? result.join( ', ' ) : '(none)' ] ) )

		}
		else if ( argv.existsCmd( CMD.ACTIVE_WINDOW ) ) {

			const result = await finder.activeWindow()
			if ( io.json ) io.data( result )
			else {

				io.log( infoStyle( [ 'Application:', result.app ] ) )
				io.log( infoStyle( [ 'Window:', result.title || '(none)' ] ) )
				if ( result.bounds ) io.log( infoStyle( [ 'Bounds:', `${result.bounds.width}x${result.bounds.height} at ${result.bounds.x},${result.bounds.y}` ] ) )

			}

		}
		else if ( argv.existsCmd( CMD.SIZE ) ) {

			const path = argv.getPositionalAfter( CMD.SIZE )
			if ( !path ) throw new Error( 'Please specify a path to measure.' )
			const result = await finder.files.size( path )
			if ( io.json ) io.data( result )
			else io.log( infoStyle( [ 'Size:', `${result.mb} MB (${result.bytes} bytes)` ] ) )

		}

	},
} )

export default cli
export {
	cli,
	Finder,
}
