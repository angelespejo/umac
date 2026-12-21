import {
	commandExists,
	run,
} from '@umac-js/utils'

export type BluetoothDevice = {
	name         : string
	address      : string | null
	connected    : boolean
	paired       : boolean
	type         : string | null
	manufacturer : string | null
	battery      : number | null
	rssi         : number | null
}

export type BluetoothController = {
	address         : string | null
	name            : string | null
	powered         : boolean | null
	discoverable    : boolean | null
	chipset         : string | null
	firmwareVersion : string | null
}

export type BluetoothStatus = {
	powered    : boolean | null
	controller : BluetoothController
	connected  : BluetoothDevice[]
	paired     : BluetoothDevice[]
}

export type BluetoothList = {
	powered    : boolean | null
	controller : BluetoothController
	devices    : BluetoothDevice[]
}

export type PowerResult = {
	powered : boolean
	method  : 'IOBluetooth' | 'blueutil'
}

export type ConnectionResult = {
	target    : string
	address   : string
	device    : string | null
	connected : boolean
}

const POWER_SCRIPT = `
ObjC.import('IOBluetooth')
function run( argv ) {
	var action = argv[0]
	ObjC.bindFunction( 'IOBluetoothPreferenceGetControllerPowerState', [ 'int', [] ] )
	ObjC.bindFunction( 'IOBluetoothPreferenceSetControllerPowerState', [ 'void', [ 'int' ] ] )
	if ( action === 'get' ) return String( $.IOBluetoothPreferenceGetControllerPowerState() )
	var value = action === 'on' ? 1 : 0
	$.IOBluetoothPreferenceSetControllerPowerState( value )
	return String( $.IOBluetoothPreferenceGetControllerPowerState() )
}
`

const isRecord = ( value: unknown ): value is Record<string, unknown> => Boolean( value ) && typeof value === 'object' && !Array.isArray( value )

const asString = ( value: unknown ): string | null => {

	if ( typeof value === 'string' && value.trim() ) return value.trim()
	if ( typeof value === 'number' && Number.isFinite( value ) ) return String( value )
	return null

}

const pickString = ( record: Record<string, unknown>, keys: string[] ): string | null => {

	for ( const key of keys ) {

		const value = asString( record[key] )
		if ( value ) return value

	}

	return null

}

const parsePowerAttr = ( value: unknown ): boolean | null => {

	if ( typeof value === 'boolean' ) return value
	if ( typeof value === 'number' ) {

		if ( value === 1 ) return true
		if ( value === 0 ) return false
		return null

	}

	if ( typeof value !== 'string' ) return null
	const normalized = value.trim().toLowerCase()
	if ( [
		'attrib_on',
		'on',
		'yes',
		'true',
		'1',
		'enabled',
	].includes( normalized ) ) return true
	if ( [
		'attrib_off',
		'off',
		'no',
		'false',
		'0',
		'disabled',
	].includes( normalized ) ) return false
	return null

}

const parseNumber = ( value: unknown ): number | null => {

	if ( typeof value === 'number' ) return Number.isFinite( value ) ? value : null
	if ( typeof value !== 'string' ) return null
	const trimmed = value.trim()
	if ( !trimmed ) return null
	const numeric = Number( trimmed.replace( /%$/, '' ) )
	return Number.isFinite( numeric ) ? numeric : null

}

const parseBattery = ( value: unknown ): number | null => {

	const numeric = parseNumber( value )
	if ( numeric === null ) return null
	const percent = typeof value === 'string' && !value.includes( '%' ) && numeric > 0 && numeric <= 1
		? numeric * 100
		: numeric > 0 && numeric <= 1 && typeof value === 'number'
			? numeric * 100
			: numeric
	return Math.round( Math.min( 100, Math.max( 0, percent ) ) )

}

const parseDeviceMeta = (
	name: string,
	meta: Record<string, unknown>,
	fallbackConnected: boolean,
): BluetoothDevice => {

	const address = pickString( meta, [
		'device_address',
		'device_mac',
		'device_macAddress',
		'address',
	] )

	const connected    = parsePowerAttr( meta.device_connected ) ?? fallbackConnected
	const batteryValue = meta.device_batteryLevelMain
		?? meta.device_batteryLevel
		?? meta.device_batteryPercent
		?? meta.device_battery

	return {
		name,
		address,
		connected,
		paired : true,
		type   : pickString( meta, [
			'device_minorType',
			'device_type',
			'device_majorType',
		] ),
		manufacturer : pickString( meta, [
			'device_manufacturer',
			'device_vendor',
			'manufacturer',
		] ),
		battery : parseBattery( batteryValue ),
		rssi    : parseNumber( meta.device_rssi ?? meta.device_RSSI ?? meta.rssi ),
	}

}

