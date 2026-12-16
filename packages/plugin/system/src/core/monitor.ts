import { run } from '@umac-js/utils'
import process from 'node:process'

export type CpuInfo = {
	user   : number
	system : number
	idle   : number
	usage  : number
}

export type LoadAverage = {
	one     : number
	five    : number
	fifteen : number
}

export type ProcessCounts = {
	total    : number
	running  : number
	sleeping : number
	threads  : number
}

export type MemoryPressureLevel = 'normal' | 'warning' | 'critical' | 'unknown'

export type MemoryPressureInfo = {
	freePercent : number | null
	level       : MemoryPressureLevel
	swapins     : number | null
	swapouts    : number | null
	pageins     : number | null
	pageouts    : number | null
}

export type MemoryPages = {
	free               : number
	active             : number
	inactive           : number
	speculative        : number
	throttled          : number
	wired              : number
	purgeable          : number
	compressor         : number
	storedInCompressor : number
	fileBacked         : number
	anonymous          : number
}

export type MemoryInfo = {
	totalBytes       : number
	usedBytes        : number
	availableBytes   : number
	usedPercent      : number
	availablePercent : number
	pageSize         : number
	pages            : MemoryPages
	pressure         : MemoryPressureInfo
}

export type SwapInfo = {
	totalBytes  : number
	usedBytes   : number
	freeBytes   : number
	usedPercent : number
	encrypted   : boolean
}

export type DiskDeviceInfo = {
	device             : string
	kbPerTransfer      : number
	transfersPerSecond : number
	megabytesPerSecond : number
}

export type DiskActivityInfo = {
	readOps    : number | null
	readBytes  : number | null
	writeOps   : number | null
	writeBytes : number | null
	devices    : DiskDeviceInfo[]
}

export type NetworkInterfaceInfo = {
	name       : string
	bytesIn    : number
	bytesOut   : number
	packetsIn  : number
	packetsOut : number
	rateIn?    : number
	rateOut?   : number
}

export type NetworkActivityInfo = {
	interfaces      : NetworkInterfaceInfo[]
	totalBytesIn    : number
	totalBytesOut   : number
	totalPacketsIn  : number
	totalPacketsOut : number
	totalRateIn?    : number
	totalRateOut?   : number
}

export type ProcessInfo = {
	pid        : number
	ppid       : number
	cpuPercent : number
	memPercent : number
	rssBytes   : number
	vszBytes   : number
	state      : string
	elapsed    : string
	command    : string
	name       : string
}

export type ProcessSort = 'cpu' | 'mem' | 'pid' | 'name'

export type ProcessOptions = {
	sort?   : ProcessSort
	limit?  : number
	filter? : string
}

export type SnapshotOptions = ProcessOptions & {
	rows? : number
}

export type SystemSnapshot = {
	timestamp     : string
	uptimeSeconds : number
	cpu           : CpuInfo
	loadAverage   : LoadAverage
	processCounts : ProcessCounts
	memory        : MemoryInfo
	swap          : SwapInfo
	disk          : DiskActivityInfo
	network       : NetworkActivityInfo
	processes     : ProcessInfo[]
}

type ParsedTopHeader = {
	cpu           : CpuInfo
	loadAverage   : LoadAverage
	processCounts : ProcessCounts
	physMem       : {
		usedBytes       : number | null
		unusedBytes     : number | null
		wiredBytes      : number | null
		compressorBytes : number | null
	}
	disk          : {
		readOps    : number | null
		readBytes  : number | null
		writeOps   : number | null
		writeBytes : number | null
	}
}

type ParsedVmStat = {
	pageSize : number
	pages    : MemoryPages
}

const SIZE_UNITS: Record<string, number> = {
	''  : 1,
	'B' : 1,
	'K' : 1024,
	'M' : 1024 ** 2,
	'G' : 1024 ** 3,
	'T' : 1024 ** 4,
	'P' : 1024 ** 5,
	'E' : 1024 ** 6,
}

const round = ( value: number, decimals = 1 ): number => {

	const factor = 10 ** decimals
	return Math.round( value * factor ) / factor

}

const normalizeState = ( value: string ): string => value.trim()

const toNumber = ( value: string | undefined ): number | null => {

	if ( value === undefined ) return null
	const num = Number( value )
	return Number.isFinite( num ) ? num : null

}

/**
 * Parses human-readable sizes printed by macOS tools (e.g. `14G`, `1840M`, `1024.00M`).
 *
 * @param   {string}        value - Size string.
 * @returns {number | null}       Size in bytes, or `null` if invalid.
 */
