import { infoStyle } from '@umac-js/utils'

import { CliCore } from './_shared'
import { Core }    from './core'
import { Info }    from './info'

export * from './core'

export const CMD = {
	REBOOT   : [ 'reboot' ],
	SHUTDOWN : [ 'shutdown', 'down' ],
	UPDATE   : [ 'update', 'up' ],
	VERSION  : [ 'version' ],
} as const

const sys = new Core()

export const cliUpdate: CliCore = {
	cmd : {
		desc  : 'System updates',
		value : CMD.UPDATE.join( ', ' ),
		flags : [
			{
				value : '--install, -i',
				desc  : 'Install System updates',
			},
			{
				value : '--history',
				desc  : 'Get system updates history',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const install = argv.existsFlag( 'install' ) || argv.existsFlag( 'i' )
		const history = argv.existsFlag( 'history' ) || argv.existsFlag( 'h' )

		if ( history ) {

			const result = await sys.getUpdateHistory( )
			if ( io.json ) io.data( { history: result } )
			else io.out( result )
			return

		}

		const result = install ? await sys.update() : await sys.getUpdate( )
		if ( io.json ) io.data( { output: result } )
		else io.out( result )

	},
}
export const cliShutdown: CliCore = {
	cmd : {
		desc  : 'Close down the system at a given time',
		value : CMD.SHUTDOWN.join( ', ' ),
	},

	fn : async ( { io } ) => {

		const ok = await io.confirm( 'Shut down the system now?' )
		if ( !ok ) return

		await sys.shutdown()

	},
}

export const cliReboot: CliCore = {
	cmd : {
		desc  : 'Reboot system',
		value : CMD.REBOOT.join( ', ' ),
	},
	fn : async ( { io } ) => {

		const ok = await io.confirm( 'Reboot the system now?' )
		if ( !ok ) return

		await sys.reboot()

	},
}

export const cliVersion: CliCore = {
	cmd : {
		desc  : 'Show system version',
		value : CMD.VERSION.join( ', ' ),
	},
	fn : async ( { io } ) => {

		const current = await sys.getVersion()

		if ( io.json ) io.data( { version: current } )
		else io.log( infoStyle( [ 'System Version\n', '\n' + current ] ) )

	},
}

export const cliHardware: CliCore = {
	cmd : {
		desc  : 'Show hardware information',
		value : 'hardware',
		flags : [
			{
				value : '-r, --res',
				desc  : 'Output format: "text" (default) or "json"',
			},
		],
		examples : [
			{
				value : '$0 hardware',
				desc  : 'Show hardware information',
			},
			{
				value : '$0 hardware --res=json',
				desc  : 'Show hardware information as JSON',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const format = ( io.json || argv.getFlagValue( 'res' ) === 'json' ) ? 'json' : 'raw'
		const res    = await new Info().get( [ 'Hardware' ], format )

		if ( format === 'json' ) {

			try {

				io.data( JSON.parse( res ) )

			}
			catch {

				io.data( res )

			}

		}
		else io.out( res )

	},
}

