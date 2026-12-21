import {
	bold,
	color,
	infoStyle,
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
	COLOR_ID,
	ColorId,
} from './core/color'
import { Appearance } from './core/main'

export {
	Appearance,
}
const {
	MULTIPLE: _, ...COLOR_ACCEPTED
} = COLOR_ID
const COLORS    = Object.values( COLOR_ACCEPTED )
const flagColor = [
	...( COLORS.map( d => ( {
		value : `--${d}`,
		desc  : `Set color to ${bold( d )}`,
	} ) ) ),
	{
		value : '--reload, -r',
		desc  : 'Reload Finder after command. Useful if changes are not displayed. Default: false',
	},
]

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value : 'dark-mode',
				desc  : 'Dark mode utilities. toggle, set, get and schedule...',
				flags : [
					{
						value : '--toggle',
						desc  : 'Toggle dark mode',
					},
					{
						value : '--enable',
						desc  : 'Enable dark mode',
					},
					{
						value : '--disable',
						desc  : 'Disable dark mode',
					},
					{
						value : '--from <HH:MM>',
						desc  : 'Schedule dark mode start time (use with --to)',
					},
					{
						value : '--to <HH:MM>',
						desc  : 'Schedule dark mode end time',
					},
					{
						value : '--unschedule',
						desc  : 'Remove the dark mode schedule',
					},
					{
						value : '--status',
						desc  : 'Show dark mode and schedule status',
					},
				],
				examples : [
					{
						value : '$0 dark-mode --from 22:00 --to 07:00',
						desc  : 'Enable dark mode from 22:00 to 07:00',
					},
					{
						value : '$0 dark-mode --unschedule',
						desc  : 'Remove the dark mode schedule',
					},
				],
			},
			{
				value      : 'wallpaper',
				posicional : '[path|dynamic|list|current]',
				desc       : 'Show, set or list wallpapers (including dynamic wallpapers)',
				examples   : [
					{
						value : '$0 wallpaper dynamic',
						desc  : 'Set a dynamic macOS wallpaper',
					},
					{
						value : '$0 wallpaper list',
						desc  : 'List available system wallpapers',
					},
				],
			},
			{
				value : 'color',
				desc  : 'Color utilities. Like accent, highlight...',
				cmds  : [
					{
						value : 'accent',
						desc  : 'Accent color utils',
						flags : flagColor,
					},
					{
						value : 'highlight',
						desc  : 'Highlight color utils',
						flags : flagColor,
					},
				],
				flags : flagColor,
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const theme = new Appearance( )

		if ( argv.existsCmd( 'dark-mode' ) ) {

			if ( argv.existsFlag( 'unschedule' ) ) {

				const result = await theme.schedule.remove()
				if ( io.json ) io.data( result )
				else io.success( 'Dark mode schedule removed' )

			}
			else if ( argv.existsFlag( 'from' ) || argv.existsFlag( 'to' ) ) {

				const from = argv.value( 'from' )
				const to   = argv.value( 'to' )
				if ( !from || !to ) throw new Error( 'Both --from and --to are required. Example: appearance dark-mode --from 22:00 --to 07:00' )
				const [ start ] = from.split( '=' )
				const [ end ]   = to.split( '=' )
				const result    = await theme.schedule.set( start, end )
				if ( io.json ) io.data( result )
				else io.success( `Dark mode scheduled from ${result.start} to ${result.end}` )

			}
			else {

				const toggle  = argv.existsFlag( 'toggle' )
				const enable  = argv.existsFlag( 'enable' )
				const disable = argv.existsFlag( 'disable' )

				if ( toggle ) await theme.darkmode.toggle()
				else if ( enable ) await theme.darkmode.enable()
				else if ( disable ) await theme.darkmode.disable()

				const status   = await theme.darkmode.getStatus()
				const schedule = theme.schedule.status()

				if ( io.json ) io.data( {
					darkMode : status,
					schedule,
				} )
				else {

					io.log( infoStyle( [ `Dark Mode:`, `${status ? underline( 'enabled' ) : underline( 'disabled' )}` ] ) )
					if ( schedule.enabled ) io.log( infoStyle( [ 'Schedule:', 'enabled' ] ) )

				}

			}

		}
		else if ( argv.existsCmd( 'wallpaper' ) ) {

			const value = argv.getPositionalAfter( 'wallpaper' )
			if ( !value || value === 'current' ) {

				const result = await theme.wallpaper.current()
				if ( io.json ) io.data( result )
				else io.log( infoStyle( [ 'Wallpaper:', result.wallpaper || '(unknown)' ] ) )

			}
			else if ( value === 'list' ) {

				const list = await theme.wallpaper.list()
				if ( io.json ) io.data( list )
				else list.forEach( item => io.out( item ) )

			}
			else {

				const result = value === 'dynamic'
					? await theme.wallpaper.setDynamic()
					: await theme.wallpaper.set( value )
				if ( io.json ) io.data( result )
				else io.success( `Wallpaper set to ${result.wallpaper}` )

			}

		}
		else if ( argv.existsCmd( 'color' ) ) {

			const accent                                              = await theme.color.getAccent()
			const highlight                                           = await theme.color.getHighlight()
			const coloredFn: Record<ColorId, ( v: string ) => string> = {
				[theme.color.COLOR_ID.RED]      : color.red,
				[theme.color.COLOR_ID.ORANGE]   : color.redBright,
				[theme.color.COLOR_ID.YELLOW]   : color.yellow,
				[theme.color.COLOR_ID.GREEN]    : color.green,
				[theme.color.COLOR_ID.BLUE]     : color.blue,
				[theme.color.COLOR_ID.PURPLE]   : color.magenta,
				[theme.color.COLOR_ID.PINK]     : color.magentaBright,
				[theme.color.COLOR_ID.GRAY]     : color.gray,
				[theme.color.COLOR_ID.MULTIPLE] : color.white, // O algún color por defecto
			} as const
			const colored                                             = ( v:ColorId ) => coloredFn[v]( v )

			const flagColor = COLORS.filter( key => argv.existsFlag( key ) )?.[0]
			if ( argv.existsCmd( 'accent' ) ) await theme.color.setAccentColor( flagColor )
			else if ( argv.existsCmd( 'highlight' ) ) await theme.color.setHighlightColor( flagColor )

			if ( argv.existsFlag( 'reload' ) || argv.existsFlag( 'r' ) ) await theme.reloadFinder()

			if ( io.json ) io.data( {
				accent,
				highlight,
			} )
			else {

				io.log( infoStyle( [ `Color Accent:`, colored( accent ) ] ) )
				io.log( infoStyle( [ `Color Highlight:`, colored( highlight ) ] ) )

			}

		}

	},
} )

export default cli
export {
	cli,
}
