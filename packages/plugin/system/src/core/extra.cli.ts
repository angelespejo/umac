import { infoStyle } from '@umac-js/utils'

import { CliCore } from './_shared'
import {
	KeepAwake,
	Uptime,
} from './extra'

const uptime    = new Uptime()
const keepAwake = new KeepAwake()

export const cliUptime: CliCore = {
	cmd : {
		value    : 'uptime',
		desc     : 'Show system uptime, boot time and load average',
		meta     : { readOnly: true },
		examples : [
			{
				value : '$0 uptime',
				desc  : 'Show how long the system has been running',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const info = await uptime.info()
		if ( io.json || argv.getFlagValue( 'res' ) === 'json' ) io.data( info )
		else {

			io.log( infoStyle( [ 'Uptime:', info.uptime ] ) )
			io.log( infoStyle( [ 'Boot time:', info.bootTime ?? 'unknown' ] ) )
			io.log( infoStyle( [ 'Load average:', info.loadAverage.join( ', ' ) ] ) )

		}

	},
}

export const cliKeepAwake: CliCore = {
	cmd : {
		value : 'keep-awake',
		desc  : 'Prevent the Mac from sleeping using caffeinate',
		flags : [
			{
				value : '--duration, -t <seconds>',
				desc  : 'Keep awake for a number of seconds',
			},
			{
				value : '--pid <pid>',
				desc  : 'Keep awake until the given process exits',
			},
			{
				value : '--display, -d',
				desc  : 'Also keep the display awake',
			},
			{
				value : '--disk, -m',
				desc  : 'Also prevent disk idle sleep',
			},
			{
				value : '--system, -s',
				desc  : 'Prevent system sleep on AC power',
			},
			{
				value : '--background',
				desc  : 'Start in the background and print the PID',
			},
			{
				value : '--status',
				desc  : 'Check whether caffeinate is running',
			},
		],
		examples : [
			{
				value : '$0 keep-awake --duration 3600 --display --background',
				desc  : 'Keep the Mac awake for one hour in the background',
			},
			{
				value : '$0 keep-awake --pid 1234',
				desc  : 'Keep awake until process 1234 exits',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		if ( argv.existsFlag( 'status' ) ) {

			const status = await keepAwake.status()
			if ( io.json ) io.data( status )
			else io.log( infoStyle( [ 'Keep awake:', status.active ? `active (${status.pids.join( ', ' )})` : 'inactive' ] ) )
			return

		}

		const duration = argv.value( 'duration' ) ?? argv.value( 't' )
		const pid      = argv.value( 'pid' )

		const started = keepAwake.start( {
			duration   : duration ? Number( duration ) : undefined,
			pid        : pid ? Number( pid ) : undefined,
			display    : argv.existsFlag( 'display' ) || argv.existsFlag( 'd' ),
			disk       : argv.existsFlag( 'disk' ) || argv.existsFlag( 'm' ),
			system     : argv.existsFlag( 'system' ) || argv.existsFlag( 's' ),
			background : argv.existsFlag( 'background' ),
		} )

		if ( argv.existsFlag( 'background' ) ) {

			if ( io.json ) io.data( {
				pid        : started.pid ?? null,
				args       : started.args,
				background : true,
			} )
			else io.success( `Keep awake started in background (pid ${started.pid})` )
			return

		}

		if ( io.json ) io.data( {
			pid  : started.pid ?? null,
			args : started.args,
		} )
		const code = await started.wait()
		if ( code !== 0 ) throw new Error( `caffeinate exited with code ${code}` )
		io.success( 'Keep awake finished' )

	},
}
