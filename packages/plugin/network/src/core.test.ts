import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run              : vi.fn(),
	createConnection : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		run : mocks.run,
	}

} )

vi.mock( 'node:net', () => ( {
	createConnection : mocks.createConnection,
	default          : { createConnection: mocks.createConnection },
} ) )

const {
	Network,
	parseDefaultRoute,
	parseSsid,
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

const netstatOutput = `
Routing tables

Internet:
Destination        Gateway            Flags               Netif Expire
default            192.168.1.1        UGScg                 en0
127.0.0.1          127.0.0.1          UH                      lo0

Internet6:
Destination                             Gateway                         Flags               Netif Expire
default                                 fe80::1%en0                     UGcg                  en0
`

const createSocket = () => {

	const handlers: Record<string, ( ...args: unknown[] ) => void> = {}
	const socket                                                   = {
		setTimeout : vi.fn(),
		once       : vi.fn( ( event: string, handler: ( ...args: unknown[] ) => void ) => {

			handlers[event] = handler
			return socket

		} ),
		destroy : vi.fn(),
		emit    : ( event: string, ...args: unknown[] ) => handlers[event]?.( ...args ),
	}
	return socket

}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.createConnection.mockReset()

} )

describe( 'parsers', () => {

	it( 'parses the default IPv4 route from netstat', () => {

		expect( parseDefaultRoute( netstatOutput ) ).toEqual( {
			router    : '192.168.1.1',
			interface : 'en0',
		} )

	} )

	it( 'parses SSIDs and detects disconnected states', () => {

		expect( parseSsid( 'Current Wi-Fi Network: My WiFi\n' ) ).toBe( 'My WiFi' )
		expect( parseSsid( 'You are not associated with an AirPort network.\n' ) ).toBeNull()
		expect( parseSsid( 'en0 is not a Wi-Fi interface.\n' ) ).toBeNull()

	} )

} )

describe( 'Network.info', () => {

	it( 'collects interface, IP, MAC, router and SSID', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] ) => {

			if ( bin === 'netstat' && args[0] === '-rn' ) return ok( netstatOutput )
			if ( bin === 'ipconfig' && args[0] === 'getifaddr' && args[1] === 'en0' ) return ok( '192.168.1.10\n' )
			if ( bin === 'ifconfig' && args[0] === 'en0' ) return ok( 'en0: flags=8863\n\tether a0:b1:c2:d3:e4:f5\n' )
			if ( bin === 'networksetup' && args[0] === '-getairportnetwork' ) return ok( 'Current Wi-Fi Network: My WiFi\n' )
			return fail( 'unexpected' )

		} )

		const info = await new Network().info()

		expect( info ).toEqual( {
			interface : 'en0',
			ip        : '192.168.1.10',
			mac       : 'a0:b1:c2:d3:e4:f5',
			router    : '192.168.1.1',
			ssid      : 'My WiFi',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'networksetup', [ '-getairportnetwork', 'en0' ] )

	} )

} )

describe( 'Network.interfaces', () => {

	it( 'lists hardware ports with IP addresses', async () => {

		const ports = [
			'Hardware Port: Wi-Fi',
			'Device: en0',
			'Ethernet Address: a0:b1:c2:d3:e4:f5',
			'',
			'Hardware Port: Ethernet',
			'Device: en5',
			'Ethernet Address: 11:22:33:44:55:66',
		].join( '\n' )

		mocks.run.mockImplementation( async ( bin: string, args: string[] ) => {

			if ( bin === 'networksetup' && args[0] === '-listallhardwareports' ) return ok( ports )
			if ( bin === 'ipconfig' && args[1] === 'en0' ) return ok( '192.168.1.10\n' )
			if ( bin === 'ipconfig' && args[1] === 'en5' ) return fail( '', 1 )
			return fail( 'unexpected' )

		} )

		const interfaces = await new Network().interfaces()

		expect( interfaces ).toEqual( [
			{
				name   : 'Wi-Fi',
				device : 'en0',
				mac    : 'a0:b1:c2:d3:e4:f5',
				ip     : '192.168.1.10',
			},
			{
				name   : 'Ethernet',
				device : 'en5',
				mac    : '11:22:33:44:55:66',
				ip     : null,
			},
		] )

	} )

} )

