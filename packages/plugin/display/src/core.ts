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

export class Display {

	brightness = new Brightness()
	keyboard = new KeyboardBacklight()

	/**
	 * Lists displays and backlit keyboards.
	 *
	 * @returns {Promise<DisplayInventory>} Inventory of displays and keyboards.
	 */
	async list(): Promise<DisplayInventory> {

		return runAction<DisplayInventory>( 'list' )

	}

}
