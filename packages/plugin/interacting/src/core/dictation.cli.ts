import { infoStyle } from '@umac-js/utils'

import { CliCore }   from './_shared'
import { Dictation } from './dictation'

const dictation = new Dictation()

export const cliDictation: CliCore = {
	cmd : {
		value : 'dictation',
		desc  : 'Check, enable or trigger macOS dictation',
		flags : [
			{
				value : '--status',
				desc  : 'Show dictation preferences (default)',
			},
			{
				value : '--enable',
				desc  : 'Enable dictation preference',
			},
			{
				value : '--disable',
				desc  : 'Disable dictation preference',
			},
			{
				value : '--start',
				desc  : 'Trigger the dictation shortcut (double-tap Fn/Globe)',
			},
			{
				value : '--stop',
				desc  : 'Send Escape to stop dictation',
			},
		],
		examples : [
			{
				value : '$0 dictation --status',
				desc  : 'Show dictation status',
			},
			{
				value : '$0 dictation --start',
				desc  : 'Start listening with the macOS dictation shortcut',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		if ( argv.existsFlag( 'enable' ) || argv.existsFlag( 'disable' ) ) {

			const result = await dictation.setEnabled( argv.existsFlag( 'enable' ) )
			if ( io.json ) io.data( result )
			else io.log( infoStyle( [ 'Dictation:', result.enabled ? 'enabled' : 'disabled' ] ) )
			return

		}

		if ( argv.existsFlag( 'start' ) ) {

			const result = await dictation.start()
			if ( io.json ) io.data( result )
			else io.log( infoStyle( [ 'Dictation:', 'shortcut sent' ] ) )
			return

		}

		if ( argv.existsFlag( 'stop' ) ) {

			const result = await dictation.stop()
			if ( io.json ) io.data( result )
			else io.log( infoStyle( [ 'Dictation:', 'stop sent' ] ) )
			return

		}

		const status = await dictation.status()
		if ( io.json ) io.data( status )
		else io.log( infoStyle( [ 'Dictation:', status.enabled ? 'enabled' : 'disabled' ] ) )

	},
}
