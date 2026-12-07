import {
	styleText,
	type InspectColor,
} from 'node:util'

import {
	STYLE_BACKGROUND_COLOR,
	STYLE_FOREGROUND_COLOR,
	STYLE_MODIFIER,
	StyleBackgroundColor,
	StyleForegroundColor,
	StyleModifier,
} from './style-props'

export type ColorMode = 'auto' | 'never'

let colorMode: ColorMode = 'auto'

/**
 * Enables or disables ANSI colors globally (`--no-color`, `--json`).
 *
 * @param mode
 */
export const setColorMode = ( mode: ColorMode ) => {

	colorMode = mode

}

/**
 * Whether ANSI colors are currently allowed.
 * `NO_COLOR` (https://no-color.org) always wins.
 */
export const colorsEnabled = ( ) =>
	colorMode !== 'never' && !process.env.NO_COLOR

type StyleFormats = InspectColor | readonly InspectColor[]

const style = ( format: StyleFormats, value: string ) =>
	colorsEnabled() ? styleText( format, value ) : value

export const color = Object.fromEntries(
	[
		...Object.entries( STYLE_FOREGROUND_COLOR ),
		...Object.entries( STYLE_BACKGROUND_COLOR ),
		...Object.entries( STYLE_MODIFIER ),
	]
		.map( ( [ key, value ] ) => [ key, ( v: string ) => style( value as InspectColor, v ) ] ),
) as Record<StyleModifier | StyleBackgroundColor | StyleForegroundColor, ( v: string ) => string>

export const bold = ( v:string ) => color.bold( v )
export const dim = ( v: string ) => color.dim( v )
export const inverse = ( v: string ) => color.inverse( v )
export const italic = ( v: string ) => color.italic( v )
export const underline = ( v: string ) => color.underline( v )

export const helpStyle = {
	desc          : ( v: string ) => dim( v ),
	url           : ( v: string ) => color.magenta( italic( underline( v ) ) ),
	title         : ( v: string ) => bold( inverse( ' ' + v + ' ' ) ),
	sectionTitle  : ( v: string ) => bold( v ),
	example       : ( v: string ) => color.cyan( v ),
	cmd           : ( v: string ) => color.green( v ),
	cmdPositional : ( v: string ) => color.green( dim( `<${v}>` ) ),
	flag          : ( v: string ) => color.yellow( v ),
	bin           : ( v: string ) => color.cyan( v ),
}

export type Msg = string | [string, string]

export const ICON = {
	SUCCESS  : '✔️',
	ERROR    : 'ｘ',
	WARN     : '⚠️',
	INFO     : 'ℹ',
	LI       : '•',
	ARROW    : '→',
	STAR     : '★',
	CHECKBOX : '☑',
}

export const customStyle = ( i:string, v: Msg ) => v instanceof Array
	? `${bold( i )} ${bold( v[0] )} ${dim( v[1] )}`
	: `${bold( i )} ${dim( v )}`

export const successStyle = ( v:Msg ) => color.green( customStyle( ICON.SUCCESS, v ) )
export const errorStyle = ( v:Msg ) => color.red( customStyle( ICON.ERROR, v ) )
export const warnStyle = ( v:Msg ) => color.yellow( customStyle( ICON.WARN, v ) )
export const infoStyle = ( v:Msg ) => customStyle( ICON.INFO, v )
export const liStyle = ( v:Msg ) => customStyle( ICON.LI, v )

