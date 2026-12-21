/* eslint-disable camelcase */
import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run           : vi.fn(),
	commandExists : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Bluetooth,
	parseBluetoothInfo,
} = await import( './core' )

const ok = ( stdout = '' ) => ( {
	code   : 0,
	stdout,
	stderr : '',
	failed : false,
} )

const fail = ( stderr = '', code = 1 ) => ( {
	code,
	stdout : '',
	stderr,
	failed : true,
} )

const profiler = {
	SPBluetoothDataType : [
		{
			controller_properties : {
				controller_address         : '74:A6:CD:DE:C2:C2',
				controller_chipset         : 'BCM_4387',
				controller_firmwareVersion : '24.2.643.5971',
				controller_state           : 'attrib_on',
				controller_discoverable    : 'attrib_off',
			},
			device_connected : [
				{
					'AirPods Pro' : {
						device_address          : 'AA:BB:CC:DD:EE:FF',
						device_minorType        : 'Headphones',
						device_batteryLevelMain : 0.85,
						device_rssi             : '-50',
					},
				},
			],
			device_not_connected : [
				{
					'iPhone de Angel' : {
						device_address : 'E4:B2:FB:AD:4D:C3',
						device_rssi    : '-53',
					},
				},
			],
		},
	],
}

const profilerJson = JSON.stringify( profiler )

beforeEach( () => {

	mocks.run.mockReset()
	mocks.commandExists.mockReset()

} )

describe( 'parseBluetoothInfo', () => {

	it( 'parses controller state and paired devices', () => {

		const info = parseBluetoothInfo( profiler )

		expect( info.powered ).toBe( true )
		expect( info.controller ).toEqual( {
			address         : '74:A6:CD:DE:C2:C2',
			name            : null,
			powered         : true,
			discoverable    : false,
			chipset         : 'BCM_4387',
			firmwareVersion : '24.2.643.5971',
		} )
		expect( info.connected ).toHaveLength( 1 )
		expect( info.connected[0] ).toMatchObject( {
			name      : 'AirPods Pro',
			address   : 'AA:BB:CC:DD:EE:FF',
			connected : true,
			type      : 'Headphones',
			battery   : 85,
			rssi      : -50,
		} )
		expect( info.paired.map( device => device.name ) ).toEqual( [ 'AirPods Pro', 'iPhone de Angel' ] )
		expect( info.paired[1].connected ).toBe( false )

	} )

	it( 'deduplicates devices by address', () => {

		const data = {
			SPBluetoothDataType : [
				{
					controller_properties : { controller_state: 'attrib_off' },
					device_connected      : [ { Speaker: { device_address: 'AA:BB:CC:DD:EE:FF' } } ],
					device_not_connected  : [ { Speaker: { device_address: 'aa:bb:cc:dd:ee:ff' } } ],
				},
			],
		}

		const info = parseBluetoothInfo( data )

		expect( info.powered ).toBe( false )
		expect( info.paired ).toHaveLength( 1 )
		expect( info.paired[0].connected ).toBe( true )

	} )

} )

describe( 'Bluetooth status and list', () => {

	it( 'reads status from system_profiler', async () => {

		mocks.run.mockResolvedValue( ok( profilerJson ) )

		const status = await new Bluetooth().status()

		expect( mocks.run ).toHaveBeenCalledWith( 'system_profiler', [ 'SPBluetoothDataType', '-json' ] )
		expect( status.powered ).toBe( true )
		expect( status.connected ).toHaveLength( 1 )
		expect( status.paired ).toHaveLength( 2 )

	} )

	it( 'falls back to controller power when profiler has no state', async () => {

		const data = {
			SPBluetoothDataType : [
				{
					controller_properties : { controller_address: '11:22:33:44:55:66' },
					device_connected      : [],
				},
			],
		}

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'system_profiler' ) return ok( JSON.stringify( data ) )
			if ( bin === 'osascript' ) return ok( '1' )
			return fail()

		} )

		const status = await new Bluetooth().status()

		expect( status.powered ).toBe( true )
		const call = mocks.run.mock.calls.find( ( item: string[] ) => item[0] === 'osascript' )
		expect( call?.[1][3] ).toContain( 'IOBluetooth' )

	} )

	it( 'lists only connected devices when requested', async () => {

		mocks.run.mockResolvedValue( ok( profilerJson ) )

		const list = await new Bluetooth().list( true )

		expect( list.devices ).toHaveLength( 1 )
		expect( list.devices[0].connected ).toBe( true )

	} )

	it( 'surfaces profiler errors', async () => {

		mocks.run.mockResolvedValue( fail( 'system_profiler failed' ) )

		await expect( new Bluetooth().status() ).rejects.toThrow( 'system_profiler failed' )

	} )

} )