const parseDeviceSection = (
	section: unknown,
	fallbackConnected: boolean,
): BluetoothDevice[] => {

	if ( !Array.isArray( section ) ) return []
	const devices: BluetoothDevice[] = []

	for ( const entry of section ) {

		if ( !isRecord( entry ) ) continue

		const directName = asString( entry._name ) || asString( entry.device_name ) || asString( entry.name )
		if ( directName ) {

			devices.push( parseDeviceMeta( directName, entry, fallbackConnected ) )
			continue

		}

		for ( const [ key, value ] of Object.entries( entry ) ) {

			if ( key.startsWith( 'device_' ) && !isRecord( value ) ) continue
			const meta = isRecord( value ) ? value : {}
			const name = asString( key )
			if ( !name ) continue
			devices.push( parseDeviceMeta( name, meta, fallbackConnected ) )

		}

	}

	return devices

}

const dedupeDevices = ( devices: BluetoothDevice[] ): BluetoothDevice[] => {

	const result: BluetoothDevice[] = []

	for ( const device of devices ) {

		const existing = result.find( item =>
			( item.address && device.address && item.address.toLowerCase() === device.address.toLowerCase() )
			|| ( !item.address && !device.address && item.name.toLowerCase() === device.name.toLowerCase() ),
		)

		if ( existing ) {

			existing.connected = existing.connected || device.connected
			existing.battery   = existing.battery ?? device.battery
			existing.rssi      = existing.rssi ?? device.rssi
			existing.type      = existing.type ?? device.type
			continue

		}

		result.push( device )

	}

	return result

}

/**
 * Parses the JSON output of `system_profiler SPBluetoothDataType -json`.
 *
 * @param   {unknown}                                                        data - Parsed profiler JSON.
 * @returns {Omit<BluetoothStatus, 'powered'> & { powered: boolean | null }}      Bluetooth state and devices.
 */
export const parseBluetoothInfo = ( data: unknown ): BluetoothStatus => {

	const root    = isRecord( data ) ? data : {}
	const raw     = root.SPBluetoothDataType
	const entries = Array.isArray( raw )
		? raw
		: raw
			? [ raw ]
			: []

	const item   = isRecord( entries[0] ) ? entries[0] : {}
	const props  = isRecord( item.controller_properties ) ? item.controller_properties : {}
	const legacy = isRecord( item.local_device_title ) ? item.local_device_title : {}

	const controllerAddress = pickString( props, [ 'controller_address' ] )
		?? pickString( item, [ 'controller_address' ] )
		?? pickString( legacy, [ 'general_address' ] )
		?? pickString( item, [ 'general_address' ] )

	const controllerName = pickString( props, [ 'controller_name' ] )
		?? pickString( item, [ 'controller_name' ] )
		?? pickString( legacy, [ 'general_name' ] )
		?? pickString( item, [ 'general_name' ] )

	const powered = parsePowerAttr( props.controller_power_state )
		?? parsePowerAttr( props.controller_state )
		?? parsePowerAttr( props.controller_power )
		?? parsePowerAttr( item.controller_power_state )
		?? parsePowerAttr( item.controller_state )

	const discoverable = parsePowerAttr( props.controller_discoverable )
		?? parsePowerAttr( item.controller_discoverable )

	const controller: BluetoothController = {
		address         : controllerAddress,
		name            : controllerName,
		powered,
		discoverable,
		chipset         : pickString( props, [ 'controller_chipset' ] ) ?? pickString( item, [ 'controller_chipset' ] ),
		firmwareVersion : pickString( props, [ 'controller_firmwareVersion' ] )
			?? pickString( item, [ 'controller_firmwareVersion' ] ),
	}

	const connected        = parseDeviceSection( item.device_connected, true )
	const notConnected     = parseDeviceSection( item.device_not_connected, false )
	const paired           = dedupeDevices( [ ...connected, ...notConnected ] )
	const connectedDeduped = dedupeDevices( connected ).map( device => ( {
		...device,
		connected : true,
	} ) )

	return {
		powered   : controller.powered,
		controller,
		connected : connectedDeduped,
		paired,
	}

}