export const parseHumanBytes = ( value: string | undefined ): number | null => {

	if ( !value ) return null
	const match = value.trim().match( /^([\d.]+)\s*([A-Za-z]?)/ )
	if ( !match ) return null

	const amount = Number( match[1] )
	const unit   = ( match[2] || '' ).toUpperCase()
	const factor = SIZE_UNITS[unit]

	if ( !Number.isFinite( amount ) || !factor ) return null

	return Math.round( amount * factor )

}

/**
 * Parses the header of `top -l 1`.
 *
 * @param   {string}          output - Raw `top` output.
 * @returns {ParsedTopHeader}        Parsed header values.
 */
export const parseTopHeader = ( output: string ): ParsedTopHeader => {

	const processesLine                = output.split( '\n' ).find( line => line.trim().startsWith( 'Processes:' ) ) || ''
	const processCounts: ProcessCounts = {
		total    : toNumber( processesLine.match( /Processes:\s*(\d+)\s+total/ )?.[1] ) ?? 0,
		running  : toNumber( processesLine.match( /(\d+)\s+running/ )?.[1] ) ?? 0,
		sleeping : toNumber( processesLine.match( /(\d+)\s+sleeping/ )?.[1] ) ?? 0,
		threads  : toNumber( processesLine.match( /(\d+)\s+threads/ )?.[1] ) ?? 0,
	}

	const loadMatch                = output.match( /Load Avg:\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/ )
	const loadAverage: LoadAverage = {
		one     : Number( loadMatch?.[1] ?? 0 ),
		five    : Number( loadMatch?.[2] ?? 0 ),
		fifteen : Number( loadMatch?.[3] ?? 0 ),
	}

	const cpuMatch     = output.match( /CPU usage:\s*([\d.]+)%\s+user,\s*([\d.]+)%\s+sys,\s*([\d.]+)%\s+idle/ )
	const user         = Number( cpuMatch?.[1] ?? 0 )
	const system       = Number( cpuMatch?.[2] ?? 0 )
	const idle         = Number( cpuMatch?.[3] ?? 0 )
	const cpu: CpuInfo = {
		user,
		system,
		idle,
		usage : cpuMatch ? round( Math.max( 0, Math.min( 100, 100 - idle ) ), 2 ) : 0,
	}

	const physMatch  = output.match( /PhysMem:\s*([\d.]+\w*)\s+used(?:\s*\(([^)]*)\))?,\s*([\d.]+\w*)\s+unused/ )
	const extra      = physMatch?.[2] ?? ''
	const wired      = extra.match( /([\d.]+\w*)\s+wired/ )?.[1]
	const compressor = extra.match( /([\d.]+\w*)\s+compressor/ )?.[1]

	const diskMatch = output.match( /Disks:\s*(\d+)\/([\d.]+\w*)\s+read,\s*(\d+)\/([\d.]+\w*)\s+written/ )

	return {
		cpu,
		loadAverage,
		processCounts,
		physMem : {
			usedBytes       : parseHumanBytes( physMatch?.[1] ),
			unusedBytes     : parseHumanBytes( physMatch?.[3] ),
			wiredBytes      : parseHumanBytes( wired ),
			compressorBytes : parseHumanBytes( compressor ),
		},
		disk : {
			readOps    : toNumber( diskMatch?.[1] ),
			readBytes  : parseHumanBytes( diskMatch?.[2] ),
			writeOps   : toNumber( diskMatch?.[3] ),
			writeBytes : parseHumanBytes( diskMatch?.[4] ),
		},
	}

}

/**
 * Parses `vm_stat` output.
 *
 * @param   {string}       output - Raw `vm_stat` output.
 * @returns {ParsedVmStat}        Page size and page counters.
 */
