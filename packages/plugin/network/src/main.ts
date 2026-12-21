import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Network,
	type DnsConfig,
	type NetworkInfo,
	type NetworkInterface,
	type PingResult,
	type PortResult,
	type ProxyConfig,
	type WifiInfo,
} from './core'

export const CMD = {
	INFO       : 'info',
	INTERFACES : 'interfaces',
	WIFI       : 'wifi',
	DNS        : 'dns',
	PROXY      : 'proxy',
	PING       : 'ping',
	PORT       : 'port',
} as const

const parseNumber = ( value: string | undefined, label: string ): number => {

	if ( value === undefined ) throw new Error( `${label} requires a value.` )
	const num = Number( value )
	if ( !Number.isFinite( num ) ) throw new Error( `Invalid ${label}: ${value}` )
	return num

}

const formatInfo = ( info: NetworkInfo ): string => {

	return [
		`Interface: ${info.interface ?? 'unknown'}`,
		`IP: ${info.ip ?? 'unknown'}`,
		`MAC: ${info.mac ?? 'unknown'}`,
		`Router: ${info.router ?? 'unknown'}`,
		`SSID: ${info.ssid ?? 'unknown'}`,
	].join( '\n' )

}

const formatInterfaces = ( interfaces: NetworkInterface[] ): string => {

	if ( !interfaces.length ) return 'No network interfaces found.'
	return interfaces.map( iface => {

		const details = [ iface.ip ? `ip ${iface.ip}` : null, iface.mac ? `mac ${iface.mac}` : null ].filter( Boolean )
		return `- ${iface.device} (${iface.name})${details.length ? `: ${details.join( ', ' )}` : ''}`

	} ).join( '\n' )

}

const formatWifi = ( info: WifiInfo ): string => {

	const lines = [
		`Device: ${info.device}`,
		`Power: ${info.power === null ? 'unknown' : info.power ? 'on' : 'off'}`,
		`Connected: ${info.connected ? 'yes' : 'no'}`,
		`SSID: ${info.ssid ?? 'none'}`,
	]

	if ( info.preferred ) {

		lines.push( `Preferred networks (${info.preferred.length}):` )
		if ( !info.preferred.length ) lines.push( '  (none)' )
		for ( const network of info.preferred ) lines.push( `  - ${network}` )

	}

	return lines.join( '\n' )

}

const formatDns = ( dns: DnsConfig ): string => {

	return [ `Service: ${dns.service}`, `DNS servers: ${dns.servers.length ? dns.servers.join( ', ' ) : '(none)'}` ].join( '\n' )

}

const formatProxy = ( proxy: ProxyConfig ): string => {

	return [
		`Service: ${proxy.service}`,
		`Enabled: ${proxy.enabled === null ? 'unknown' : proxy.enabled ? 'yes' : 'no'}`,
		`Server: ${proxy.server ?? '(none)'}`,
		`Port: ${proxy.port ?? '(none)'}`,
		`Authenticated: ${proxy.authenticated === null ? 'unknown' : proxy.authenticated ? 'yes' : 'no'}`,
	].join( '\n' )

}

const formatPing = ( ping: PingResult ): string => {

	const parts = [ `Ping ${ping.host}:` ]
	if ( ping.received !== null && ping.transmitted !== null )
		parts.push( `${ping.received}/${ping.transmitted} packets received` )
	if ( ping.packetLoss !== null ) parts.push( `${ping.packetLoss}% loss` )
	if ( ping.avg !== null ) parts.push( `avg ${ping.avg} ms` )
	if ( ping.received === null ) parts.push( ping.reachable ? 'reachable' : 'unreachable' )
	return parts.join( ' ' )

}

