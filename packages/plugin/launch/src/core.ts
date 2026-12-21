import { run } from '@umac-js/utils'
import {
	readdir,
	readFile,
} from 'node:fs/promises'
import { homedir } from 'node:os'
import {
	basename,
	join,
} from 'node:path'

export type LaunchScope = 'user' | 'system' | 'all'

export type LaunchScopeName = 'user' | 'system'

export type CalendarInterval = {
	Month?   : number
	Day?     : number
	Weekday? : number
	Hour?    : number
	Minute?  : number
}

export type LaunchctlEntry = {
	pid          : number | null
	lastExitCode : number | null
}

export type LaunchctlMap = Map<string, LaunchctlEntry>

export type LaunchAgent = {
	label                  : string
	path                   : string
	scope                  : LaunchScopeName
	program?               : string
	programArguments       : string[]
	runAtLoad              : boolean
	startInterval?         : number
	startCalendarInterval? : CalendarInterval | CalendarInterval[]
	standardOutPath?       : string
	standardErrorPath?     : string
	loaded                 : boolean
	pid                    : number | null
	lastExitCode           : number | null
}

export type LaunchStatus = {
	label        : string
	path         : string | null
	loaded       : boolean
	pid          : number | null
	lastExitCode : number | null
}

export type LaunchAction = 'load' | 'unload' | 'start' | 'stop'

export type LaunchActionResult = {
	label        : string
	path         : string
	action       : LaunchAction
	domain       : string
	requiresSudo : boolean
	fallback     : boolean
}

export type LaunchLog = {
	path   : string
	exists : boolean
	lines  : string[]
}

export type LaunchLogs = {
	label  : string
	path   : string
	stdout : LaunchLog | null
	stderr : LaunchLog | null
}

const decodeXml = ( value: string ) => value
	.replace( /&lt;/g, '<' )
	.replace( /&gt;/g, '>' )
	.replace( /&quot;/g, '"' )
	.replace( /&apos;/g, '\'' )
	.replace( /&amp;/g, '&' )

const escapeRegExp = ( value: string ) => value.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' )

const getStringValue = ( xml: string, key: string ): string | undefined => {

	const pattern = new RegExp( `<key>\\s*${escapeRegExp( key )}\\s*</key>\\s*<string>([\\s\\S]*?)</string>` )
	const match   = pattern.exec( xml )
	if ( !match ) return undefined
	return decodeXml( match[1] )

}

const getBooleanValue = ( xml: string, key: string ): boolean => {

	const pattern = new RegExp( `<key>\\s*${escapeRegExp( key )}\\s*</key>\\s*<true\\s*/>` )
	return pattern.test( xml )

}

const getIntegerValue = ( xml: string, key: string ): number | undefined => {

	const pattern = new RegExp( `<key>\\s*${escapeRegExp( key )}\\s*</key>\\s*<integer>\\s*(-?\\d+)\\s*</integer>` )
	const match   = pattern.exec( xml )
	if ( !match ) return undefined
	return Number( match[1] )

}

const getProgramArguments = ( xml: string ): string[] => {

	const block = /<key>\s*ProgramArguments\s*<\/key>\s*<array>([\s\S]*?)<\/array>/.exec( xml )
	if ( !block ) return []

	const args: string[] = []
	for ( const match of block[1].matchAll( /<string>([\s\S]*?)<\/string>/g ) )
		args.push( decodeXml( match[1] ) )
	return args

}

const parseCalendarIntervalDict = ( dict: string ): CalendarInterval => {

	const interval: CalendarInterval = {}
	const keys                       = [
		'Month',
		'Day',
		'Weekday',
		'Hour',
		'Minute',
	] as const

	for ( const key of keys ) {

		const value = getIntegerValue( dict, key )
		if ( value !== undefined ) interval[key] = value

	}

	return interval

}

