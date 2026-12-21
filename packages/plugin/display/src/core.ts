import {
	createScheduleAgent,
	parseTime,
	removeScheduleAgent,
	userAgentsDir,
} from '@umac-js/utils'
import { run }        from '@umac-js/utils'
import {
	readdir, readFile,
}      from 'node:fs/promises'
import {
	mkdtemp, rm, writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join }   from 'node:path'

import {
	parseJxaError,
	runDisplayJxa,
} from './jxa'
import { DISPLAY_SCRIPT } from './scripts'

export {
	parseJxaError,
}

export type DisplayInfo = {
	index        : number
	id           : number | null
	name         : string | null
	main         : boolean
	width        : number
	height       : number
	controllable : boolean
	brightness   : number | null
	percent      : number | null
}

export type KeyboardBacklightInfo = {
	id             : number
	brightness     : number
	percent        : number
	autoBrightness : boolean
}

export type DisplayInventory = {
	displays  : DisplayInfo[]
	keyboards : KeyboardBacklightInfo[]
}

export type BrightnessInfo = {
	display    : DisplayInfo
	brightness : number
	percent    : number
}

export type NightShiftInfo = {
	strengthPercent : number | null
}

const round2 = ( value: number ): number => Math.round( value * 100 ) / 100

const validatePercent = ( value: number, name = 'Brightness' ): number => {

	if ( typeof value !== 'number' || !Number.isFinite( value ) || value < 0 || value > 100 )
		throw new Error( `${name} must be a number between 0 and 100.` )

	return round2( value )

}

const validateDisplayIndex = ( index?: number ): number | undefined => {

	if ( index === undefined ) return undefined
	if ( !Number.isInteger( index ) || index < 0 )
		throw new Error( 'Display index must be a non-negative integer.' )

	return index

}

const validateKeyboardId = ( id?: number ): number | undefined => {

	if ( id === undefined ) return undefined
	if ( !Number.isInteger( id ) || id < 0 )
		throw new Error( 'Keyboard ID must be a non-negative integer.' )

	return id

}

const runAction = async <T>( action: string, options: Record<string, unknown> = {} ): Promise<T> =>
	runDisplayJxa<T>( DISPLAY_SCRIPT, [ action, JSON.stringify( options ) ] )

export class Brightness {

	/**
	 * Gets the current brightness of a display.
	 *
	 * @param   {number}                  [display] - Display index (defaults to main display).
	 * @returns {Promise<BrightnessInfo>}           Brightness information.
	 */
	async get( display?: number ): Promise<BrightnessInfo> {

		return runAction<BrightnessInfo>( 'brightness:get', { display: validateDisplayIndex( display ) } )

	}

	/**
	 * Sets the brightness of a display as a percentage (0-100).
	 *
	 * @param   {number}                  percent   - Brightness percentage.
	 * @param   {number}                  [display] - Display index (defaults to main display).
	 * @returns {Promise<BrightnessInfo>}           Updated brightness information.
	 */
	async set( percent: number, display?: number ): Promise<BrightnessInfo> {

		return runAction<BrightnessInfo>( 'brightness:set', {
			display : validateDisplayIndex( display ),
			value   : validatePercent( percent ) / 100,
		} )

	}

	/**
	 * Increases the brightness by a number of percentage points.
	 *
	 * @param   {number}                  [step]    - Percentage points to increase (default 10).
	 * @param   {number}                  [display] - Display index (defaults to main display).
	 * @returns {Promise<BrightnessInfo>}           Updated brightness information.
	 */
	async increase( step = 10, display?: number ): Promise<BrightnessInfo> {

		if ( !Number.isFinite( step ) || step < 0 ) throw new Error( 'Step must be a non-negative number.' )

		return runAction<BrightnessInfo>( 'brightness:increase', {
			display : validateDisplayIndex( display ),
			step,
		} )

	}

