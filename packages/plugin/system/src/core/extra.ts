import { run }        from '@umac-js/utils'
import {
	spawn,
	type ChildProcess,
} from 'node:child_process'
import os from 'node:os'

export type UptimeInfo = {
	uptimeSeconds : number
	uptime        : string
	bootTime      : string | null
	loadAverage   : number[]
}

export const formatDuration = ( seconds: number ): string => {

	const total           = Math.max( 0, Math.floor( seconds ) )
	const days            = Math.floor( total / 86400 )
	const hours           = Math.floor( ( total % 86400 ) / 3600 )
	const mins            = Math.floor( ( total % 3600 ) / 60 )
	const secs            = total % 60
	const parts: string[] = []
	if ( days ) parts.push( `${days}d` )
	if ( hours ) parts.push( `${hours}h` )
	if ( mins ) parts.push( `${mins}m` )
	parts.push( `${secs}s` )
	return parts.join( ' ' )

}

export class Uptime {

	async info(): Promise<UptimeInfo> {

		const uptimeSeconds         = os.uptime()
		const boot                  = await run( 'sysctl', [ '-n', 'kern.boottime' ] )
		let bootTime: string | null = null
		if ( !boot.failed ) {

			const match = boot.stdout.match( /sec\s*=\s*(\d+)/ )
			if ( match ) bootTime = new Date( Number( match[1] ) * 1000 ).toISOString()

		}

		const loadAverage = os.loadavg().map( value => Math.round( value * 100 ) / 100 )
		return {
			uptimeSeconds : Math.round( uptimeSeconds ),
			uptime        : formatDuration( uptimeSeconds ),
			bootTime,
			loadAverage,
		}

	}

}

export class KeepAwake {

	#child : ChildProcess | undefined

	get pid() {

		return this.#child?.pid

	}

	buildArgs( options: {
		duration? : number
		pid?      : number
		display?  : boolean
		idle?     : boolean
		disk?     : boolean
		system?   : boolean
	} = {} ): string[] {

		const args: string[] = []
		if ( options.display ) args.push( '-d' )
		if ( options.idle !== false ) args.push( '-i' )
		if ( options.disk ) args.push( '-m' )
		if ( options.system ) args.push( '-s' )
		if ( options.pid ) args.push( '-w', String( options.pid ) )
		if ( options.duration ) args.push( '-t', String( options.duration ) )
		return args

	}

	start( options: {
		duration?   : number
		pid?        : number
		display?    : boolean
		idle?       : boolean
		disk?       : boolean
		system?     : boolean
		background? : boolean
	} = {} ): {
		pid   : number | undefined
		args  : string[]
		wait  : () => Promise<number>
		unref : () => void
	} {

		const args  = this.buildArgs( options )
		const child = spawn( 'caffeinate', args, {
			stdio    : options.background ? 'ignore' : 'inherit',
			detached : Boolean( options.background ),
		} )
		this.#child = child
		const wait  = () => new Promise<number>( resolve => {

			child.on( 'error', () => resolve( 127 ) )
			child.on( 'close', code => resolve( code ?? 0 ) )

		} )

		if ( options.background ) child.unref()

		return {
			pid   : child.pid,
			args,
			wait,
			unref : () => child.unref(),
		}

	}

	async status(): Promise<{
		active : boolean
		pids   : number[]
	}> {

		const result = await run( 'pgrep', [ '-x', 'caffeinate' ] )
		const pids   = result.failed
			? []
			: result.stdout.split( '\n' ).map( line => Number( line.trim() ) ).filter( Number.isFinite )
		return {
			active : pids.length > 0,
			pids,
		}

	}

}

export const getTemperatureSummary = async () => {

	const result = await run( 'osx-cpu-temp', [] )
	if ( !result.failed ) return result.stdout.trim()
	return null

}