const getStartCalendarInterval = ( xml: string ): CalendarInterval | CalendarInterval[] | undefined => {

	const match = /<key>\s*StartCalendarInterval\s*<\/key>\s*(<array>[\s\S]*?<\/array>|<dict>[\s\S]*?<\/dict>)/.exec( xml )
	if ( !match ) return undefined

	const value = match[1].trim()
	if ( value.startsWith( '<array>' ) ) {

		const intervals: CalendarInterval[] = []
		for ( const dict of value.matchAll( /<dict>([\s\S]*?)<\/dict>/g ) )
			intervals.push( parseCalendarIntervalDict( dict[1] ) )
		return intervals

	}

	return parseCalendarIntervalDict( value )

}

/**
 * Parses `launchctl list` output into a map keyed by job label.
 *
 * @param   {string}       stdout - Raw `launchctl list` output.
 * @returns {LaunchctlMap}        Parsed jobs by label.
 */
export const parseLaunchctlList = ( stdout: string ): LaunchctlMap => {

	const map = new Map<string, LaunchctlEntry>()

	for ( const line of stdout.split( /\r?\n/ ) ) {

		const trimmed = line.trim()
		if ( !trimmed ) continue

		const match = /^(\S+)\s+(\S+)\s+(.+)$/.exec( trimmed )
		if ( !match ) continue

		const [
			, rawPid,
			rawStatus,
			rawLabel,
		] = match
		if ( rawPid === 'PID' || rawLabel === 'Label' ) continue
		if ( rawPid !== '-' && !/^\d+$/.test( rawPid ) ) continue
		if ( rawStatus !== '-' && !/^-?\d+$/.test( rawStatus ) ) continue

		const pid          = rawPid === '-' ? null : Number( rawPid )
		const lastExitCode = rawStatus === '-' ? null : Number( rawStatus )
		map.set( rawLabel.trim(), {
			pid,
			lastExitCode,
		} )

	}

	return map

}

/**
 * Parses a launchd plist XML string into a launch agent description.
 *
 * @param   {string}          xml         - Plist XML content.
 * @param   {string}          path        - Path of the plist file.
 * @param   {LaunchScopeName} [scope]     - Scope of the plist (user or system).
 * @param   {LaunchctlMap}    [launchctl] - Current launchctl jobs.
 * @returns {LaunchAgent}                 Parsed agent.
 */
export const parsePlist = (
	xml: string,
	path: string,
	scope: LaunchScopeName = 'user',
	launchctl: LaunchctlMap = new Map(),
): LaunchAgent => {

	const label            = getStringValue( xml, 'Label' )?.trim() || basename( path, '.plist' )
	const program          = getStringValue( xml, 'Program' )
	const parsedArgs       = getProgramArguments( xml )
	const programArguments = parsedArgs.length > 0
		? parsedArgs
		: program
			? [ program ]
			: []

	const runAtLoad             = getBooleanValue( xml, 'RunAtLoad' )
	const startInterval         = getIntegerValue( xml, 'StartInterval' )
	const startCalendarInterval = getStartCalendarInterval( xml )
	const standardOutPath       = getStringValue( xml, 'StandardOutPath' )
	const standardErrorPath     = getStringValue( xml, 'StandardErrorPath' )

	const entry = launchctl.get( label )

	const agent: LaunchAgent = {
		label,
		path,
		scope,
		programArguments,
		runAtLoad,
		loaded       : Boolean( entry ),
		pid          : entry?.pid ?? null,
		lastExitCode : entry?.lastExitCode ?? null,
	}

	if ( program ) agent.program = program
	if ( startInterval !== undefined ) agent.startInterval = startInterval
	if ( startCalendarInterval !== undefined ) agent.startCalendarInterval = startCalendarInterval
	if ( standardOutPath !== undefined ) agent.standardOutPath = standardOutPath
	if ( standardErrorPath !== undefined ) agent.standardErrorPath = standardErrorPath

	return agent

}

