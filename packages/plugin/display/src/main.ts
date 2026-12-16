import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Brightness,
	Display,
	KeyboardBacklight,
	type DisplayInventory,
} from './core'

export const CMD = {
	BRIGHTNESS : 'brightness',
	KEYBOARD   : 'keyboard',
	LIST       : 'list',
} as const

const parsePercentValue = ( value: string ): number => {

	const raw = value.trim().replace( /%$/, '' )
	const num = Number( raw )

	if ( !Number.isFinite( num ) || num < 0 || num > 100 )
		throw new Error( `Invalid brightness value: ${value}. Use a percentage between 0 and 100.` )

	return num

}

const parseOptionalNumber = ( value: string | undefined, name: string ): number | undefined => {

	if ( value === undefined ) return undefined
	const num = Number( value )

	if ( !Number.isFinite( num ) )
		throw new Error( `Invalid value for ${name}: ${value}` )

	return num

}

const parseStep = ( value: string | undefined ): number => {

	if ( value === undefined ) return 10
	const num = Number( value )

	if ( !Number.isFinite( num ) || num < 0 )
		throw new Error( `Invalid step value: ${value}` )

	return num

}

const parseBoolean = ( value: string | undefined, name: string ): boolean => {

	if ( value === undefined )
		throw new Error( `${name} requires a value: on or off.` )

	const normalized = value.toLowerCase()
	if ( [
		'on',
		'true',
		'1',
		'yes',
	].includes( normalized ) ) return true
	if ( [
		'off',
		'false',
		'0',
		'no',
	].includes( normalized ) ) return false

	throw new Error( `Invalid value for ${name}: ${value}. Use on or off.` )

}