	/**
	 * Decreases the brightness by a number of percentage points.
	 *
	 * @param   {number}                  [step]    - Percentage points to decrease (default 10).
	 * @param   {number}                  [display] - Display index (defaults to main display).
	 * @returns {Promise<BrightnessInfo>}           Updated brightness information.
	 */
	async decrease( step = 10, display?: number ): Promise<BrightnessInfo> {

		if ( !Number.isFinite( step ) || step < 0 ) throw new Error( 'Step must be a non-negative number.' )

		return runAction<BrightnessInfo>( 'brightness:decrease', {
			display : validateDisplayIndex( display ),
			step,
		} )

	}

}

export class KeyboardBacklight {

	/**
	 * Gets the keyboard backlight state.
	 *
	 * @param   {number}                         [id] - Keyboard ID (defaults to the first keyboard).
	 * @returns {Promise<KeyboardBacklightInfo>}      Keyboard backlight information.
	 */
	async get( id?: number ): Promise<KeyboardBacklightInfo> {

		const result = await runAction<{ keyboard: KeyboardBacklightInfo }>( 'keyboard:get', { id: validateKeyboardId( id ) } )

		return result.keyboard

	}

	/**
	 * Sets the keyboard backlight brightness as a percentage (0-100).
	 *
	 * @param   {number}                           percent - Brightness percentage.
	 * @param   {number}                           [id]    - Keyboard ID (defaults to all keyboards).
	 * @returns {Promise<KeyboardBacklightInfo[]>}         Updated keyboards.
	 */
	async set( percent: number, id?: number ): Promise<KeyboardBacklightInfo[]> {

		const result = await runAction<{ keyboards: KeyboardBacklightInfo[] }>( 'keyboard:set', {
			id    : validateKeyboardId( id ),
			value : validatePercent( percent, 'Keyboard brightness' ) / 100,
		} )

		return result.keyboards

	}

	/**
	 * Turns the keyboard backlight off.
	 *
	 * @param   {number}                           [id] - Keyboard ID.
	 * @returns {Promise<KeyboardBacklightInfo[]>}      Updated keyboards.
	 */
	async off( id?: number ): Promise<KeyboardBacklightInfo[]> {

		return this.set( 0, id )

	}

	/**
	 * Sets the keyboard backlight to maximum brightness.
	 *
	 * @param   {number}                           [id] - Keyboard ID.
	 * @returns {Promise<KeyboardBacklightInfo[]>}      Updated keyboards.
	 */
	async on( id?: number ): Promise<KeyboardBacklightInfo[]> {

		return this.set( 100, id )

	}

	/**
	 * Enables or disables automatic keyboard backlight brightness.
	 *
	 * @param   {boolean}                          enabled - Automatic brightness state.
	 * @param   {number}                           [id]    - Keyboard ID (defaults to all keyboards).
	 * @returns {Promise<KeyboardBacklightInfo[]>}         Updated keyboards.
	 */
	async setAuto( enabled: boolean, id?: number ): Promise<KeyboardBacklightInfo[]> {

		const result = await runAction<{ keyboards: KeyboardBacklightInfo[] }>( 'keyboard:auto', {
			id      : validateKeyboardId( id ),
			enabled : Boolean( enabled ),
		} )

		return result.keyboards

	}

}

export class NightShift {

	/**
	 * Reads the Night Shift strength.
	 *
	 * @returns {Promise<NightShiftInfo>} Night Shift state.
	 */
	async get(): Promise<NightShiftInfo> {

		return runAction<NightShiftInfo>( 'nightshift:get' )

	}