describe( 'Network.wifi', () => {

	it( 'reads power, SSID and preferred networks', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] ) => {

			if ( bin !== 'networksetup' ) return fail( 'unexpected' )
			if ( args[0] === '-getairportpower' ) return ok( 'Wi-Fi Power (en0): On\n' )
			if ( args[0] === '-getairportnetwork' ) return ok( 'Current Wi-Fi Network: MyWiFi\n' )
			if ( args[0] === '-listpreferredwirelessnetworks' ) return ok( 'Preferred networks on en0:\nMyWiFi\nCafe\n' )
			return fail( 'unexpected' )

		} )

		const info = await new Network().wifi( { list: true } )

		expect( info ).toEqual( {
			device    : 'en0',
			power     : true,
			ssid      : 'MyWiFi',
			connected : true,
			preferred : [ 'MyWiFi', 'Cafe' ],
		} )

	} )

} )

describe( 'Network DNS', () => {

	it( 'reads DNS servers for an explicit service', async () => {

		mocks.run.mockResolvedValue( ok( '1.1.1.1\n8.8.8.8\n' ) )

		const result = await new Network().getDns( 'Wi-Fi' )

		expect( result ).toEqual( {
			service : 'Wi-Fi',
			servers : [ '1.1.1.1', '8.8.8.8' ],
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'networksetup', [ '-getdnsservers', 'Wi-Fi' ] )

	} )

	it( 'resolves the first enabled service by default', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] ) => {

			if ( bin !== 'networksetup' ) return fail( 'unexpected' )
			if ( args[0] === '-listallnetworkservices' ) {

				return ok( 'An asterisk (*) denotes that a network service is disabled.\n*Bluetooth PAN\nWi-Fi\nThunderbolt Bridge\n' )

			}
			if ( args[0] === '-getdnsservers' ) return ok( 'There aren\'t any DNS Servers set on Wi-Fi.\n' )
			return fail( 'unexpected' )

		} )

		const result = await new Network().getDns()

		expect( result ).toEqual( {
			service : 'Wi-Fi',
			servers : [],
		} )

	} )

	it( 'sets and clears DNS servers', async () => {

		mocks.run.mockResolvedValue( ok() )

		const network = new Network()

		const set = await network.setDns( [ '9.9.9.9', '1.1.1.1' ], 'Wi-Fi' )
		expect( set.servers ).toEqual( [ '9.9.9.9', '1.1.1.1' ] )
		expect( mocks.run ).toHaveBeenLastCalledWith( 'networksetup', [
			'-setdnsservers',
			'Wi-Fi',
			'9.9.9.9',
			'1.1.1.1',
		] )

		const cleared = await network.setDns( [ 'empty' ], 'Wi-Fi' )
		expect( cleared.servers ).toEqual( [] )
		expect( mocks.run ).toHaveBeenLastCalledWith( 'networksetup', [
			'-setdnsservers',
			'Wi-Fi',
			'Empty',
		] )

		await expect( network.setDns( [ '-bad' ], 'Wi-Fi' ) ).rejects.toThrow( 'Invalid DNS server' )

	} )

} )