const getDirs = ( scope: LaunchScope ) => {

	const dirs: {
		dir   : string
		scope : LaunchScopeName
	}[] = []

	const userDir = join( homedir(), 'Library', 'LaunchAgents' )

	if ( scope === 'user' || scope === 'all' )
		dirs.push( {
			dir   : userDir,
			scope : 'user',
		} )

	if ( scope === 'system' || scope === 'all' ) {

		dirs.push(
			{
				dir   : '/Library/LaunchAgents',
				scope : 'system',
			},
			{
				dir   : '/Library/LaunchDaemons',
				scope : 'system',
			},
		)

	}

	return dirs

}

const resolveScope = ( path: string ): LaunchScopeName => {

	if ( path.startsWith( '/Library/LaunchDaemons/' ) || path.startsWith( '/Library/LaunchAgents/' ) )
		return 'system'
	return 'user'

}

const isSystemDomain = ( path: string ) => path.startsWith( '/Library/LaunchDaemons/' )

const validatePositiveInteger = ( value: number, name: string ): number => {

	if ( !Number.isInteger( value ) || value < 1 )
		throw new Error( `${name} must be a positive integer.` )
	return value

}

export class Launch {

	protected getUid(): number {

		return typeof process.getuid === 'function' ? process.getuid() : 0

	}

	protected async _launchctlList(): Promise<LaunchctlMap> {

		const result = await run( 'launchctl', [ 'list' ] )
		if ( result.failed ) return new Map()
		return parseLaunchctlList( result.stdout )

	}

	protected async _runLaunchctl( args: string[], sudo: boolean ) {

		if ( sudo ) return await run( 'sudo', [ 'launchctl', ...args ] )
		return await run( 'launchctl', args )

	}

	protected async _scan( scope: LaunchScope, launchctl: LaunchctlMap ): Promise<LaunchAgent[]> {

		const agents: LaunchAgent[] = []

		for ( const {
			dir, scope: dirScope,
		} of getDirs( scope ) ) {

			let files: string[]
			try {

				files = await readdir( dir )

			}
			catch {

				continue

			}

			for ( const file of files ) {

				if ( !file.endsWith( '.plist' ) ) continue

				const fullPath = join( dir, file )
				try {

					const xml = await readFile( fullPath, 'utf8' )
					agents.push( parsePlist( xml, fullPath, dirScope, launchctl ) )

				}
				catch {

					continue

				}

			}

		}

		return agents.sort( ( a, b ) => a.label.localeCompare( b.label ) )

	}

	protected async _findAgent( identifier: string, launchctl: LaunchctlMap ): Promise<LaunchAgent> {

		const isPath = identifier.endsWith( '.plist' ) || identifier.includes( '/' )

		if ( isPath ) {

			try {

				const xml = await readFile( identifier, 'utf8' )
				return parsePlist( xml, identifier, resolveScope( identifier ), launchctl )

			}
			catch {

				throw new Error( `Launch agent plist not found or unreadable: ${identifier}` )

			}

		}

		const agents = await this._scan( 'all', launchctl )
		const agent  = agents.find( item => item.label === identifier )
		if ( !agent ) throw new Error( `Launch agent not found: ${identifier}` )
		return agent

	}

	protected getDomain( path: string ): {
		domain       : string
		requiresSudo : boolean
	} {

		if ( isSystemDomain( path ) ) return {
			domain       : 'system',
			requiresSudo : true,
		}

		const requiresSudo = resolveScope( path ) === 'system'
		return {
			domain : `gui/${this.getUid()}`,
			requiresSudo,
		}

	}

	/**
	 * Lists launch agents and daemons found on disk, combined with `launchctl list`.
	 *
	 * @param   {LaunchScope}            [scope] - `user` (default), `system` or `all`.
	 * @returns {Promise<LaunchAgent[]>}         Parsed agents sorted by label.
	 */
	async list( scope: LaunchScope = 'user' ): Promise<LaunchAgent[]> {

		if ( ![
			'user',
			'system',
			'all',
		].includes( scope ) )
			throw new Error( `Invalid scope "${scope}". Use user, system or all.` )

		const launchctl = await this._launchctlList()
		return await this._scan( scope, launchctl )

	}

