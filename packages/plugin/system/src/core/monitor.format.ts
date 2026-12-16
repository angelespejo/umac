import { formatBytes } from '@umac-js/utils'

import type {
	MemoryInfo,
	MemoryPressureLevel,
	ProcessInfo,
	SystemSnapshot,
} from './monitor'

export type FormatOptions = {
	color? : boolean
	width? : number
}

const RESET = '\x1b[0m'

const colorize = (
	value: string,
	code: string,
	enabled: boolean,
): string => enabled ? `\x1b[${code}m${value}${RESET}` : value

const bold = ( value: string, enabled: boolean ) => colorize( value, '1', enabled )
const dim  = ( value: string, enabled: boolean ) => colorize( value, '2', enabled )

const label = ( value: string, enabled: boolean ) => bold( value.padEnd( 9 ), enabled )

const formatPercent = ( value: number ): string => `${value.toFixed( 1 )}%`

const formatSize = ( bytes: number | null | undefined ): string => {

	if ( bytes === null || bytes === undefined ) return '-'
	return formatBytes( bytes, { decimals: 1 } )

}

const formatRate = ( bytes: number | null | undefined ): string => `${formatSize( bytes )}/s`

const formatCount = ( count: number ): string => {

	if ( count >= 1_000_000_000 ) return `${( count / 1_000_000_000 ).toFixed( 1 )}B`
	if ( count >= 1_000_000 ) return `${( count / 1_000_000 ).toFixed( 1 )}M`
	if ( count >= 1_000 ) return `${( count / 1_000 ).toFixed( 1 )}K`
	return String( count )

}

const pressureCode = ( level: MemoryPressureLevel ): string => {

	switch ( level ) {

		case 'normal' : return '32'
		case 'warning' : return '33'
		case 'critical' : return '31'
		default : return '2'

	}

}

const pressureLabel = ( level: MemoryPressureLevel ): string => level.toUpperCase()

/**
 * Formats a number of seconds as a compact uptime string.
 *
 * @param   {number} seconds - Uptime in seconds.
 * @returns {string}         Uptime string.
 */
export const formatUptime = ( seconds: number ): string => {

	const totalMinutes    = Math.floor( seconds / 60 )
	const days            = Math.floor( totalMinutes / ( 60 * 24 ) )
	const hours           = Math.floor( ( totalMinutes % ( 60 * 24 ) ) / 60 )
	const minutes         = totalMinutes % 60
	const parts: string[] = []

	if ( days ) parts.push( `${days}d` )
	if ( hours || days ) parts.push( `${hours}h` )
	parts.push( `${minutes}m` )

	return parts.join( ' ' )

}

const renderBar = (
	percent: number,
	width: number,
	code: string,
	color: boolean,
): string => {

	const clamped = Math.max( 0, Math.min( 100, percent ) )
	const filled  = Math.round( ( clamped / 100 ) * width )
	const empty   = Math.max( 0, width - filled )
	const bar     = colorize( '█'.repeat( filled ) + '░'.repeat( empty ), code, color )

	return `[${bar}]`

}

/**
 * Formats the process table.
 *
 * @param   {ProcessInfo[]} processes - Process rows.
 * @param   {FormatOptions} [options] - Formatting options.
 * @returns {string}                  Formatted table.
 */
export const formatProcesses = (
	processes: ProcessInfo[],
	options: FormatOptions = {},
): string => {

	const color = options.color ?? false
	const width = Math.max( 80, options.width ?? 120 )

	const header = [
		'PID'.padStart( 7 ),
		'CPU%'.padStart( 6 ),
		'MEM%'.padStart( 6 ),
		'RSS'.padStart( 10 ),
		'STATE'.padEnd( 9 ),
		'ELAPSED'.padStart( 10 ),
		'COMMAND',
	].join( '  ' )

	const lines = [ bold( header, color ) ]

	if ( !processes.length ) {

		lines.push( dim( '(no processes)', color ) )
		return lines.join( '\n' )

	}

	const fixedWidth   = 7 + 6 + 6 + 10 + 9 + 10 + 6 * 2
	const commandWidth = Math.max( 16, width - fixedWidth )

	for ( const proc of processes ) {

		const command = proc.command.length > commandWidth
			? `${proc.command.slice( 0, commandWidth - 1 )}…`
			: proc.command

		lines.push( [
			String( proc.pid ).padStart( 7 ),
			formatPercent( proc.cpuPercent ).padStart( 6 ),
			formatPercent( proc.memPercent ).padStart( 6 ),
			formatSize( proc.rssBytes ).padStart( 10 ),
			proc.state.padEnd( 9 ),
			proc.elapsed.padStart( 10 ),
			command,
		].join( '  ' ) )

	}

	return lines.join( '\n' )

}

