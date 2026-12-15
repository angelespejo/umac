import {
	bold,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Image,
	MIN_MACOS_VERSION,
	OUTPUT_SUFFIX,
} from './core'

export const CMD = { REMOVE_BG: 'remove-bg' } as const

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.REMOVE_BG,
				posicional : 'input [output]',
				desc       : `Remove the background of an image and save it as a transparent PNG (macOS ${MIN_MACOS_VERSION}+)`,
				flags      : [
					{
						value : '-o, --output <path>',
						desc  : `Output PNG path. Defaults to <name>${OUTPUT_SUFFIX}.png next to the input image`,
					},
				],
				examples : [
					{
						value : '$0 remove-bg image.jpg',
						desc  : `Save as image${OUTPUT_SUFFIX}.png next to the original`,
					},
					{
						value : '$0 remove-bg image.jpg result.png',
						desc  : 'Save to a custom path',
					},
					{
						value : '$0 remove-bg image.jpg -o result.png',
						desc  : 'Save to a custom path using the output flag',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		if ( !argv.existsCmd( CMD.REMOVE_BG ) ) return

		const values = argv.getCmdValues( CMD.REMOVE_BG ) || []
		const input  = values[0]

		if ( !input )
			throw new Error( `Please specify an input image. Example: umac image ${CMD.REMOVE_BG} image.jpg` )

		const output = argv.getFlagValue( 'output' ) || argv.getFlagValue( 'o' ) || values[1]
		const result = await new Image().removeBackground( input, output )

		if ( io.json ) io.data( result )
		else io.success( `Background removed: ${bold( result.output )}` )

	},
} )

export default cli

export {
	cli,
	Image,
	MIN_MACOS_VERSION,
	OUTPUT_SUFFIX,
}
export type {
	RemoveBackgroundResult,
} from './core'