	/**
	 * Returns detailed information for a launch agent by label or plist path.
	 *
	 * @param   {string}               identifier - Job label or plist path.
	 * @returns {Promise<LaunchAgent>}            Agent details.
	 */
	async info( identifier: string ): Promise<LaunchAgent> {

		const launchctl = await this._launchctlList()
		return await this._findAgent( identifier, launchctl )

	}

	/**
	 * Returns the launchd status for a job label or plist path.
	 *
	 * @param   {string}                identifier - Job label or plist path.
	 * @returns {Promise<LaunchStatus>}            Loaded state, PID and last exit code.
	 */
	async status( identifier: string ): Promise<LaunchStatus> {

		const launchctl = await this._launchctlList()
		const entry     = launchctl.get( identifier )

		try {

			const agent = await this._findAgent( identifier, launchctl )
			return {
				label        : agent.label,
				path         : agent.path,
				loaded       : agent.loaded,
				pid          : agent.pid,
				lastExitCode : agent.lastExitCode,
			}

		}
		catch ( error ) {

			if ( entry ) {

				return {
					label        : identifier,
					path         : null,
					loaded       : true,
					pid          : entry.pid,
					lastExitCode : entry.lastExitCode,
				}

			}

			throw error

		}

	}

	/**
	 * Loads a launch agent using `launchctl bootstrap`, falling back to `launchctl load -w`.
	 *
	 * @param   {string}                      identifier - Job label or plist path.
	 * @returns {Promise<LaunchActionResult>}            Load result.
	 */
	async load( identifier: string ): Promise<LaunchActionResult> {

		const launchctl = await this._launchctlList()
		const agent     = await this._findAgent( identifier, launchctl )
		const {
			domain, requiresSudo,
		} = this.getDomain( agent.path )

		const bootstrap = await this._runLaunchctl( [
			'bootstrap',
			domain,
			agent.path,
		], requiresSudo )

		let fallback = false
		if ( bootstrap.failed ) {

			const loadResult = await this._runLaunchctl( [
				'load',
				'-w',
				agent.path,
			], requiresSudo )
			if ( loadResult.failed ) {

				const detail = ( bootstrap.stderr || bootstrap.stdout || loadResult.stderr || loadResult.stdout ).trim()
				throw new Error( `Could not load ${agent.label}.${detail ? ` ${detail}` : ''}${requiresSudo ? ' System jobs may require sudo privileges.' : ''}` )

			}
			fallback = true

		}

		return {
			label  : agent.label,
			path   : agent.path,
			action : 'load',
			domain,
			requiresSudo,
			fallback,
		}

	}

	/**
	 * Unloads a launch agent using `launchctl bootout`, falling back to `launchctl unload -w`.
	 *
	 * @param   {string}                      identifier - Job label or plist path.
	 * @returns {Promise<LaunchActionResult>}            Unload result.
	 */
	async unload( identifier: string ): Promise<LaunchActionResult> {

		const launchctl = await this._launchctlList()
		const agent     = await this._findAgent( identifier, launchctl )
		const {
			domain, requiresSudo,
		} = this.getDomain( agent.path )
		const target    = domain === 'system' ? `system/${agent.label}` : `${domain}/${agent.label}`

		const bootout = await this._runLaunchctl( [ 'bootout', target ], requiresSudo )

		let fallback = false
		if ( bootout.failed ) {

			const unloadResult = await this._runLaunchctl( [
				'unload',
				'-w',
				agent.path,
			], requiresSudo )
			if ( unloadResult.failed ) {

				const detail = ( bootout.stderr || bootout.stdout || unloadResult.stderr || unloadResult.stdout ).trim()
				throw new Error( `Could not unload ${agent.label}.${detail ? ` ${detail}` : ''}${requiresSudo ? ' System jobs may require sudo privileges.' : ''}` )

			}
			fallback = true

		}

		return {
			label  : agent.label,
			path   : agent.path,
			action : 'unload',
			domain,
			requiresSudo,
			fallback,
		}

	}

