import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Bluetooth,
	type BluetoothDevice,
	type BluetoothStatus,
} from './core'

export const CMD = {
	STATUS     : 'status',
	LIST       : 'list',
	ON         : 'on',
	OFF        : 'off',
	CONNECT    : 'connect',
	DISCONNECT : 'disconnect',
} as const

const formatDevice = ( device: BluetoothDevice ): string => {

	const details = [
		device.address,
		device.type,
		device.battery !== null ? `${device.battery}%` : null,
		device.rssi !== null ? `rssi ${device.rssi}` : null,
	].filter( Boolean )

	return `  - ${device.name}${details.length ? ` (${details.join( ', ' )})` : ''}`

}

const formatStatus = ( status: BluetoothStatus ): string => {

	const lines = [
		`Bluetooth: ${status.powered === null ? 'unknown' : status.powered ? 'on' : 'off'}`,
		`Address: ${status.controller.address ?? 'unknown'}`,
		`Chipset: ${status.controller.chipset ?? 'unknown'}`,
		`Connected devices (${status.connected.length}):`,
	]

	if ( !status.connected.length ) lines.push( '  (none)' )
	for ( const device of status.connected ) lines.push( formatDevice( device ) )

	lines.push( `Paired devices (${status.paired.length}):` )
	if ( !status.paired.length ) lines.push( '  (none)' )
	for ( const device of status.paired ) lines.push( formatDevice( device ) )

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
				value    : CMD.STATUS,
				desc     : 'Show Bluetooth power state and connected devices',
				examples : [
					{
						value : '$0 status',
						desc  : 'Show Bluetooth status',
					},
					{
						value : '$0 status --json',
						desc  : 'Show Bluetooth status as JSON',
					},
				],
			},
			{
				value : CMD.LIST,
				desc  : 'List paired Bluetooth devices',
				flags : [
					{
						value : '--connected',
						desc  : 'Show only currently connected devices',
					},
				],
				examples : [
					{
						value : '$0 list',
						desc  : 'List all paired devices',
					},
					{
						value : '$0 list --connected',
						desc  : 'List connected devices only',
					},
				],
			},
			{
				value    : CMD.ON,
				desc     : 'Turn Bluetooth on',
				examples : [
					{
						value : '$0 on',
						desc  : 'Power on Bluetooth',
					},
				],
			},
			{
				value    : CMD.OFF,
				desc     : 'Turn Bluetooth off',
				examples : [
					{
						value : '$0 off',
						desc  : 'Power off Bluetooth',
					},
				],
			},
			{
				value      : CMD.CONNECT,
				posicional : '<name|address>',
				desc       : 'Connect a Bluetooth device using blueutil',
				examples   : [
					{
						value : '$0 connect "AirPods Pro"',
						desc  : 'Connect by device name',
					},
					{
						value : '$0 connect AA:BB:CC:DD:EE:FF',
						desc  : 'Connect by MAC address',
					},
				],
			},
			{
				value      : CMD.DISCONNECT,
				posicional : '<name|address>',
				desc       : 'Disconnect a Bluetooth device using blueutil',
				examples   : [
					{
						value : '$0 disconnect "AirPods Pro"',
						desc  : 'Disconnect by device name',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const bluetooth = new Bluetooth()

		if ( argv.existsCmd( CMD.STATUS ) ) {

			const result = await bluetooth.status()
			if ( io.json ) io.data( result )
			else io.out( formatStatus( result ) )
			return

		}

		if ( argv.existsCmd( CMD.LIST ) ) {

			const result = await bluetooth.list( argv.existsFlag( 'connected' ) )
			if ( io.json ) io.data( result )
			else {

				io.out( `Bluetooth: ${result.powered === null ? 'unknown' : result.powered ? 'on' : 'off'}` )
				if ( !result.devices.length ) io.out( 'No devices found.' )
				for ( const device of result.devices ) io.out( `${formatDevice( device )}${device.connected ? ' [connected]' : ''}` )

			}
			return

		}

		if ( argv.existsCmd( CMD.ON ) ) {

			const result = await bluetooth.on()
			if ( io.json ) io.data( result )
			else io.success( `Bluetooth turned on (${result.method})` )
			return

		}

		if ( argv.existsCmd( CMD.OFF ) ) {

			const result = await bluetooth.off()
			if ( io.json ) io.data( result )
			else io.success( `Bluetooth turned off (${result.method})` )
			return

		}

		if ( argv.existsCmd( CMD.CONNECT ) ) {

			const values = argv.getCmdValues( CMD.CONNECT ) || []
			const target = values.join( ' ' ).trim()
			if ( !target ) throw new Error( 'A device name or address is required.' )
			const result = await bluetooth.connect( target )
			if ( io.json ) io.data( result )
			else io.success( `Connected ${result.device ?? result.target} (${result.address})` )
			return

		}

		if ( argv.existsCmd( CMD.DISCONNECT ) ) {

			const values = argv.getCmdValues( CMD.DISCONNECT ) || []
			const target = values.join( ' ' ).trim()
			if ( !target ) throw new Error( 'A device name or address is required.' )
			const result = await bluetooth.disconnect( target )
			if ( io.json ) io.data( result )
			else io.success( `Disconnected ${result.device ?? result.target} (${result.address})` )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
}

export {
	Bluetooth,
	parseBluetoothInfo,
} from './core'

export type {
	BluetoothController,
	BluetoothDevice,
	BluetoothList,
	BluetoothStatus,
	ConnectionResult,
	PowerResult,
} from './core'
