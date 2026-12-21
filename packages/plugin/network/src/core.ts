import { run }              from '@umac-js/utils'
import { createConnection } from 'node:net'

export type NetworkInfo = {
	interface : string | null
	ip        : string | null
	mac       : string | null
	router    : string | null
	ssid      : string | null
}

export type NetworkInterface = {
	name   : string
	device : string
	mac    : string | null
	ip     : string | null
}

export type WifiInfo = {
	device     : string
	power      : boolean | null
	ssid       : string | null
	connected  : boolean
	preferred? : string[]
}

export type DnsConfig = {
	service : string
	servers : string[]
}

export type ProxyConfig = {
	service       : string
	enabled       : boolean | null
	server        : string | null
	port          : number | null
	authenticated : boolean | null
}

export type ProxySetOptions = {
	service? : string
	enabled? : boolean
}

export type PingResult = {
	host        : string
	count       : number
	transmitted : number | null
	received    : number | null
	packetLoss  : number | null
	min         : number | null
	avg         : number | null
	max         : number | null
	stddev      : number | null
	reachable   : boolean
}

export type PortResult = {
	host    : string
	port    : number
	open    : boolean
	latency : number
	error   : string | null
}

const parseYesNo = ( value: unknown ): boolean | null => {

	if ( typeof value === 'boolean' ) return value
	if ( typeof value !== 'string' ) return null
	const normalized = value.trim().toLowerCase()
	if ( [
		'yes',
		'true',
		'1',
		'on',
		'enabled',
	].includes( normalized ) ) return true
	if ( [
		'no',
		'false',
		'0',
		'off',
		'disabled',
	].includes( normalized ) ) return false
	return null

}

const parseDefaultRouteTokens = ( tokens: string[] ): {
	router    : string | null
	interface : string | null
} => {

	const router             = tokens[1] || null
	let iface: string | null = null

	for ( let i = 3; i < tokens.length; i++ ) {

		const token = tokens[i]
		if ( /^(?:en|eth|bridge|utun|ppp|awdl|llw|wg|tun|tap|vlan|bond|anpi|lo)\d*$/.test( token ) ) {

			iface = token
			break

		}

	}

	if ( !iface && tokens[3] && !/^\d+$/.test( tokens[3] ) ) iface = tokens[3]

	return {
		router,
		interface : iface,
	}

}

/**
 * Parses `netstat -rn` output to find the default gateway and interface.
 *
 * @param   {string}                                              output - Raw `netstat -rn` output.
 * @returns {{ router: string | null, interface: string | null }}        Default route information.
 */
export const parseDefaultRoute = ( output: string ): {
	router    : string | null
	interface : string | null
} => {

	const lines                  = output.split( /\r?\n/ )
	const candidates: string[][] = []
	let section                  = ''

	for ( const line of lines ) {

		const trimmed = line.trim()
		if ( !trimmed ) continue

		if ( /^Internet6:/.test( trimmed ) ) {

			section = 'inet6'
			continue

		}

		if ( /^Internet:/.test( trimmed ) ) {

			section = 'inet'
			continue

		}

		if ( /^Routing tables/i.test( trimmed ) ) {

			section = ''
			continue

		}

		if ( /^default\s+/.test( trimmed ) ) {

			const tokens = trimmed.split( /\s+/ )
			if ( section === 'inet' ) return parseDefaultRouteTokens( tokens )
			if ( section !== 'inet6' ) candidates.push( tokens )

		}

	}

	if ( candidates.length ) return parseDefaultRouteTokens( candidates[0] )
	return {
		router    : null,
		interface : null,
	}

}

/**
 * Parses the current network name reported by `networksetup -getairportnetwork`.
 *
 * @param   {string}        output - Raw command output.
 * @returns {string | null}        SSID or null when not associated.
 */
export const parseSsid = ( output: string ): string | null => {

	const trimmed = output.trim()
	if ( !trimmed ) return null
	if ( /not associated|not a wi-?fi|not a valid|error/i.test( trimmed ) ) return null

	const match = trimmed.match( /^(?:Current (?:Wi-?Fi|AirPort) Network):\s*(.+)$/im )
	if ( match ) return match[1].trim() || null

	const index = trimmed.indexOf( ':' )
	if ( index !== -1 ) {

		const value = trimmed.slice( index + 1 ).trim()
		return value || null

	}

	return null

}

const parseHardwarePorts = ( output: string ): NetworkInterface[] => {

	const blocks                     = output.split( /\r?\n\s*\r?\n/ )
	const result: NetworkInterface[] = []

	for ( const block of blocks ) {

		const name   = block.match( /Hardware Port:\s*(.+)/ )?.[1]?.trim()
		const device = block.match( /Device:\s*(.+)/ )?.[1]?.trim()
		if ( !name || !device ) continue

		const mac = block.match( /Ethernet Address:\s*([0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){5})/ )?.[1] ?? null

		result.push( {
			name,
			device,
			mac,
			ip : null,
		} )

	}

	return result

}