	/**
	 * Enables or disables Night Shift and/or sets its strength.
	 *
	 * @param   {object}                  options           - Night Shift options.
	 * @param   {boolean}                 [options.enabled] - Enable or disable.
	 * @param   {number}                  [options.percent] - Warmth percentage (0-100).
	 * @returns {Promise<NightShiftInfo>}                   Updated state.
	 */
	async set( options: {
		enabled? : boolean
		percent? : number
	} ): Promise<NightShiftInfo> {

		const payload: Record<string, unknown> = {}
		if ( options.enabled !== undefined ) payload.enabled = Boolean( options.enabled )
		if ( options.percent !== undefined ) payload.strength = validatePercent( options.percent ) / 100
		return runAction<NightShiftInfo>( 'nightshift:set', payload )

	}

}

export class TrueTone {

	/**
	 * Enables or disables True Tone.
	 *
	 * @param   {boolean}                                       enabled - Desired state.
	 * @returns {Promise<{enabled: boolean, applied: boolean}>}         Result.
	 */
	async set( enabled: boolean ) {

		return runAction<{
			enabled : boolean
			applied : boolean
		}>( 'truetone:set', { enabled } )

	}

}

export class DisplayArrange {

	async #runSwift( code: string, args: string[] ): Promise<string> {

		const dir  = await mkdtemp( join( tmpdir(), 'umac-display-' ) )
		const file = join( dir, 'main.swift' )

		try {

			await writeFile( file, code, 'utf8' )
			const result = await run( 'swift', [ file, ...args ], { timeout: 60_000 } )
			if ( result.failed ) throw new Error( result.stderr.trim() || result.stdout.trim() || 'Could not arrange displays.' )
			return result.stdout.trim()

		}
		finally {

			await rm( dir, {
				recursive : true,
				force     : true,
			} )

		}

	}

	async list(): Promise<{
		displays : {
			index  : number
			id     : number
			x      : number
			y      : number
			width  : number
			height : number
			main   : boolean
		}[]
	}> {

		const code = `import CoreGraphics
import Foundation
var count: UInt32 = 0
CGGetOnlineDisplayList(0, nil, &count)
var ids = [CGDirectDisplayID](repeating: 0, count: Int(count))
CGGetOnlineDisplayList(count, &ids, &count)
let main = CGMainDisplayID()
var out: [[String: Any]] = []
for (index, id) in ids.enumerated() {
	let bounds = CGDisplayBounds(id)
	out.append([
		"index": index,
		"id": Int(id),
		"x": Int(bounds.origin.x),
		"y": Int(bounds.origin.y),
		"width": Int(bounds.width),
		"height": Int(bounds.height),
		"main": id == main
	])
}
let data = try! JSONSerialization.data(withJSONObject: ["displays": out], options: [])
print(String(data: data, encoding: .utf8)!)`
		const raw = await this.#runSwift( code, [] )
		return JSON.parse( raw )

	}

	async set( placements: {
		index   : number
		x       : number
		y       : number
		width?  : number
		height? : number
	}[] ): Promise<{
		displays : {
			index  : number
			id     : number
			x      : number
			y      : number
			width  : number
			height : number
			main   : boolean
		}[]
	}> {

		const code = `import CoreGraphics
import Foundation
let args = Array(CommandLine.arguments.dropFirst())
var count: UInt32 = 0
CGGetOnlineDisplayList(0, nil, &count)
var ids = [CGDirectDisplayID](repeating: 0, count: Int(count))
CGGetOnlineDisplayList(count, &ids, &count)
var placements: [Int: (Int, Int)] = [:]
for arg in args {
	let parts = arg.split(separator: ":")
	if parts.count != 2 { continue }
	let index = Int(parts[0]) ?? -1
	let coords = parts[1].split(separator: ",")
	if coords.count != 2 { continue }
	placements[index] = (Int(coords[0]) ?? 0, Int(coords[1]) ?? 0)
}
var config: CGDisplayConfigRef?
let begin = CGBeginDisplayConfiguration(&config)
if begin != .success { fputs("Could not begin display configuration\\n", stderr); exit(1) }
for (index, id) in ids.enumerated() {
	if let (x, y) = placements[index] {
		let err = CGConfigureDisplayOrigin(config, id, Int32(x), Int32(y))
		if err != .success { fputs("Could not place display \\(index)\\n", stderr); exit(1) }
	}
}
let done = CGCompleteDisplayConfiguration(config, .forSession)
if done != .success { fputs("Could not apply display configuration\\n", stderr); exit(1) }
let main = CGMainDisplayID()
var out: [[String: Any]] = []
for (index, id) in ids.enumerated() {
	let bounds = CGDisplayBounds(id)
	out.append([
		"index": index,
		"id": Int(id),
		"x": Int(bounds.origin.x),
		"y": Int(bounds.origin.y),
		"width": Int(bounds.width),
		"height": Int(bounds.height),
		"main": id == main
	])
}
let data = try! JSONSerialization.data(withJSONObject: ["displays": out], options: [])
print(String(data: data, encoding: .utf8)!)`
		const raw = await this.#runSwift( code, placements.map( item => `${item.index}:${item.x},${item.y}` ) )
		return JSON.parse( raw )

	}

}