export const parseVmStat = ( output: string ): ParsedVmStat => {

	const pageSize           = Number( output.match( /page size of\s+(\d+)\s+bytes/ )?.[1] ?? 4096 )
	const pages: MemoryPages = {
		free               : 0,
		active             : 0,
		inactive           : 0,
		speculative        : 0,
		throttled          : 0,
		wired              : 0,
		purgeable          : 0,
		compressor         : 0,
		storedInCompressor : 0,
		fileBacked         : 0,
		anonymous          : 0,
	}

	const keyMap: Record<string, keyof MemoryPages> = {
		'pages free'                   : 'free',
		'pages active'                 : 'active',
		'pages inactive'               : 'inactive',
		'pages speculative'            : 'speculative',
		'pages throttled'              : 'throttled',
		'pages wired down'             : 'wired',
		'pages purgeable'              : 'purgeable',
		'pages occupied by compressor' : 'compressor',
		'pages stored in compressor'   : 'storedInCompressor',
		'file-backed pages'            : 'fileBacked',
		'anonymous pages'              : 'anonymous',
	}

	for ( const line of output.split( '\n' ) ) {

		const match = line.match( /^"?([^":]+)"?:\s+(\d+)\.?\s*$/ )
		if ( !match ) continue
		const key = keyMap[match[1].trim().toLowerCase()]
		if ( key ) pages[key] = Number( match[2] )

	}

	return {
		pageSize,
		pages,
	}

}

/**
 * Parses `memory_pressure` output.
 *
 * @param   {string}             output - Raw `memory_pressure` output.
 * @returns {MemoryPressureInfo}        Pressure values.
 */
export const parseMemoryPressure = ( output: string ): MemoryPressureInfo => {

	const freePercent = toNumber( output.match( /System-wide memory free percentage:\s*(\d+)%/ )?.[1] )

	let level: MemoryPressureLevel = 'unknown'
	if ( freePercent !== null ) {

		if ( freePercent >= 30 ) level = 'normal'
		else if ( freePercent >= 10 ) level = 'warning'
		else level = 'critical'

	}

	return {
		freePercent,
		level,
		swapins  : toNumber( output.match( /Swapins:\s*(\d+)/ )?.[1] ),
		swapouts : toNumber( output.match( /Swapouts:\s*(\d+)/ )?.[1] ),
		pageins  : toNumber( output.match( /Pageins:\s*(\d+)/ )?.[1] ),
		pageouts : toNumber( output.match( /Pageouts:\s*(\d+)/ )?.[1] ),
	}

}

/**
 * Parses `sysctl -n vm.swapusage` output.
 *
 * @param   {string}   output - Raw swap usage line.
 * @returns {SwapInfo}        Swap totals.
 */
export const parseSwapUsage = ( output: string ): SwapInfo => {

	const totalBytes = parseHumanBytes( output.match( /total\s*=\s*([\d.]+\w*)/ )?.[1] ) ?? 0
	const usedBytes  = parseHumanBytes( output.match( /used\s*=\s*([\d.]+\w*)/ )?.[1] ) ?? 0
	const freeBytes  = parseHumanBytes( output.match( /free\s*=\s*([\d.]+\w*)/ )?.[1] ) ?? Math.max( 0, totalBytes - usedBytes )

	return {
		totalBytes,
		usedBytes,
		freeBytes,
		usedPercent : totalBytes ? round( ( usedBytes / totalBytes ) * 100 ) : 0,
		encrypted   : /\(encrypted\)/i.test( output ),
	}

}

/**
 * Parses the process list produced by `ps`.
 *
 * @param   {string}        output - Raw `ps` output.
 * @returns {ProcessInfo[]}        Parsed processes.
 */
export const parseProcessList = ( output: string ): ProcessInfo[] => {

	const processes: ProcessInfo[] = []

	for ( const line of output.split( '\n' ) ) {

		const match = line.match( /^\s*(\d+)\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(.+)$/ )
		if ( !match ) continue

		const command = match[9].trim()
		if ( !command ) continue

		const name = command.split( '/' ).filter( Boolean ).pop() || command

		processes.push( {
			pid        : Number( match[1] ),
			ppid       : Number( match[2] ),
			cpuPercent : Number( match[3] ),
			memPercent : Number( match[4] ),
			rssBytes   : Number( match[5] ) * 1024,
			vszBytes   : Number( match[6] ) * 1024,
			state      : normalizeState( match[7] ),
			elapsed    : match[8],
			command,
			name,
		} )

	}

	return processes

}

/**
 * Parses `netstat -ibn` link rows into network activity.
 *
 * @param   {string}              output           - Raw `netstat` output.
 * @param   {NetworkActivityInfo} [previous]       - Previous sample for rate calculation.
 * @param   {number}              [elapsedSeconds] - Time elapsed between samples.
 * @returns {NetworkActivityInfo}                  Network activity.
 */