describe( 'Bluetooth power', () => {

	it( 'turns power on and off through IOBluetooth JXA', async () => {

		const bluetooth = new Bluetooth()

		mocks.run.mockResolvedValueOnce( ok( '1' ) )
		expect( await bluetooth.on() ).toEqual( {
			powered : true,
			method  : 'IOBluetooth',
		} )
		expect( mocks.run.mock.calls[0][1].slice( -1 ) ).toEqual( [ 'on' ] )

		mocks.run.mockResolvedValueOnce( ok( '0' ) )
		expect( await bluetooth.off() ).toEqual( {
			powered : false,
			method  : 'IOBluetooth',
		} )
		expect( mocks.run.mock.calls[1][1].slice( -1 ) ).toEqual( [ 'off' ] )

	} )

	it( 'falls back to blueutil for power', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'osascript' ) return fail( 'JXA error' )
			if ( bin === 'blueutil' ) return ok()
			return fail()

		} )
		mocks.commandExists.mockResolvedValue( true )

		const result = await new Bluetooth().off()

		expect( result ).toEqual( {
			powered : false,
			method  : 'blueutil',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'blueutil', [ '--power', '0' ] )

	} )

	it( 'throws when neither IOBluetooth nor blueutil works', async () => {

		mocks.run.mockResolvedValue( fail( 'JXA error' ) )
		mocks.commandExists.mockResolvedValue( false )

		await expect( new Bluetooth().on() ).rejects.toThrow( 'brew install blueutil' )

	} )

} )

describe( 'Bluetooth connections', () => {

	it( 'requires blueutil for connect and disconnect', async () => {

		mocks.commandExists.mockResolvedValue( false )

		await expect( new Bluetooth().connect( 'AirPods Pro' ) ).rejects.toThrow( 'brew install blueutil' )
		await expect( new Bluetooth().disconnect( 'AA:BB:CC:DD:EE:FF' ) ).rejects.toThrow( 'brew install blueutil' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'connects by device name resolving its address', async () => {

		mocks.commandExists.mockResolvedValue( true )
		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'system_profiler' ) return ok( profilerJson )
			if ( bin === 'blueutil' ) return ok()
			return fail()

		} )

		const result = await new Bluetooth().connect( 'iphone de angel' )

		expect( result ).toEqual( {
			target    : 'iphone de angel',
			address   : 'E4:B2:FB:AD:4D:C3',
			device    : 'iPhone de Angel',
			connected : true,
		} )
		expect( mocks.run ).toHaveBeenLastCalledWith( 'blueutil', [ '--connect', 'E4:B2:FB:AD:4D:C3' ] )

	} )

	it( 'rejects unknown device names', async () => {

		mocks.commandExists.mockResolvedValue( true )
		mocks.run.mockResolvedValue( ok( profilerJson ) )

		await expect( new Bluetooth().connect( 'Missing' ) ).rejects.toThrow( 'Bluetooth device not found' )

	} )

	it( 'disconnects by MAC address directly', async () => {

		mocks.commandExists.mockResolvedValue( true )
		mocks.run.mockResolvedValue( ok() )

		const result = await new Bluetooth().disconnect( 'aa:bb:cc:dd:ee:ff' )

		expect( result ).toEqual( {
			target    : 'aa:bb:cc:dd:ee:ff',
			address   : 'AA:BB:CC:DD:EE:FF',
			device    : null,
			connected : false,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'blueutil', [ '--disconnect', 'AA:BB:CC:DD:EE:FF' ] )

	} )

	it( 'surfaces blueutil failures', async () => {

		mocks.commandExists.mockResolvedValue( true )
		mocks.run.mockResolvedValue( fail( 'connect failed' ) )

		await expect( new Bluetooth().connect( 'AA:BB:CC:DD:EE:FF' ) ).rejects.toThrow( 'connect failed' )

	} )

} )