const isMacAddress = ( value: string ): boolean => /^(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test( value )

export class Bluetooth {

	async #jxaPower( action: 'get' | 'on' | 'off' ): Promise<boolean | null> {

		const result = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			POWER_SCRIPT,
			'--',
			action,
		] )

		if ( result.failed ) return null

		const output = result.stdout.trim().toLowerCase()
		if ( output === '1' || output === 'true' ) return true
		if ( output === '0' || output === 'false' ) return false
		return null

	}

	async #readInfo(): Promise<BluetoothStatus> {

		const result = await run( 'system_profiler', [ 'SPBluetoothDataType', '-json' ] )

		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not read Bluetooth information.' )

		try {

			const parsed = JSON.parse( result.stdout ) as unknown
			if ( !isRecord( parsed ) ) throw new Error( 'Invalid Bluetooth profiler output.' )
			return parseBluetoothInfo( parsed )

		}
		catch ( error ) {

			if ( error instanceof SyntaxError ) throw new Error( 'Could not parse Bluetooth information.', { cause: error } )
			throw error

		}

	}

	/**
	 * Reads Bluetooth power state, controller info and devices.
	 *
	 * @returns {Promise<BluetoothStatus>} Current Bluetooth status.
	 */
	async status(): Promise<BluetoothStatus> {

		const info = await this.#readInfo()
		if ( info.powered === null ) {

			const power = await this.getPower().catch( () => null )
			if ( power !== null ) {

				info.powered            = power
				info.controller.powered = power

			}

		}
		return info

	}

	/**
	 * Lists paired Bluetooth devices, optionally only connected ones.
	 *
	 * @param   {boolean}                [connectedOnly] - Return only connected devices.
	 * @returns {Promise<BluetoothList>}                 Bluetooth power state and devices.
	 */
	async list( connectedOnly = false ): Promise<BluetoothList> {

		const info = await this.#readInfo()
		return {
			powered    : info.powered,
			controller : info.controller,
			devices    : connectedOnly ? info.connected : info.paired,
		}

	}

	/**
	 * Reads the Bluetooth controller power state using IOBluetooth or `blueutil`.
	 *
	 * @returns {Promise<boolean>} Whether Bluetooth is powered on.
	 */
	async getPower(): Promise<boolean> {

		const jxa = await this.#jxaPower( 'get' )
		if ( jxa !== null ) return jxa

		if ( await commandExists( 'blueutil' ) ) {

			const result = await run( 'blueutil', [ '--power' ] )
			if ( !result.failed ) {

				const output = result.stdout.trim().toLowerCase()
				if ( output === '1' || output === 'true' ) return true
				if ( output === '0' || output === 'false' ) return false

			}

		}

		throw new Error( 'Could not read Bluetooth power state. Install blueutil (brew install blueutil) as a fallback.' )

	}

	/**
	 * Turns Bluetooth on or off using IOBluetooth or `blueutil`.
	 *
	 * @param   {boolean}              enabled - Desired power state.
	 * @returns {Promise<PowerResult>}         Result and method used.
	 */
	async setPower( enabled: boolean ): Promise<PowerResult> {

		const action = enabled ? 'on' : 'off'
		const jxa    = await this.#jxaPower( action )

		if ( jxa !== null ) return {
			powered : jxa,
			method  : 'IOBluetooth',
		}

		if ( await commandExists( 'blueutil' ) ) {

			const result = await run( 'blueutil', [ '--power', enabled ? '1' : '0' ] )
			if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not change Bluetooth power state with blueutil.' )
			return {
				powered : enabled,
				method  : 'blueutil',
			}

		}

		throw new Error( 'Could not change Bluetooth power state. Install blueutil (brew install blueutil) as a fallback.' )

	}

	/**
	 * Turns Bluetooth on.
	 *
	 * @returns {Promise<PowerResult>} Result and method used.
	 */
	async on(): Promise<PowerResult> {

		return this.setPower( true )

	}

	/**
	 * Turns Bluetooth off.
	 *
	 * @returns {Promise<PowerResult>} Result and method used.
	 */
	async off(): Promise<PowerResult> {

		return this.setPower( false )

	}

	async #connection( target: string, connect: boolean ): Promise<ConnectionResult> {

		const trimmed = target?.trim()
		if ( !trimmed ) throw new Error( `A device name or address is required to ${connect ? 'connect' : 'disconnect'}.` )

		if ( !( await commandExists( 'blueutil' ) ) )
			throw new Error( `blueutil is required to ${connect ? 'connect' : 'disconnect'} Bluetooth devices. Install it with: brew install blueutil` )

		let address: string,
			deviceName: string | null = null

		if ( isMacAddress( trimmed ) ) {

			address = trimmed.toUpperCase()

		}
		else {

			const list  = await this.list( false )
			const lower = trimmed.toLowerCase()
			const match = list.devices.find( device => device.name.toLowerCase() === lower )
				|| list.devices.find( device => device.name.toLowerCase().includes( lower ) )

			if ( !match ) throw new Error( `Bluetooth device not found: ${trimmed}. Run "list" to see paired devices.` )
			if ( !match.address ) throw new Error( `Bluetooth device "${match.name}" does not have a known address.` )

			address    = match.address.toUpperCase()
			deviceName = match.name

		}

		const result = await run( 'blueutil', [ connect ? '--connect' : '--disconnect', address ] )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `Could not ${connect ? 'connect' : 'disconnect'} Bluetooth device ${trimmed}.` )

		return {
			target    : trimmed,
			address,
			device    : deviceName,
			connected : connect,
		}

	}

	/**
	 * Connects a paired Bluetooth device by name or MAC address using `blueutil`.
	 *
	 * @param   {string}                    target - Device name or MAC address.
	 * @returns {Promise<ConnectionResult>}        Connection result.
	 */
	async connect( target: string ): Promise<ConnectionResult> {

		return this.#connection( target, true )

	}

	/**
	 * Disconnects a Bluetooth device by name or MAC address using `blueutil`.
	 *
	 * @param   {string}                    target - Device name or MAC address.
	 * @returns {Promise<ConnectionResult>}        Disconnection result.
	 */
	async disconnect( target: string ): Promise<ConnectionResult> {

		return this.#connection( target, false )

	}

}