const formatPort = ( result: PortResult ): string => {

	return result.open
		? `${result.host}:${result.port} is open (${result.latency} ms)`
		: `${result.host}:${result.port} is closed (${result.error ?? 'no response'})`

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value    : CMD.INFO,
				desc     : 'Show active interface, local IP, MAC, router and SSID',
				examples : [
					{
						value : '$0 info',
						desc  : 'Show current network information',
					},
					{
						value : '$0 info --json',
						desc  : 'Show network information as JSON',
					},
				],
			},
			{
				value    : CMD.INTERFACES,
				desc     : 'List hardware network interfaces with MAC and IP addresses',
				examples : [
					{
						value : '$0 interfaces',
						desc  : 'List network interfaces',
					},
				],
			},
			{
				value : CMD.WIFI,
				desc  : 'Show Wi-Fi power, SSID and current network',
				flags : [
					{
						value : '--list',
						desc  : 'Include preferred wireless networks',
					},
				],
				examples : [
					{
						value : '$0 wifi',
						desc  : 'Show current Wi-Fi state',
					},
					{
						value : '$0 wifi --list',
						desc  : 'Show Wi-Fi state and preferred networks',
					},
				],
			},
			{
				value      : CMD.DNS,
				posicional : '[servers...]',
				desc       : 'Get or set DNS servers for a network service',
				flags      : [
					{
						value : '--service <name>',
						desc  : 'Network service name, for example Wi-Fi',
					},
					{
						value : '--clear',
						desc  : 'Clear DNS servers (writes Empty)',
					},
				],
				examples : [
					{
						value : '$0 dns',
						desc  : 'Show configured DNS servers',
					},
					{
						value : '$0 dns 1.1.1.1 8.8.8.8 --service Wi-Fi',
						desc  : 'Set DNS servers for Wi-Fi',
					},
					{
						value : '$0 dns empty --service Wi-Fi',
						desc  : 'Clear DNS servers for Wi-Fi',
					},
				],
			},
			{
				value : CMD.PROXY,
				desc  : 'Get or configure the web proxy for a network service',
				flags : [
					{
						value : '--service <name>',
						desc  : 'Network service name, for example Wi-Fi',
					},
					{
						value : '--enable',
						desc  : 'Enable the web proxy',
					},
					{
						value : '--disable',
						desc  : 'Disable the web proxy',
					},
					{
						value : '--host <host>',
						desc  : 'Proxy server host (requires --port)',
					},
					{
						value : '--port <port>',
						desc  : 'Proxy server port (requires --host)',
					},
				],
				examples : [
					{
						value : '$0 proxy',
						desc  : 'Show the current web proxy configuration',
					},
					{
						value : '$0 proxy --service Wi-Fi --enable',
						desc  : 'Enable the web proxy',
					},
					{
						value : '$0 proxy --host 127.0.0.1 --port 8080 --enable',
						desc  : 'Set and enable a local web proxy',
					},
				],
			},
			{
				value      : CMD.PING,
				posicional : '<host>',
				desc       : 'Ping a host using the system ping command',
				flags      : [
					{
						value : '--count <n>',
						desc  : 'Number of echo requests (default 4)',
					},
				],
				examples : [
					{
						value : '$0 ping example.com --count 2',
						desc  : 'Send two ping packets',
					},
				],
			},
			{
				value      : CMD.PORT,
				posicional : '<host> <port>',
				desc       : 'Check whether a TCP port is reachable',
				flags      : [
					{
						value : '--timeout <ms>',
						desc  : 'Connection timeout in milliseconds (default 3000)',
					},
				],
				examples : [
					{
						value : '$0 port localhost 443 --timeout 1000',
						desc  : 'Check localhost port 443 with a 1 second timeout',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const network = new Network()

		if ( argv.existsCmd( CMD.INFO ) ) {

			const result = await network.info()
			if ( io.json ) io.data( result )
			else io.out( formatInfo( result ) )
			return

		}

		if ( argv.existsCmd( CMD.INTERFACES ) ) {

			const result = await network.interfaces()
			if ( io.json ) io.data( result )
			else io.out( formatInterfaces( result ) )
			return

		}

		if ( argv.existsCmd( CMD.WIFI ) ) {

			const result = await network.wifi( { list: argv.existsFlag( 'list' ) } )
			if ( io.json ) io.data( result )
			else io.out( formatWifi( result ) )
			return

		}

		if ( argv.existsCmd( CMD.DNS ) ) {

			const values  = argv.getCmdValues( CMD.DNS ) || []
			const service = argv.getFlagValue( 'service' )
			const clear   = argv.existsFlag( 'clear' )

			if ( clear && values.length ) throw new Error( 'Cannot combine DNS servers with --clear.' )

			const result = clear
				? await network.setDns( [], service )
				: values.length
					? await network.setDns( values, service )
					: await network.getDns( service )

			if ( io.json ) io.data( result )
			else io.out( formatDns( result ) )
			return

		}

		if ( argv.existsCmd( CMD.PROXY ) ) {

			const service = argv.getFlagValue( 'service' )
			const enable  = argv.existsFlag( 'enable' )
			const disable = argv.existsFlag( 'disable' )

			if ( enable && disable ) throw new Error( 'Specify only one of --enable or --disable.' )

			const host      = argv.getFlagValue( 'host' )
			const portValue = argv.getFlagValue( 'port' )

			if ( host && !portValue ) throw new Error( '--host requires --port.' )
			if ( portValue && !host ) throw new Error( '--port requires --host.' )

			let result: ProxyConfig

			if ( host && portValue ) {

				const port    = parseNumber( portValue, '--port' )
				const enabled = enable
					? true
					: disable
						? false
						: undefined
				result        = await network.setProxy( host, port, {
					service,
					enabled,
				} )

			}
			else if ( enable || disable ) {

				result = await network.setProxyState( enable, service )

			}
			else {

				result = await network.getProxy( service )

			}

			if ( io.json ) io.data( result )
			else io.out( formatProxy( result ) )
			return

		}

		if ( argv.existsCmd( CMD.PING ) ) {

			const values = argv.getCmdValues( CMD.PING ) || []
			const host   = values[0]
			if ( !host ) throw new Error( 'A host is required.' )

			const count  = argv.existsFlag( 'count' )
				? parseNumber( argv.getFlagValue( 'count' ), '--count' )
				: 4
			const result = await network.ping( host, count )

			if ( io.json ) io.data( result )
			else io.out( formatPing( result ) )
			return

		}

		if ( argv.existsCmd( CMD.PORT ) ) {

			const values    = argv.getCmdValues( CMD.PORT ) || []
			const host      = values[0]
			const portValue = values[1]
			if ( !host || portValue === undefined ) throw new Error( 'A host and port are required.' )

			const port    = parseNumber( portValue, 'port' )
			const timeout = argv.existsFlag( 'timeout' )
				? parseNumber( argv.getFlagValue( 'timeout' ), '--timeout' )
				: 3000
			const result  = await network.port( host, port, timeout )

			if ( io.json ) io.data( result )
			else io.out( formatPort( result ) )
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
	Network,
	parseDefaultRoute,
	parseSsid,
} from './core'

export type {
	DnsConfig,
	NetworkInfo,
	NetworkInterface,
	PingResult,
	PortResult,
	ProxyConfig,
	ProxySetOptions,
	WifiInfo,
} from './core'
