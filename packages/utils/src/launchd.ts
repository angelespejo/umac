import { existsSync } from 'node:fs'
import {
	mkdir,
	rm,
	writeFile,
} from 'node:fs/promises'
import { dirname } from 'node:path'
import process     from 'node:process'

import { run } from './exec'
import {
	getHomeDir,
	joinPath,
} from './sys'

export type CalendarInterval = {
	Month?   : number
	Day?     : number
	Weekday? : number
	Hour?    : number
	Minute?  : number
}

export type ScheduleAgentOptions = {
	label          : string
	args           : string[]
	intervals      : CalendarInterval[]
	runAtLoad?     : boolean
	standardOut?   : string
	standardError? : string
}

const escapeXml = ( value: string ) =>
	value
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' )
		.replace( /"/g, '&quot;' )
		.replace( /'/g, '&apos;' )

export const AGENT_PREFIX = 'com.umac.'

export const userAgentsDir = () => joinPath( getHomeDir(), 'Library/LaunchAgents' )

export const agentPlistPath = ( label: string ) =>
	joinPath( userAgentsDir(), `${label.startsWith( AGENT_PREFIX ) ? label : AGENT_PREFIX + label}.plist` )

/**
 * Returns the command used to invoke the current umac CLI from background jobs.
 *
 * @returns {Promise<string[]>} Program and leading arguments.
 */
export const resolveCliCommand = async (): Promise<string[]> => {

	if ( process.env.UMAC_BIN ) return [ process.env.UMAC_BIN ]
	const which = await run( 'which', [ 'umac' ] )
	if ( which.code === 0 && which.stdout.trim() ) return [ which.stdout.trim() ]

	const script = process.argv[1]
	if ( script && existsSync( script ) ) {

		if ( script.endsWith( '.ts' ) )
			return [
				'npx',
				'tsx',
				script,
			]

		return [ process.execPath, script ]

	}

	return [ process.execPath ]

}

export const renderLaunchAgent = ( options: ScheduleAgentOptions & { programArgs: string[] } ) => {

	const intervalXml = options.intervals.map( interval => {

		const keys = Object.entries( interval )
			.filter( ( [ , value ] ) => typeof value === 'number' )
			.map( ( [ key, value ] ) => `\t\t\t<key>${key}</key>\n\t\t\t<integer>${value}</integer>` )
			.join( '\n' )

		return `\t\t<dict>\n${keys}\n\t\t</dict>`

	} ).join( '\n' )

	const argsXml = options.programArgs
		.map( arg => `\t\t<string>${escapeXml( arg )}</string>` )
		.join( '\n' )

	return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>${escapeXml( options.label.startsWith( AGENT_PREFIX ) ? options.label : AGENT_PREFIX + options.label )}</string>
	<key>ProgramArguments</key>
	<array>
${argsXml}
	</array>
	<key>RunAtLoad</key>
	<${options.runAtLoad ? 'true' : 'false'}/>
	<key>StartCalendarInterval</key>
	<array>
${intervalXml}
	</array>
${options.standardOut ? `\t<key>StandardOutPath</key>\n\t<string>${escapeXml( options.standardOut )}</string>\n` : ''}${options.standardError ? `\t<key>StandardErrorPath</key>\n\t<string>${escapeXml( options.standardError )}</string>\n` : ''}</dict>
</plist>
`

}

/**
 * Writes and loads a per-user LaunchAgent that runs `umac <args>` on a schedule.
 *
 * @param   {ScheduleAgentOptions}                   options - Agent definition.
 * @returns {Promise<{label: string, path: string}>}         Agent label and plist path.
 */
export const createScheduleAgent = async ( options: ScheduleAgentOptions ) => {

	const label       = options.label.startsWith( AGENT_PREFIX ) ? options.label : AGENT_PREFIX + options.label
	const cli         = await resolveCliCommand()
	const programArgs = [ ...cli, ...options.args ]
	const path        = agentPlistPath( label )
	const content     = renderLaunchAgent( {
		...options,
		label,
		programArgs,
	} )

	await mkdir( dirname( path ), { recursive: true } )
	await run( 'launchctl', [ 'unload', path ] )
	await writeFile( path, content, 'utf8' )
	const loaded = await run( 'launchctl', [
		'load',
		'-w',
		path,
	] )
	if ( loaded.failed ) throw new Error( loaded.stderr.trim() || `Could not load LaunchAgent ${label}` )

	return {
		label,
		path,
	}

}

/**
 * Unloads and removes a per-user LaunchAgent.
 *
 * @param   {string}                                     label - Agent label.
 * @returns {Promise<{label: string, removed: boolean}>}       Removal result.
 */
export const removeScheduleAgent = async ( label: string ) => {

	const full = label.startsWith( AGENT_PREFIX ) ? label : AGENT_PREFIX + label
	const path = agentPlistPath( full )
	await run( 'launchctl', [
		'unload',
		'-w',
		path,
	] )
	await rm( path, { force: true } )

	return {
		label   : full,
		removed : true,
	}

}

export const parseTime = ( value: string ): {
	hour   : number
	minute : number
} => {

	const match = value.trim().match( /^(\d{1,2}):(\d{2})$/ )
	if ( !match ) throw new Error( `Invalid time "${value}". Use HH:MM (24h).` )
	const hour   = Number( match[1] )
	const minute = Number( match[2] )
	if ( hour < 0 || hour > 23 || minute < 0 || minute > 59 )
		throw new Error( `Invalid time "${value}". Use HH:MM (24h).` )
	return {
		hour,
		minute,
	}

}