describe( 'Network proxy', () => {

	const proxyOutput = [
		'Enabled: Yes',
		'Server: 127.0.0.1',
		'Port: 8080',
		'Authenticated Proxy Enabled: 0',
	].join( '\n' )

	it( 'reads the web proxy configuration', async () => {

		mocks.run.mockResolvedValue( ok( proxyOutput ) )

		const proxy = await new Network().getProxy( 'Wi-Fi' )

		expect( proxy ).toEqual( {
			service       : 'Wi-Fi',
			enabled       : true,
			server        : '127.0.0.1',
			port          : 8080,
			authenticated : false,
		} )

	} )

	it( 'enables and disables the proxy state', async () => {

		mocks.run.mockImplementation( async ( _bin: string, args: string[] ) => {

			if ( args[0] === '-getwebproxy' ) return ok( proxyOutput )
			return ok()

		} )

		const result = await new Network().setProxyState( true, 'Wi-Fi' )

		expect( result.enabled ).toBe( true )
		expect( mocks.run ).toHaveBeenCalledWith( 'networksetup', [
			'-setwebproxystate',
			'Wi-Fi',
			'on',
		] )

	} )

	it( 'sets proxy host and port with optional state', async () => {

		mocks.run.mockImplementation( async ( _bin: string, args: string[] ) => {

			if ( args[0] === '-getwebproxy' ) return ok( proxyOutput )
			return ok()

		} )

		const result = await new Network().setProxy( '127.0.0.1', 8080, {
			service : 'Wi-Fi',
			enabled : true,
		} )

		expect( result.server ).toBe( '127.0.0.1' )
		expect( mocks.run ).toHaveBeenCalledWith( 'networksetup', [
			'-setwebproxy',
			'Wi-Fi',
			'127.0.0.1',
			'8080',
		] )
		expect( mocks.run ).toHaveBeenCalledWith( 'networksetup', [
			'-setwebproxystate',
			'Wi-Fi',
			'on',
		] )

	} )

	it( 'validates proxy host and port', async () => {

		const network = new Network()

		await expect( network.setProxy( '', 8080, { service: 'Wi-Fi' } ) ).rejects.toThrow( 'Proxy host is required' )
		await expect( network.setProxy( '127.0.0.1', 70000, { service: 'Wi-Fi' } ) ).rejects.toThrow( '1 and 65535' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )

describe( 'Network.ping', () => {

	it( 'parses ping statistics', async () => {

		const output = [
			'PING example.com (93.184.216.34): 56 data bytes',
			'64 bytes from 93.184.216.34: icmp_seq=0 ttl=56 time=12.345 ms',
			'64 bytes from 93.184.216.34: icmp_seq=1 ttl=56 time=14.567 ms',
			'',
			'2 packets transmitted, 2 packets received, 0.0% packet loss',
			'round-trip min/avg/max/stddev = 12.345/13.456/14.567/0.789 ms',
		].join( '\n' )

		mocks.run.mockResolvedValue( ok( output ) )

		const result = await new Network().ping( 'example.com', 2 )

		expect( mocks.run ).toHaveBeenCalledWith( 'ping', [
			'-c',
			'2',
			'example.com',
		], { timeout: 5000 } )
		expect( result ).toEqual( {
			host        : 'example.com',
			count       : 2,
			transmitted : 2,
			received    : 2,
			packetLoss  : 0,
			min         : 12.345,
			avg         : 13.456,
			max         : 14.567,
			stddev      : 0.789,
			reachable   : true,
		} )

	} )

	it( 'handles failures and validates arguments', async () => {

		const network = new Network()

		mocks.run.mockResolvedValue( fail( 'ping: cannot resolve invalid: Unknown host' ) )
		await expect( network.ping( 'invalid' ) ).rejects.toThrow( 'cannot resolve' )

		await expect( network.ping( '-oops' ) ).rejects.toThrow( 'Invalid host' )
		await expect( network.ping( 'example.com', 0 ) ).rejects.toThrow( 'Count must be' )

	} )

} )

describe( 'Network.port', () => {

	it( 'reports an open port', async () => {

		const socket = createSocket()
		mocks.createConnection.mockReturnValue( socket )

		const promise = new Network().port( 'example.com', 443, 1000 )
		socket.emit( 'connect' )
		const result = await promise

		expect( mocks.createConnection ).toHaveBeenCalledWith( {
			host : 'example.com',
			port : 443,
		} )
		expect( socket.setTimeout ).toHaveBeenCalledWith( 1000 )
		expect( result.open ).toBe( true )
		expect( result.error ).toBeNull()
		expect( typeof result.latency ).toBe( 'number' )

	} )

	it( 'reports connection errors and timeouts as closed', async () => {

		const errorSocket = createSocket()
		mocks.createConnection.mockReturnValue( errorSocket )
		const errorPromise = new Network().port( 'example.com', 80 )
		errorSocket.emit( 'error', new Error( 'ECONNREFUSED' ) )
		expect( await errorPromise ).toMatchObject( {
			open  : false,
			error : 'ECONNREFUSED',
		} )

		const timeoutSocket = createSocket()
		mocks.createConnection.mockReturnValue( timeoutSocket )
		const timeoutPromise = new Network().port( 'example.com', 81 )
		timeoutSocket.emit( 'timeout' )
		expect( await timeoutPromise ).toMatchObject( {
			open  : false,
			error : 'timeout',
		} )

	} )

	it( 'validates host, port and timeout', async () => {

		const network = new Network()

		await expect( network.port( '', 80 ) ).rejects.toThrow( 'Host is required' )
		await expect( network.port( 'example.com', 0 ) ).rejects.toThrow( '1 and 65535' )
		await expect( network.port( 'example.com', 80, 0 ) ).rejects.toThrow( 'Timeout must be' )
		expect( mocks.createConnection ).not.toHaveBeenCalled()

	} )

} )