export const parseNetstat = (
	output: string,
	previous?: NetworkActivityInfo,
	elapsedSeconds?: number,
): NetworkActivityInfo => {

	const interfaces: NetworkInterfaceInfo[] = []

	for ( const line of output.split( '\n' ) ) {

		const tokens = line.trim().split( /\s+/ )
		if ( tokens.length < 10 || !tokens[2]?.startsWith( '<Link#' ) ) continue

		const name = tokens[0].replace( /\*$/, '' )
		if ( name === 'lo0' ) continue

		const values = tokens.slice( -7 )
		const [
			packetsIn,,
			bytesIn,
			packetsOut,,
			bytesOut,
		] = values.map( Number )

		if ( ![
			packetsIn,
			bytesIn,
			packetsOut,
			bytesOut,
		].every( Number.isFinite ) ) continue
		if ( bytesIn + bytesOut + packetsIn + packetsOut <= 0 ) continue

		interfaces.push( {
			name,
			bytesIn    : bytesIn ?? 0,
			bytesOut   : bytesOut ?? 0,
			packetsIn  : packetsIn ?? 0,
			packetsOut : packetsOut ?? 0,
		} )

	}

	const result: NetworkActivityInfo = {
		interfaces,
		totalBytesIn    : interfaces.reduce( ( sum, item ) => sum + item.bytesIn, 0 ),
		totalBytesOut   : interfaces.reduce( ( sum, item ) => sum + item.bytesOut, 0 ),
		totalPacketsIn  : interfaces.reduce( ( sum, item ) => sum + item.packetsIn, 0 ),
		totalPacketsOut : interfaces.reduce( ( sum, item ) => sum + item.packetsOut, 0 ),
	}

	if ( previous && elapsedSeconds && elapsedSeconds > 0 ) return withNetworkRates( previous, result, elapsedSeconds )

	return result

}

/**
 * Adds transfer rates to a network snapshot by comparing it with a previous sample.
 *
 * @param   {NetworkActivityInfo} previous       - Previous sample.
 * @param   {NetworkActivityInfo} current        - Current sample.
 * @param   {number}              elapsedSeconds - Seconds elapsed.
 * @returns {NetworkActivityInfo}                Current sample with rates.
 */
export const withNetworkRates = (
	previous: NetworkActivityInfo,
	current: NetworkActivityInfo,
	elapsedSeconds: number,
): NetworkActivityInfo => {

	if ( !Number.isFinite( elapsedSeconds ) || elapsedSeconds <= 0 ) return current

	const previousByName = new Map( previous.interfaces.map( item => [ item.name, item ] ) )
	const interfaces     = current.interfaces.map( item => {

		const prev = previousByName.get( item.name )
		if ( !prev ) return item

		return {
			...item,
			rateIn  : Math.max( 0, Math.round( ( item.bytesIn - prev.bytesIn ) / elapsedSeconds ) ),
			rateOut : Math.max( 0, Math.round( ( item.bytesOut - prev.bytesOut ) / elapsedSeconds ) ),
		}

	} )

	return {
		...current,
		interfaces,
		totalRateIn  : interfaces.reduce( ( sum, item ) => sum + ( item.rateIn ?? 0 ), 0 ),
		totalRateOut : interfaces.reduce( ( sum, item ) => sum + ( item.rateOut ?? 0 ), 0 ),
	}

}

/**
 * Parses `iostat -d -w 1 -c 2` and keeps the latest sample per device.
 *
 * @param   {string}           output - Raw `iostat` output.
 * @returns {DiskDeviceInfo[]}        Disk throughput per device.
 */
export const parseIostat = ( output: string ): DiskDeviceInfo[] => {

	const lines = output.split( '\n' ).map( line => line.trim() ).filter( Boolean )
	if ( !lines.length ) return []

	const deviceNames = lines[0]
		.split( /\s+/ )
		.filter( token => ![
			'KB/t',
			'tps',
			'MB/s',
		].includes( token ) )

	if ( !deviceNames.length ) return []

	const numericLines = lines.filter( line => /^[\d.]+(?:\s+[\d.]+)+$/.test( line ) )
	const values       = numericLines.flatMap( line => line.split( /\s+/ ).map( Number ) )
	if ( values.length < 3 ) return []

	const deviceCount = Math.min( deviceNames.length, Math.floor( values.length / 3 ) )
	const latest      = values.slice( -3 * deviceCount )

	return deviceNames.slice( 0, deviceCount ).map( ( device, index ) => ( {
		device,
		kbPerTransfer      : latest[index * 3] ?? 0,
		transfersPerSecond : latest[index * 3 + 1] ?? 0,
		megabytesPerSecond : latest[index * 3 + 2] ?? 0,
	} ) )

}

