import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Desktop } from './core'

export const CMD = {
	CHANGE : 'change',
	REMOVE : 'remove',
	ADD    : 'add',
} as const

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.REMOVE,
				posicional : 'name...',
				desc       : 'Remove Desktop image. Without names, select one interactively.',
			},
			{
				value      : CMD.CHANGE,
				posicional : 'image',
				desc       : 'Change the Desktop image using a path or the name of an image in the desktop pictures directory.',
				flags      : [
					{
						value : '--sys',
						desc  : 'Look up the image name in the system desktop pictures directory.',
					},
				],
			},
			{
				value      : CMD.ADD,
				posicional : 'path',
				desc       : 'Add a Desktop image to the desktop pictures directory.',
				flags      : [
					{
						value : '--dir',
						desc  : 'Add all files from a directory (non-recursive).',
					},
					{
						value : '--sys',
						desc  : 'Use the system desktop pictures directory as the source.',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, getHelp, io,
	} ) => {

		const desk = new Desktop()
		const sys  = argv.existsFlag( 'sys' )

		if ( argv.existsCmd( CMD.REMOVE ) ) {

			const names = argv.getCmdValues( CMD.REMOVE )

			if ( names?.length ) {

				const removed = await desk.deskPicsRemoveArgs( names )

				if ( io.json ) io.data( removed )
				else if ( removed.length ) io.success( [ 'Removed Desktop pictures:', removed.join( ', ' ) ] )
				else io.warn( 'No Desktop pictures found with the provided names.' )

			}
			else {

				const removed = await desk.deskPicsRemove()

				if ( io.json ) io.data( removed )
				else io.success( [ 'Removed Desktop picture:', removed ] )

			}

		}
		else if ( argv.existsCmd( CMD.CHANGE ) ) {

			const image = argv.getCmdValues( CMD.CHANGE )?.[0]

			if ( !image ) throw new Error( 'You need to provide an image path or name' )

			const changed = await desk.deskPicsChange( image, sys )

			if ( io.json ) io.data( changed )
			else io.success( [ 'Changed Desktop picture:', changed ] )

		}
		else if ( argv.existsCmd( CMD.ADD ) ) {

			const path = argv.getCmdValues( CMD.ADD )?.[0]

			if ( !path ) throw new Error( 'You need to provide a file or directory path' )

			if ( argv.existsFlag( 'dir' ) ) {

				const added = await desk.deskPicsAddDir( path, sys )

				if ( io.json ) io.data( added )
				else if ( added.length ) io.success( [ 'Added Desktop pictures:', added.join( ', ' ) ] )
				else io.warn( 'No new Desktop pictures were added.' )

			}
			else {

				const added = await desk.deskPicsAdd( path, sys )

				if ( io.json ) io.data( added )
				else io.success( [ 'Added Desktop picture:', added ] )

			}

		}
		else io.log( getHelp() )

	},
} )

export default cli
export {
	cli,
}