const formatInventory = ( inventory: DisplayInventory ): string => {

	const lines: string[] = [ 'Displays:' ]

	if ( !inventory.displays.length ) lines.push( '  (none)' )
	for ( const display of inventory.displays ) {

		const flags = [
			display.main ? 'main' : null,
			`${display.width}x${display.height}`,
			display.id !== null ? `id ${display.id}` : null,
			display.controllable
				? `brightness ${display.percent}%`
				: 'brightness not controllable',
		].filter( Boolean )
		lines.push( `  - [${display.index}] ${display.name ?? 'Display'} (${flags.join( ', ' )})` )

	}

	lines.push( '', 'Keyboards:' )

	if ( !inventory.keyboards.length ) lines.push( '  (no backlit keyboard detected)' )
	for ( const keyboard of inventory.keyboards ) {

		lines.push( `  - ID ${keyboard.id}: ${keyboard.percent}% (auto: ${keyboard.autoBrightness ? 'on' : 'off'})` )

	}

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
				value      : CMD.BRIGHTNESS,
				posicional : '[value]',
				desc       : 'Get or set the display brightness (0-100)',
				flags      : [
					{
						value : '--up [step]',
						desc  : 'Increase brightness by a number of percentage points (default 10)',
					},
					{
						value : '--down [step]',
						desc  : 'Decrease brightness by a number of percentage points (default 10)',
					},
					{
						value : '--display <index>',
						desc  : 'Display index from "display list" (defaults to the main display)',
					},
				],
				examples : [
					{
						value : '$0 brightness',
						desc  : 'Show the current display brightness',
					},
					{
						value : '$0 brightness 70',
						desc  : 'Set brightness to 70%',
					},
					{
						value : '$0 brightness --up 10',
						desc  : 'Increase brightness by 10 percentage points',
					},
					{
						value : '$0 brightness --down',
						desc  : 'Decrease brightness by 10 percentage points',
					},
					{
						value : '$0 brightness 50 --display 1 --json',
						desc  : 'Set brightness of display 1 and output JSON',
					},
				],
			},
			{
				value      : CMD.KEYBOARD,
				posicional : '[value|on|off]',
				desc       : 'Get or set the keyboard backlight brightness (0-100)',
				flags      : [
					{
						value : '--auto <on|off>',
						desc  : 'Enable or disable automatic keyboard backlight brightness',
					},
					{
						value : '--id <id>',
						desc  : 'Target a specific keyboard ID (defaults to all keyboards when setting)',
					},
				],
				examples : [
					{
						value : '$0 keyboard',
						desc  : 'Show the current keyboard backlight brightness',
					},
					{
						value : '$0 keyboard 50',
						desc  : 'Set keyboard backlight to 50%',
					},
					{
						value : '$0 keyboard off',
						desc  : 'Turn the keyboard backlight off',
					},
					{
						value : '$0 keyboard on',
						desc  : 'Set keyboard backlight to maximum brightness',
					},
					{
						value : '$0 keyboard --auto off',
						desc  : 'Disable automatic keyboard backlight brightness',
					},
				],
			},
			{
				value    : CMD.LIST,
				desc     : 'List displays and backlit keyboards',
				examples : [
					{
						value : '$0 list',
						desc  : 'Show displays and keyboards',
					},
					{
						value : '$0 list --json',
						desc  : 'Show displays and keyboards as JSON',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const display = new Display()

		if ( argv.existsCmd( CMD.LIST ) ) {

			const result = await display.list()

			if ( io.json ) io.data( result )
			else io.out( formatInventory( result ) )
			return

		}

		if ( argv.existsCmd( CMD.BRIGHTNESS ) ) {

			const values       = argv.getCmdValues( CMD.BRIGHTNESS ) || []
			const value        = values[0]
			const displayIndex = parseOptionalNumber( argv.getFlagValue( 'display' ), '--display' )
			const hasUp        = argv.existsFlag( 'up' )
			const hasDown      = argv.existsFlag( 'down' )

			if ( [
				value !== undefined,
				hasUp,
				hasDown,
			].filter( Boolean ).length > 1 )
				throw new Error( 'Specify only one of: brightness value, --up or --down.' )

			let result

			if ( hasUp ) result = await display.brightness.increase( parseStep( argv.getFlagValue( 'up' ) ), displayIndex )
			else if ( hasDown ) result = await display.brightness.decrease( parseStep( argv.getFlagValue( 'down' ) ), displayIndex )
			else if ( value !== undefined ) {

				const percent = value.toLowerCase() === 'max'
					? 100
					: value.toLowerCase() === 'off'
						? 0
						: parsePercentValue( value )
				result        = await display.brightness.set( percent, displayIndex )

			}
			else result = await display.brightness.get( displayIndex )

			if ( io.json ) io.data( result )
			else io.out( `Display ${result.display.index}${result.display.name ? ` (${result.display.name})` : ''}: ${result.percent}%` )

			return

		}

		if ( argv.existsCmd( CMD.KEYBOARD ) ) {

			const values    = argv.getCmdValues( CMD.KEYBOARD ) || []
			const value     = values[0]
			const id        = parseOptionalNumber( argv.getFlagValue( 'id' ), '--id' )
			const hasAuto   = argv.existsFlag( 'auto' )
			const autoValue = argv.getFlagValue( 'auto' )

			if ( hasAuto ) {

				const enabled = parseBoolean( autoValue, '--auto' )
				if ( value !== undefined ) throw new Error( 'Cannot combine a brightness value with --auto.' )
				const updated = await display.keyboard.setAuto( enabled, id )

				if ( io.json ) io.data( {
					enabled,
					keyboards : updated,
				} )
				else io.success( `Keyboard auto brightness ${enabled ? 'enabled' : 'disabled'}` )
				return

			}

			if ( value !== undefined ) {

				const percent = value.toLowerCase() === 'on'
					? 100
					: value.toLowerCase() === 'off'
						? 0
						: parsePercentValue( value )
				const updated = await display.keyboard.set( percent, id )

				if ( io.json ) io.data( updated )
				else io.success( `Keyboard backlight set to ${updated[0]?.percent ?? percent}% (${updated.length} keyboard(s))` )
				return

			}

			const info = await display.keyboard.get( id )

			if ( io.json ) io.data( info )
			else io.out( `Keyboard ${info.id}: ${info.percent}% (auto: ${info.autoBrightness ? 'on' : 'off'})` )

			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	Brightness,
	cli,
	Display,
	KeyboardBacklight,
}

export type {
	BrightnessInfo,
	DisplayInfo,
	DisplayInventory,
	KeyboardBacklightInfo,
} from './core'
