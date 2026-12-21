import {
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
	WindowManager,
	type TileMode,
	type WindowBounds,
} from './core'

export const CMD = {
	LIST     : 'list',
	ACTIVE   : 'active',
	FOCUS    : 'focus',
	MOVE     : 'move',
	RESIZE   : 'resize',
	MINIMIZE : 'minimize',
	MAXIMIZE : 'maximize',
	TILE     : 'tile',
} as const

const TILE_MODES: TileMode[] = [
	'left',
	'right',
	'top',
	'bottom',
	'fullscreen',
]

const requireArg = ( value: string | undefined, message: string ): string => {

	if ( !value ) throw new Error( message )
	return value

}

const parseCoordinate = ( value: string | undefined, name: string ): number => {

	const raw = requireArg( value, `Please specify a value for ${name}.` )
	const num = Number( raw )

	if ( !Number.isFinite( num ) )
		throw new Error( `Invalid value for ${name}: ${raw}` )

	return num

}

const parseSize = ( value: string | undefined, name: string ): number => {

	const num = parseCoordinate( value, name )
	if ( num <= 0 ) throw new Error( `${name} must be a positive number.` )
	return num

}

const formatBounds = ( bounds: WindowBounds | null ): string =>
	bounds ? `${bounds.width}x${bounds.height} @ ${bounds.x},${bounds.y}` : 'no bounds'