export class DisplaySchedule {

	prefix = 'display.schedule.'

	async set( time: string, percent: number, label = 'default' ) {

		const parsed     = parseTime( time )
		const cleanLabel = label.replace( /[^a-zA-Z0-9_-]/g, '-' )
		const result     = await createScheduleAgent( {
			label : `display.schedule.${cleanLabel}`,
			args  : [
				'display',
				'brightness',
				String( validatePercent( percent ) ),
			],
			intervals : [
				{
					Hour   : parsed.hour,
					Minute : parsed.minute,
				},
			],
		} )
		return {
			...result,
			time    : time,
			percent : validatePercent( percent ),
			label   : cleanLabel,
		}

	}

	async remove( label = 'default' ) {

		const cleanLabel = label.replace( /[^a-zA-Z0-9_-]/g, '-' )
		return await removeScheduleAgent( `display.schedule.${cleanLabel}` )

	}

	async list(): Promise<{
		label    : string
		time?    : string
		percent? : number
		path     : string
	}[]> {

		const dir   = userAgentsDir()
		const files = await readdir( dir ).catch( () => [] )
		const out: {
			label    : string
			time?    : string
			percent? : number
			path     : string
		}[] = []

		for ( const file of files ) {

			if ( !file.startsWith( 'com.umac.display.schedule.' ) || !file.endsWith( '.plist' ) ) continue
			const path    = join( dir, file )
			const content = await readFile( path, 'utf8' )
			const label   = file.replace( /^com\.umac\.display\.schedule\./, '' ).replace( /\.plist$/, '' )
			const hour    = Number( content.match( /<key>Hour<\/key>\s*<integer>(\d+)<\/integer>/ )?.[1] )
			const minute  = Number( content.match( /<key>Minute<\/key>\s*<integer>(\d+)<\/integer>/ )?.[1] )
			const percent = Number( content.match( /<string>brightness<\/string>\s*<string>(\d+(?:\.\d+)?)<\/string>/ )?.[1] )
			out.push( {
				label,
				time : Number.isFinite( hour ) && Number.isFinite( minute )
					? `${String( hour ).padStart( 2, '0' )}:${String( minute ).padStart( 2, '0' )}`
					: undefined,
				percent : Number.isFinite( percent ) ? percent : undefined,
				path,
			} )

		}

		return out

	}

}

export class Display {

	brightness = new Brightness()
	keyboard = new KeyboardBacklight()
	nightShift = new NightShift()
	trueTone = new TrueTone()
	arrange = new DisplayArrange()
	schedule = new DisplaySchedule()

	/**
	 * Lists displays and backlit keyboards.
	 *
	 * @returns {Promise<DisplayInventory>} Inventory of displays and keyboards.
	 */
	async list(): Promise<DisplayInventory> {

		return runAction<DisplayInventory>( 'list' )

	}

}