/**
 * Parses `sysctl -n kern.boottime` into a boot timestamp.
 *
 * @param   {string}        output - Raw `kern.boottime` value.
 * @returns {number | null}        Unix timestamp in seconds, or `null`.
 */
export const parseBoottimeSeconds = ( output: string ): number | null => {

	const match = output.match( /sec\s*=\s*(\d+)/ )
	if ( !match ) return null
	const sec = Number( match[1] )
	return Number.isFinite( sec ) ? sec : null

}

const buildMemory = (
	totalBytes: number,
	top: ParsedTopHeader,
	vm: ParsedVmStat,
	pressure: MemoryPressureInfo,
): MemoryInfo => {

	const pages          = vm.pages
	const usedFallback   = ( pages.active + pages.wired + pages.compressor ) * vm.pageSize
	const usedBytes      = Math.max( 0, Math.min( totalBytes || usedFallback, top.physMem.usedBytes ?? usedFallback ) )
	const availableBytes = Math.max( 0, ( totalBytes || usedBytes ) - usedBytes )
	const usedPercent    = totalBytes ? round( ( usedBytes / totalBytes ) * 100 ) : 0

	return {
		totalBytes,
		usedBytes,
		availableBytes,
		usedPercent,
		availablePercent : round( Math.max( 0, 100 - usedPercent ) ),
		pageSize         : vm.pageSize,
		pages,
		pressure,
	}

}

const validateProcessOptions = ( options: ProcessOptions & { rows?: number } ): Required<Pick<ProcessOptions, 'sort' | 'limit'>> & { filter?: string } => {

	const sort  = options.sort ?? 'cpu'
	const limit = options.limit ?? options.rows ?? 15

	if ( ![
		'cpu',
		'mem',
		'pid',
		'name',
	].includes( sort ) )
		throw new Error( `Invalid sort option: ${String( sort )}. Use cpu, mem, pid or name.` )

	if ( !Number.isInteger( limit ) || limit < 1 )
		throw new Error( 'Process limit must be a positive integer.' )

	return {
		sort,
		limit,
		filter : options.filter?.trim() || undefined,
	}

}

const sortAndFilterProcesses = (
	processes: ProcessInfo[],
	options: ReturnType<typeof validateProcessOptions>,
): ProcessInfo[] => {

	const filter = options.filter?.toLowerCase()
	const list   = filter
		? processes.filter( proc => proc.command.toLowerCase().includes( filter ) || proc.name.toLowerCase().includes( filter ) )
		: [ ...processes ]

	switch ( options.sort ) {

		case 'mem' :
			list.sort( ( a, b ) => b.memPercent - a.memPercent || b.rssBytes - a.rssBytes || a.pid - b.pid )
			break
		case 'pid' :
			list.sort( ( a, b ) => a.pid - b.pid )
			break
		case 'name' :
			list.sort( ( a, b ) => a.name.localeCompare( b.name ) || a.pid - b.pid )
			break
		case 'cpu' :
		default :
			list.sort( ( a, b ) => b.cpuPercent - a.cpuPercent || b.memPercent - a.memPercent || a.pid - b.pid )
			break

	}

	return list.slice( 0, options.limit )

}

const PS_ARGS = [ '-Ao', 'pid=,ppid=,pcpu=,pmem=,rss=,vsz=,state=,etime=,comm=' ]

const TOP_ARGS = [
	'-l',
	'1',
	'-n',
	'1',
	'-stats',
	'pid',
]

const IOSTAT_ARGS = [
	'-d',
	'-w',
	'1',
	'-c',
	'2',
]

const env = () => ( {
	...process.env,
	LC_ALL : 'C',
} )

/**
 * Collects native macOS system activity metrics (CPU, memory, swap, disk, network and processes).
 */
export class Monitor {