	/**
	 * Starts a loaded launch agent using `launchctl kickstart -k`.
	 *
	 * @param   {string}                      identifier - Job label or plist path.
	 * @returns {Promise<LaunchActionResult>}            Start result.
	 */
	async start( identifier: string ): Promise<LaunchActionResult> {

		const launchctl = await this._launchctlList()
		const agent     = await this._findAgent( identifier, launchctl )
		const {
			domain, requiresSudo,
		} = this.getDomain( agent.path )
		const target    = domain === 'system' ? `system/${agent.label}` : `${domain}/${agent.label}`

		const result = await this._runLaunchctl( [
			'kickstart',
			'-k',
			target,
		], requiresSudo )

		if ( result.failed ) {

			const detail = ( result.stderr || result.stdout ).trim()
			throw new Error( `Could not start ${agent.label}.${detail ? ` ${detail}` : ''}${requiresSudo ? ' System jobs may require sudo privileges.' : ''}` )

		}

		return {
			label    : agent.label,
			path     : agent.path,
			action   : 'start',
			domain,
			requiresSudo,
			fallback : false,
		}

	}

	/**
	 * Stops a loaded launch agent by sending SIGTERM with `launchctl kill`.
	 *
	 * @param   {string}                      identifier - Job label or plist path.
	 * @returns {Promise<LaunchActionResult>}            Stop result.
	 */
	async stop( identifier: string ): Promise<LaunchActionResult> {

		const launchctl = await this._launchctlList()
		const agent     = await this._findAgent( identifier, launchctl )
		const {
			domain, requiresSudo,
		} = this.getDomain( agent.path )
		const target    = domain === 'system' ? `system/${agent.label}` : `${domain}/${agent.label}`

		const result = await this._runLaunchctl( [
			'kill',
			'SIGTERM',
			target,
		], requiresSudo )

		if ( result.failed ) {

			const detail = ( result.stderr || result.stdout ).trim()
			throw new Error( `Could not stop ${agent.label}.${detail ? ` ${detail}` : ''}${requiresSudo ? ' System jobs may require sudo privileges.' : ''}` )

		}

		return {
			label    : agent.label,
			path     : agent.path,
			action   : 'stop',
			domain,
			requiresSudo,
			fallback : false,
		}

	}

	/**
	 * Reads the last lines of StandardOutPath and StandardErrorPath logs.
	 *
	 * @param   {string}              identifier - Job label or plist path.
	 * @param   {number}              [lines]    - Number of trailing lines (default 20).
	 * @returns {Promise<LaunchLogs>}            Log paths and lines.
	 */
	async logs( identifier: string, lines = 20 ): Promise<LaunchLogs> {

		validatePositiveInteger( lines, 'Lines' )

		const launchctl = await this._launchctlList()
		const agent     = await this._findAgent( identifier, launchctl )

		const readLog = async ( path?: string ): Promise<LaunchLog | null> => {

			if ( !path ) return null

			try {

				const content = await readFile( path, 'utf8' )
				const all     = content.split( /\r?\n/ )
				if ( all.length > 0 && all[all.length - 1] === '' ) all.pop()

				return {
					path,
					exists : true,
					lines  : all.slice( -lines ),
				}

			}
			catch ( error ) {

				const code = ( error as NodeJS.ErrnoException ).code
				if ( code === 'ENOENT' ) {

					return {
						path,
						exists : false,
						lines  : [],
					}

				}

				throw error

			}

		}

		return {
			label  : agent.label,
			path   : agent.path,
			stdout : await readLog( agent.standardOutPath ),
			stderr : await readLog( agent.standardErrorPath ),
		}

	}

}