/**
 * Formats a complete system snapshot.
 *
 * @param   {SystemSnapshot} snapshot  - System snapshot.
 * @param   {FormatOptions}  [options] - Formatting options.
 * @returns {string}                   Formatted output.
 */
export const formatSnapshot = (
	snapshot: SystemSnapshot,
	options: FormatOptions = {},
): string => {

	const color           = options.color ?? false
	const width           = Math.max( 80, options.width ?? 120 )
	const {
		cpu, memory, swap, disk, network, processCounts,
	} = snapshot
	const lines: string[] = []

	const cpuBar = renderBar( cpu.usage, 16, '36', color )
	lines.push(
		`${label( 'CPU', color )}${formatPercent( cpu.usage ).padStart( 6 )}  ${cpuBar}  `
		+ `user ${formatPercent( cpu.user )} / sys ${formatPercent( cpu.system )} / idle ${formatPercent( cpu.idle )}  `
		+ dim( `load ${snapshot.loadAverage.one.toFixed( 2 )} ${snapshot.loadAverage.five.toFixed( 2 )} ${snapshot.loadAverage.fifteen.toFixed( 2 )}`, color ),
	)

	const pressureColor = pressureCode( memory.pressure.level )
	const memoryBar     = renderBar( memory.usedPercent, 16, pressureColor, color )
	const pressureText  = memory.pressure.freePercent !== null
		? `${memory.pressure.level === 'normal' ? 'normal' : pressureLabel( memory.pressure.level )} (${memory.pressure.freePercent}% free)`
		: memory.pressure.level

	lines.push(
		`${label( 'Memory', color )}${formatSize( memory.usedBytes )} / ${formatSize( memory.totalBytes )} `
		+ `(${formatPercent( memory.usedPercent )})  ${memoryBar}  `
		+ `pressure ${colorize( pressureText, pressureColor, color )}`,
	)

	const swapBar = renderBar( swap.usedPercent, 16, '35', color )
	lines.push(
		`${label( 'Swap', color )}${formatSize( swap.usedBytes )} / ${formatSize( swap.totalBytes )} `
		+ `(${formatPercent( swap.usedPercent )})  ${swapBar}${swap.encrypted ? dim( '  encrypted', color ) : ''}`,
	)

	const diskParts: string[] = []
	if ( disk.readBytes !== null || disk.writeBytes !== null ) {

		diskParts.push( `${formatSize( disk.readBytes )} read / ${formatSize( disk.writeBytes )} written` )
		if ( disk.readOps !== null || disk.writeOps !== null )
			diskParts.push( `${formatCount( disk.readOps ?? 0 )} read ops / ${formatCount( disk.writeOps ?? 0 )} write ops` )

	}

	for ( const device of disk.devices ) {

		diskParts.push( `${device.device}: ${device.transfersPerSecond} tps · ${device.megabytesPerSecond.toFixed( 2 )} MB/s` )

	}

	lines.push( `${label( 'Disk', color )}${diskParts.length ? diskParts.join( ' · ' ) : 'no disk activity data'}` )

	const networkParts: string[] = []
	if ( network.interfaces.length ) {

		const rate              = network.totalRateIn !== undefined && network.totalRateOut !== undefined
			? `  now ↓ ${formatRate( network.totalRateIn )} / ↑ ${formatRate( network.totalRateOut )}`
			: ''
		const sortedInterfaces  = [ ...network.interfaces ]
			.sort( ( a, b ) => ( b.bytesIn + b.bytesOut ) - ( a.bytesIn + a.bytesOut ) )
		const visibleInterfaces = sortedInterfaces.slice( 0, 3 )
		const extraInterfaces   = sortedInterfaces.length - visibleInterfaces.length
		const interfaceNames    = visibleInterfaces.map( item => item.name ).join( ', ' )
			+ ( extraInterfaces > 0 ? ` +${extraInterfaces}` : '' )
		networkParts.push(
			`↓ ${formatSize( network.totalBytesIn )} / ↑ ${formatSize( network.totalBytesOut )} `
			+ `(${formatCount( network.totalPacketsIn )} in / ${formatCount( network.totalPacketsOut )} out)${rate}  `
			+ dim( interfaceNames, color ),
		)

	}
	else networkParts.push( 'no active network interfaces' )

	lines.push( `${label( 'Network', color )}${networkParts.join( ' · ' )}` )

	lines.push(
		`${label( 'Procs', color )}${processCounts.total} total (${processCounts.running} running, `
		+ `${processCounts.sleeping} sleeping, ${processCounts.threads} threads)`,
	)

	lines.push( '', formatProcesses( snapshot.processes, {
		color,
		width,
	} ) )

	return lines.join( '\n' )

}