const parseDnsOutput = ( output: string ): string[] => {

	const trimmed = output.trim()
	if ( !trimmed ) return []
	if ( /there aren['’]?t any dns servers|no dns servers/i.test( trimmed ) ) return []

	return trimmed
		.split( /\r?\n/ )
		.map( line => line.trim() )
		.filter( line => Boolean( line ) && !/^there aren['’]?t any dns servers/i.test( line ) )

}

const parsePreferredNetworks = ( output: string ): string[] => {

	return output
		.split( /\r?\n/ )
		.map( line => line.trim() )
		.filter( line => Boolean( line ) && !/^preferred networks/i.test( line ) && !/^there aren/i.test( line ) )

}

const parseProxyOutput = ( service: string, output: string ): ProxyConfig => {

	const values: Record<string, string> = {}

	for ( const line of output.split( /\r?\n/ ) ) {

		const index = line.indexOf( ':' )
		if ( index === -1 ) continue
		const key   = line.slice( 0, index ).trim().toLowerCase()
		const value = line.slice( index + 1 ).trim()
		if ( key ) values[key] = value

	}

	const portValue = values.port !== undefined && values.port !== '' ? Number( values.port ) : null
	const server    = values.server && values.server !== '(null)' ? values.server : null

	return {
		service,
		enabled       : parseYesNo( values.enabled ),
		server,
		port          : portValue !== null && Number.isFinite( portValue ) ? portValue : null,
		authenticated : parseYesNo( values['authenticated proxy enabled'] ),
	}

}

const validateHost = ( host: string, label = 'Host' ): string => {

	const trimmed = host?.trim()
	if ( !trimmed ) throw new Error( `${label} is required.` )
	if ( trimmed.startsWith( '-' ) ) throw new Error( `Invalid ${label.toLowerCase()}: ${host}` )
	if ( /\s/.test( trimmed ) ) throw new Error( `Invalid ${label.toLowerCase()}: ${host}` )
	return trimmed

}

const validatePort = ( port: number ): number => {

	if ( !Number.isInteger( port ) || port < 1 || port > 65535 )
		throw new Error( 'Port must be an integer between 1 and 65535.' )
	return port

}

const throwRunError = ( result: { stderr : string
	stdout                                  : string
	code                                    : number }, fallback: string ): never => {

	const detail = ( result.stderr || result.stdout ).trim()
	throw new Error( detail || `${fallback} (exit ${result.code})` )

}

export class Network {

	async #resolveService( service?: string ): Promise<string> {

		const explicit = service?.trim()
		if ( explicit ) return explicit

		const result = await run( 'networksetup', [ '-listallnetworkservices' ] )
		if ( !result.failed ) {

			const lines = result.stdout.split( /\r?\n/ ).map( line => line.trim() ).filter( Boolean )
			for ( const line of lines ) {

				if ( /^an asterisk/i.test( line ) ) continue
				if ( line.startsWith( '*' ) ) continue
				return line

			}

		}

		return 'Wi-Fi'

	}

	/**
	 * Reads active interface, local IP, MAC, router and Wi-Fi SSID.
	 *
	 * @returns {Promise<NetworkInfo>} Current network information.
	 */
	async info(): Promise<NetworkInfo> {

		const netstat = await run( 'netstat', [ '-rn' ] )
		const route   = netstat.failed
			? {
				router    : null,
				interface : null,
			}
			: parseDefaultRoute( netstat.stdout )
		const iface   = route.interface || 'en0'

		const ipResult = await run( 'ipconfig', [ 'getifaddr', iface ] )
		const ip       = !ipResult.failed && ipResult.stdout.trim() ? ipResult.stdout.trim() : null

		const ifconfigResult = await run( 'ifconfig', [ iface ] )
		const macMatch       = ifconfigResult.failed
			? null
			: ifconfigResult.stdout.match( /\bether\s+([0-9a-fA-F]{2}(?::[0-9a-fA-F]{2}){5})/ )
		const mac            = macMatch ? macMatch[1] : null

		const ssidResult = await run( 'networksetup', [ '-getairportnetwork', 'en0' ] )
		const ssid       = ssidResult.failed ? null : parseSsid( ssidResult.stdout )

		return {
			interface : route.interface,
			ip,
			mac,
			router    : route.router,
			ssid,
		}

	}

	/**
	 * Lists hardware network interfaces with MAC and IPv4 addresses.
	 *
	 * @returns {Promise<NetworkInterface[]>} Hardware ports and addresses.
	 */
	async interfaces(): Promise<NetworkInterface[]> {

		const result = await run( 'networksetup', [ '-listallhardwareports' ] )
		if ( result.failed ) throwRunError( result, 'Could not list hardware ports' )

		const interfaces = parseHardwarePorts( result.stdout )
		await Promise.all( interfaces.map( async iface => {

			const ipResult = await run( 'ipconfig', [ 'getifaddr', iface.device ] )
			if ( !ipResult.failed && ipResult.stdout.trim() ) iface.ip = ipResult.stdout.trim()

		} ) )

		return interfaces

	}

	/**
	 * Reads Wi-Fi power, SSID, connection state and optionally preferred networks.
	 *
	 * @param   {object}            [options]      - Wi-Fi options.
	 * @param   {boolean}           [options.list] - Include preferred networks.
	 * @returns {Promise<WifiInfo>}                Wi-Fi information.
	 */
	async wifi( options: { list?: boolean } = {} ): Promise<WifiInfo> {

		const device      = 'en0'
		const powerResult = await run( 'networksetup', [ '-getairportpower', device ] )
		const powerMatch  = powerResult.failed ? null : powerResult.stdout.match( /:\s*(on|off)/i )
		const power       = powerMatch ? powerMatch[1].toLowerCase() === 'on' : null

		const networkResult = await run( 'networksetup', [ '-getairportnetwork', device ] )
		const ssid          = networkResult.failed ? null : parseSsid( networkResult.stdout )

		const info: WifiInfo = {
			device,
			power,
			ssid,
			connected : Boolean( ssid ),
		}

		if ( options.list ) {

			const listResult = await run( 'networksetup', [ '-listpreferredwirelessnetworks', device ] )
			if ( listResult.failed ) throwRunError( listResult, 'Could not list preferred wireless networks' )
			info.preferred = parsePreferredNetworks( listResult.stdout )

		}

		return info

	}

	/**
	 * Reads configured DNS servers for a network service.
	 *
	 * @param   {string}             [service] - Network service name (defaults to first enabled service).
	 * @returns {Promise<DnsConfig>}           DNS configuration.
	 */
	async getDns( service?: string ): Promise<DnsConfig> {

		const target = await this.#resolveService( service )
		const result = await run( 'networksetup', [ '-getdnsservers', target ] )
		if ( result.failed ) throwRunError( result, `Could not read DNS servers for ${target}` )

		return {
			service : target,
			servers : parseDnsOutput( result.stdout ),
		}

	}

	/**
	 * Sets DNS servers for a network service.
	 *
	 * Passing an empty list or `empty` clears the servers by writing `Empty`.
	 *
	 * @param   {string[]}           servers   - DNS server list, or empty/`empty` to clear.
	 * @param   {string}             [service] - Network service name.
	 * @returns {Promise<DnsConfig>}           Applied DNS configuration.
	 */
	async setDns( servers: string[], service?: string ): Promise<DnsConfig> {

		const target     = await this.#resolveService( service )
		const trimmed    = servers.map( server => server.trim() ).filter( Boolean )
		const clearWords = [ 'empty', 'none' ]
		const clear      = !trimmed.length || trimmed.every( server => clearWords.includes( server.toLowerCase() ) )
		let values: string[]

		if ( clear ) values = [ 'Empty' ]
		else {

			for ( const server of trimmed ) {

				if ( server.startsWith( '-' ) || !/^[0-9A-Za-z:._-]+$/.test( server ) )
					throw new Error( `Invalid DNS server: ${server}` )

			}
			values = trimmed

		}

		const result = await run( 'networksetup', [
			'-setdnsservers',
			target,
			...values,
		] )
		if ( result.failed ) throwRunError( result, `Could not set DNS servers for ${target}` )

		return {
			service : target,
			servers : clear ? [] : values,
		}

	}

	/**
	 * Reads the web proxy configuration for a network service.
	 *
	 * @param   {string}               [service] - Network service name.
	 * @returns {Promise<ProxyConfig>}           Web proxy configuration.
	 */
	async getProxy( service?: string ): Promise<ProxyConfig> {

		const target = await this.#resolveService( service )
		const result = await run( 'networksetup', [ '-getwebproxy', target ] )
		if ( result.failed ) throwRunError( result, `Could not read web proxy for ${target}` )

		return parseProxyOutput( target, result.stdout )

	}

	/**
	 * Enables or disables the web proxy for a network service.
	 *
	 * @param   {boolean}              enabled   - Desired proxy state.
	 * @param   {string}               [service] - Network service name.
	 * @returns {Promise<ProxyConfig>}           Updated web proxy configuration.
	 */
	async setProxyState( enabled: boolean, service?: string ): Promise<ProxyConfig> {

		const target = await this.#resolveService( service )
		const result = await run( 'networksetup', [
			'-setwebproxystate',
			target,
			enabled ? 'on' : 'off',
		] )
		if ( result.failed ) throwRunError( result, `Could not update web proxy state for ${target}` )

		return this.getProxy( target )

	}

	/**
	 * Configures the web proxy server and port, optionally enabling it.
	 *
	 * @param   {string}               host      - Proxy host or IP.
	 * @param   {number}               port      - Proxy port (1-65535).
	 * @param   {ProxySetOptions}      [options] - Service and enable state.
	 * @returns {Promise<ProxyConfig>}           Updated web proxy configuration.
	 */
	async setProxy( host: string, port: number, options: ProxySetOptions = {} ): Promise<ProxyConfig> {

		const target    = await this.#resolveService( options.service )
		const proxyHost = validateHost( host, 'Proxy host' )
		const proxyPort = validatePort( port )

		const result = await run( 'networksetup', [
			'-setwebproxy',
			target,
			proxyHost,
			String( proxyPort ),
		] )
		if ( result.failed ) throwRunError( result, `Could not set web proxy for ${target}` )

		if ( options.enabled !== undefined ) {

			const state = await run( 'networksetup', [
				'-setwebproxystate',
				target,
				options.enabled ? 'on' : 'off',
			] )
			if ( state.failed ) throwRunError( state, `Could not update web proxy state for ${target}` )

		}

		return this.getProxy( target )

	}

	/**
	 * Pings a host using the system `ping` command.
	 *
	 * @param   {string}              host    - Hostname or IP address.
	 * @param   {number}              [count] - Number of echo requests (default 4).
	 * @returns {Promise<PingResult>}         Parsed ping statistics.
	 */
	async ping( host: string, count = 4 ): Promise<PingResult> {

		const target = validateHost( host )
		if ( !Number.isInteger( count ) || count < 1 || count > 100 )
			throw new Error( 'Count must be an integer between 1 and 100.' )

		const result = await run( 'ping', [
			'-c',
			String( count ),
			target,
		], { timeout: Math.max( 5000, count * 2000 ) } )

		if ( result.code === 127 ) throw new Error( 'ping was not found on this system.' )

		const output = `${result.stdout}\n${result.stderr}`
		const stats  = output.match( /(\d+)\s+packets transmitted,\s+(\d+)\s+packets received,\s+([\d.]+)%\s+packet loss/i )
		const timing = output.match( /(?:round-trip|rtt)[^=]*=\s*([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+)\s*ms/i )

		if ( !stats && result.failed )
			throw new Error( ( result.stderr || result.stdout ).trim() || `ping to ${target} failed with exit code ${result.code}.` )

		const transmitted = stats ? Number( stats[1] ) : null
		const received    = stats ? Number( stats[2] ) : null

		return {
			host       : target,
			count,
			transmitted,
			received,
			packetLoss : stats ? Number( stats[3] ) : null,
			min        : timing ? Number( timing[1] ) : null,
			avg        : timing ? Number( timing[2] ) : null,
			max        : timing ? Number( timing[3] ) : null,
			stddev     : timing ? Number( timing[4] ) : null,
			reachable  : received !== null ? received > 0 : !result.failed,
		}

	}

	/**
	 * Checks whether a TCP port is reachable on a host using `node:net`.
	 *
	 * @param   {string}              host      - Hostname or IP address.
	 * @param   {number}              port      - TCP port (1-65535).
	 * @param   {number}              [timeout] - Connection timeout in milliseconds (default 3000).
	 * @returns {Promise<PortResult>}           Connection result.
	 */
	async port( host: string, port: number, timeout = 3000 ): Promise<PortResult> {

		const target  = validateHost( host )
		const tcpPort = validatePort( port )
		if ( !Number.isFinite( timeout ) || timeout < 1 || timeout > 120000 )
			throw new Error( 'Timeout must be a number between 1 and 120000 milliseconds.' )

		const started = Date.now()

		return new Promise<PortResult>( resolve => {

			let settled  = false
			const socket = createConnection( {
				host : target,
				port : tcpPort,
			} )

			const finish = ( open: boolean, error: string | null ) => {

				if ( settled ) return
				settled = true
				socket.destroy()
				resolve( {
					host    : target,
					port    : tcpPort,
					open,
					latency : Date.now() - started,
					error,
				} )

			}

			socket.setTimeout( Math.round( timeout ) )
			socket.once( 'connect', () => finish( true, null ) )
			socket.once( 'timeout', () => finish( false, 'timeout' ) )
			socket.once( 'error', ( error: Error ) => finish( false, error.message ) )

		} )

	}

}