	async #exec(
		bin: string,
		args: string[],
		timeout = 15000,
	): Promise<string> {

		const result = await run( bin, args, {
			env : env(),
			timeout,
		} )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `${bin} ${args.join( ' ' )} failed (exit ${result.code})` )

		return result.stdout.trim()

	}

	/**
	 * Returns memory, swap pressure and page counters.
	 *
	 * @returns {Promise<MemoryInfo>} Memory information.
	 */
	async memory(): Promise<MemoryInfo> {

		const [
			topOut,
			vmOut,
			pressureOut,
			totalOut,
		] = await Promise.all( [
			this.#exec( 'top', TOP_ARGS ),
			this.#exec( 'vm_stat', [] ),
			this.#exec( 'memory_pressure', [] ),
			this.#exec( 'sysctl', [ '-n', 'hw.memsize' ] ),
		] )

		return buildMemory(
			Number( totalOut ) || 0,
			parseTopHeader( topOut ),
			parseVmStat( vmOut ),
			parseMemoryPressure( pressureOut ),
		)

	}

	/**
	 * Returns swap usage.
	 *
	 * @returns {Promise<SwapInfo>} Swap information.
	 */
	async swap(): Promise<SwapInfo> {

		return parseSwapUsage( await this.#exec( 'sysctl', [ '-n', 'vm.swapusage' ] ) )

	}

	/**
	 * Returns running processes sorted and optionally filtered.
	 *
	 * @param   {ProcessOptions}         [options] - Sorting/filtering options.
	 * @returns {Promise<ProcessInfo[]>}           Process list.
	 */
	async processes( options: ProcessOptions = {} ): Promise<ProcessInfo[]> {

		const normalized = validateProcessOptions( options )
		const output     = await this.#exec( 'ps', PS_ARGS )

		return sortAndFilterProcesses( parseProcessList( output ), normalized )

	}

	/**
	 * Returns disk totals and current disk throughput.
	 *
	 * @returns {Promise<DiskActivityInfo>} Disk activity.
	 */
	async disk(): Promise<DiskActivityInfo> {

		const [ topOut, iostatOut ] = await Promise.all( [ this.#exec( 'top', TOP_ARGS ), this.#exec( 'iostat', IOSTAT_ARGS ) ] )
		const top                   = parseTopHeader( topOut )

		return {
			...top.disk,
			devices : parseIostat( iostatOut ),
		}

	}

	/**
	 * Returns cumulative network traffic and optional transfer rates.
	 *
	 * @param   {NetworkActivityInfo}          [previous]       - Previous sample.
	 * @param   {number}                       [elapsedSeconds] - Seconds elapsed since `previous`.
	 * @returns {Promise<NetworkActivityInfo>}                  Network activity.
	 */
	async network(
		previous?: NetworkActivityInfo,
		elapsedSeconds?: number,
	): Promise<NetworkActivityInfo> {

		const output = await this.#exec( 'netstat', [ '-ibn' ] )

		return parseNetstat( output, previous, elapsedSeconds )

	}

	/**
	 * Returns a complete system activity snapshot.
	 *
	 * @param   {SnapshotOptions}         [options] - Process table options.
	 * @returns {Promise<SystemSnapshot>}           System snapshot.
	 */
	async snapshot( options: SnapshotOptions = {} ): Promise<SystemSnapshot> {

		const normalized = validateProcessOptions( options )
		const [
			topOut,
			vmOut,
			pressureOut,
			totalOut,
			swapOut,
			bootOut,
			psOut,
			netOut,
			iostatOut,
		] = await Promise.all( [
			this.#exec( 'top', TOP_ARGS ),
			this.#exec( 'vm_stat', [] ),
			this.#exec( 'memory_pressure', [] ),
			this.#exec( 'sysctl', [ '-n', 'hw.memsize' ] ),
			this.#exec( 'sysctl', [ '-n', 'vm.swapusage' ] ),
			this.#exec( 'sysctl', [ '-n', 'kern.boottime' ] ),
			this.#exec( 'ps', PS_ARGS ),
			this.#exec( 'netstat', [ '-ibn' ] ),
			this.#exec( 'iostat', IOSTAT_ARGS ),
		] )

		const top      = parseTopHeader( topOut )
		const vm       = parseVmStat( vmOut )
		const pressure = parseMemoryPressure( pressureOut )
		const total    = Number( totalOut ) || 0
		const boot     = parseBoottimeSeconds( bootOut )
		const now      = Date.now()

		return {
			timestamp     : new Date( now ).toISOString(),
			uptimeSeconds : boot ? Math.max( 0, Math.floor( now / 1000 - boot ) ) : 0,
			cpu           : top.cpu,
			loadAverage   : top.loadAverage,
			processCounts : top.processCounts,
			memory        : buildMemory( total, top, vm, pressure ),
			swap          : parseSwapUsage( swapOut ),
			disk          : {
				...top.disk,
				devices : parseIostat( iostatOut ),
			},
			network   : parseNetstat( netOut ),
			processes : sortAndFilterProcesses( parseProcessList( psOut ), normalized ),
		}

	}

}