/**
 * Formats detailed memory information.
 *
 * @param   {MemoryInfo}    memory    - Memory information.
 * @param   {FormatOptions} [options] - Formatting options.
 * @returns {string}                  Formatted output.
 */
export const formatMemory = (
	memory: MemoryInfo,
	options: FormatOptions = {},
): string => {

	const color           = options.color ?? false
	const lines: string[] = []
	const pCode           = pressureCode( memory.pressure.level )
	const pText           = memory.pressure.freePercent !== null
		? `${pressureLabel( memory.pressure.level )} (${memory.pressure.freePercent}% free)`
		: pressureLabel( memory.pressure.level )

	lines.push(
		`${bold( 'Total', color )}      ${formatSize( memory.totalBytes )}`,
		`${bold( 'Used', color )}       ${formatSize( memory.usedBytes )} (${formatPercent( memory.usedPercent )})  `
		+ renderBar( memory.usedPercent, 20, pCode, color ),
		`${bold( 'Available', color )}  ${formatSize( memory.availableBytes )} (${formatPercent( memory.availablePercent )})`,
		`${bold( 'Pressure', color )}   ${colorize( pText, pCode, color )}`,
	)

	const pressureDetails: string[] = []
	if ( memory.pressure.swapins !== null ) pressureDetails.push( `swapins ${memory.pressure.swapins}` )
	if ( memory.pressure.swapouts !== null ) pressureDetails.push( `swapouts ${memory.pressure.swapouts}` )
	if ( memory.pressure.pageins !== null ) pressureDetails.push( `pageins ${memory.pressure.pageins}` )
	if ( memory.pressure.pageouts !== null ) pressureDetails.push( `pageouts ${memory.pressure.pageouts}` )
	if ( pressureDetails.length ) lines.push( `         ${dim( pressureDetails.join( ' · ' ), color )}` )

	const pages                        = memory.pages
	const pageBytes                    = ( pages: number ) => formatSize( pages * memory.pageSize )
	const pageRows: [string, number][] = [
		[ 'active', pages.active ],
		[ 'inactive', pages.inactive ],
		[ 'speculative', pages.speculative ],
		[ 'wired', pages.wired ],
		[ 'purgeable', pages.purgeable ],
		[ 'compressor', pages.compressor ],
		[ 'stored in compressor', pages.storedInCompressor ],
		[ 'file-backed', pages.fileBacked ],
		[ 'anonymous', pages.anonymous ],
		[ 'throttled', pages.throttled ],
		[ 'free', pages.free ],
	]

	lines.push( '', bold( `VM pages (${formatBytes( memory.pageSize )} each)`, color ) )
	for ( const [ name, count ] of pageRows )
		lines.push( `  ${name.padEnd( 20 )} ${pageBytes( count ).padStart( 12 )}  ${dim( `(${count} pages)`, color )}` )

	return lines.join( '\n' )

}