const titleFlag = ( value: string | undefined ): { title?: string } =>
	value ? { title: value } : {}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value    : CMD.LIST,
				desc     : 'List applications and their windows',
				examples : [
					{
						value : '$0 list',
						desc  : 'Show all visible application windows',
					},
					{
						value : '$0 list --json',
						desc  : 'Show windows as JSON',
					},
				],
			},
			{
				value    : CMD.ACTIVE,
				desc     : 'Show the active application and window',
				examples : [
					{
						value : '$0 active',
						desc  : 'Show the frontmost app and window',
					},
				],
			},
			{
				value      : CMD.FOCUS,
				posicional : '<app> [title]',
				desc       : 'Focus an application or one of its windows',
				flags      : [
					{
						value : '--title <title>',
						desc  : 'Window title to focus',
					},
				],
				examples : [
					{
						value : '$0 focus Safari',
						desc  : 'Bring Safari to the front',
					},
					{
						value : '$0 focus Safari "Apple Support"',
						desc  : 'Focus a specific Safari window',
					},
				],
			},
			{
				value      : CMD.MOVE,
				posicional : '<app> <x> <y>',
				desc       : 'Move a window to a screen position',
				flags      : [
					{
						value : '--title <title>',
						desc  : 'Target a window by title instead of the front window',
					},
				],
				examples : [
					{
						value : '$0 move Safari 100 80',
						desc  : 'Move the front Safari window',
					},
				],
			},
			{
				value      : CMD.RESIZE,
				posicional : '<app> <width> <height>',
				desc       : 'Resize a window',
				flags      : [
					{
						value : '--title <title>',
						desc  : 'Target a window by title instead of the front window',
					},
				],
				examples : [
					{
						value : '$0 resize Safari 1200 800',
						desc  : 'Resize the front Safari window',
					},
				],
			},
			{
				value      : CMD.MINIMIZE,
				posicional : '<app>',
				desc       : 'Minimize a window',
				flags      : [
					{
						value : '--title <title>',
						desc  : 'Target a window by title',
					},
				],
				examples : [
					{
						value : '$0 minimize Safari',
						desc  : 'Minimize the front Safari window',
					},
				],
			},
			{
				value      : CMD.MAXIMIZE,
				posicional : '<app>',
				desc       : 'Maximize a window to the visible screen area',
				flags      : [
					{
						value : '--title <title>',
						desc  : 'Target a window by title',
					},
				],
				examples : [
					{
						value : '$0 maximize Safari',
						desc  : 'Fill the main screen with Safari',
					},
				],
			},
			{
				value      : CMD.TILE,
				posicional : '<app> <left|right|top|bottom|fullscreen>',
				desc       : 'Tile a window on the main screen',
				flags      : [
					{
						value : '--title <title>',
						desc  : 'Target a window by title',
					},
				],
				examples : [
					{
						value : '$0 tile Safari left',
						desc  : 'Tile Safari on the left half of the screen',
					},
					{
						value : '$0 tile Terminal right --title "Build"',
						desc  : 'Tile a specific window on the right',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const window = new WindowManager()

		if ( argv.existsCmd( CMD.LIST ) ) {

			const result = await window.list()

			if ( io.json ) {

				io.data( result )
				return

			}

			if ( !result.length ) {

				io.out( infoStyle( [ 'Windows:', 'none found' ] ) )
				return

			}

			for ( const app of result ) {

				io.out( `\n${underline( `${app.app} (pid ${app.pid})` )}` )
				if ( !app.windows.length ) {

					io.out( liStyle( 'No windows' ) )
					continue

				}
				for ( const win of app.windows ) {

					const minimized = win.minimized ? ' [minimized]' : ''
					io.out( liStyle( `${win.title || '(untitled)'} — ${formatBounds( win.bounds )}${minimized}` ) )

				}

			}

			return

		}

		if ( argv.existsCmd( CMD.ACTIVE ) ) {

			const result = await window.active()

			if ( io.json ) {

				io.data( result )
				return

			}

			if ( !result ) {

				io.out( infoStyle( [ 'Active:', 'none' ] ) )
				return

			}

			io.out( `\n${underline( `${result.app} (pid ${result.pid})` )}` )
			if ( result.window ) {

				const minimized = result.window.minimized ? ' [minimized]' : ''
				io.out( liStyle( `${result.window.title || '(untitled)'} — ${formatBounds( result.window.bounds )}${minimized}` ) )

			}
			else io.out( liStyle( 'No windows' ) )

			return

		}

		if ( argv.existsCmd( CMD.FOCUS ) ) {

			const values = argv.getCmdValues( CMD.FOCUS ) || []
			const app    = requireArg( values[0], 'Please specify an application name. Example: window focus Safari' )
			const title  = values.slice( 1 ).join( ' ' ) || argv.getFlagValue( 'title' )
			const result = await window.focus( app, title )

			if ( io.json ) io.data( result )
			else io.success( `Focused ${result.app}${result.title ? ` — "${result.title}"` : ''}` )
			return

		}

		if ( argv.existsCmd( CMD.MOVE ) ) {

			const values = argv.getCmdValues( CMD.MOVE ) || []
			const app    = requireArg( values[0], 'Please specify an application name. Example: window move Safari 100 80' )
			const x      = parseCoordinate( values[1], 'x' )
			const y      = parseCoordinate( values[2], 'y' )
			const result = await window.move( app, x, y, titleFlag( argv.getFlagValue( 'title' ) ) )

			if ( io.json ) io.data( result )
			else io.success( `Moved ${result.app}${result.title ? ` — "${result.title}"` : ''} to ${result.x},${result.y}` )
			return

		}

		if ( argv.existsCmd( CMD.RESIZE ) ) {

			const values = argv.getCmdValues( CMD.RESIZE ) || []
			const app    = requireArg( values[0], 'Please specify an application name. Example: window resize Safari 1200 800' )
			const width  = parseSize( values[1], 'width' )
			const height = parseSize( values[2], 'height' )
			const result = await window.resize( app, width, height, titleFlag( argv.getFlagValue( 'title' ) ) )

			if ( io.json ) io.data( result )
			else io.success( `Resized ${result.app}${result.title ? ` — "${result.title}"` : ''} to ${result.width}x${result.height}` )
			return

		}

		if ( argv.existsCmd( CMD.MINIMIZE ) ) {

			const values = argv.getCmdValues( CMD.MINIMIZE ) || []
			const app    = requireArg( values[0], 'Please specify an application name. Example: window minimize Safari' )
			const result = await window.minimize( app, titleFlag( argv.getFlagValue( 'title' ) ) )

			if ( io.json ) io.data( result )
			else io.success( `Minimized ${result.app}${result.title ? ` — "${result.title}"` : ''}` )
			return

		}

		if ( argv.existsCmd( CMD.MAXIMIZE ) ) {

			const values = argv.getCmdValues( CMD.MAXIMIZE ) || []
			const app    = requireArg( values[0], 'Please specify an application name. Example: window maximize Safari' )
			const result = await window.maximize( app, titleFlag( argv.getFlagValue( 'title' ) ) )

			if ( io.json ) io.data( result )
			else io.success( `Maximized ${result.app}${result.title ? ` — "${result.title}"` : ''} to ${formatBounds( result.bounds )}` )
			return

		}

		if ( argv.existsCmd( CMD.TILE ) ) {

			const values  = argv.getCmdValues( CMD.TILE ) || []
			const app     = requireArg( values[0], 'Please specify an application name. Example: window tile Safari left' )
			const modeRaw = requireArg( values[1], 'Please specify a tile mode: left, right, top, bottom or fullscreen.' )
			if ( !TILE_MODES.includes( modeRaw as TileMode ) )
				throw new Error( `Invalid tile mode: ${modeRaw}. Use left, right, top, bottom or fullscreen.` )

			const result = await window.tile( app, modeRaw as TileMode, titleFlag( argv.getFlagValue( 'title' ) ) )

			if ( io.json ) io.data( result )
			else io.success( `Tiled ${result.app}${result.title ? ` — "${result.title}"` : ''} ${result.mode} to ${formatBounds( result.bounds )}` )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	WindowManager,
}

export type {
	ActiveWindow,
	AppWindows,
	TileMode,
	WindowBounds,
	WindowBoundsResult,
	WindowFocusResult,
	WindowInfo,
	WindowMinimizeResult,
	WindowMoveResult,
	WindowResizeResult,
	WindowTargetOptions,
	WindowTileResult,
} from './core'
