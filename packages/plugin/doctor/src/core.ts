import {
	commandExists,
	existsFile,
	getArch,
	getHomeDir,
	getPlatform,
	getTempDir,
	joinPath,
	PATH,
	removeFileIfExist,
	run,
} from '@umac-js/utils'

import {
	CHECK_GROUP,
	type CheckGroup,
	name,
	PERMISSION_PANES,
	version,
} from './const'

import type { ExecResult } from '@umac-js/utils'

export type CheckStatus = 'ok' | 'warn' | 'fail' | 'skip'

export type CheckResult = {
	id     : string
	group  : CheckGroup
	label  : string
	status : CheckStatus
	detail : string
	hint?  : string
	pane?  : string
}

const PROBE_TIMEOUT = 3000

const probe = ( bin: string, args: string[], timeout = PROBE_TIMEOUT ): Promise<ExecResult> =>
	run( bin, args, { timeout } )

const check = (
	group: CheckGroup,
	id: string,
	label: string,
	status: CheckStatus,
	detail: string,
	extra: Pick<CheckResult, 'hint' | 'pane'> = {},
): CheckResult => ( {
	group,
	id,
	label,
	status,
	detail,
	...extra,
} )

export class Doctor {

	async #environment(): Promise<CheckResult[]> {

		const results: CheckResult[] = []
		const plat                   = await getPlatform()
		const arch                   = getArch()

		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'platform',
			'macOS',
			plat === 'macos' ? 'ok' : 'fail',
			plat,
			plat === 'macos' ? {} : { hint: 'umac only works on macOS' },
		) )

		const swVers = await probe( 'sw_vers', [ '-productVersion' ] )
		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'macos-version',
			'macOS version',
			swVers.failed ? 'warn' : 'ok',
			swVers.failed ? 'unknown' : swVers.stdout.trim(),
		) )

		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'arch',
			'Architecture',
			arch === 'unknown' ? 'warn' : 'ok',
			arch,
		) )

		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'node',
			'Node.js',
			'ok',
			process.version,
		) )

		const xcode = await probe( 'xcode-select', [ '-p' ] )
		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'xcode-clt',
			'Xcode Command Line Tools',
			xcode.failed ? 'warn' : 'ok',
			xcode.failed ? 'not installed' : xcode.stdout.trim(),
			xcode.failed ? { hint: 'Run: xcode-select --install' } : {},
		) )

		const brew = await commandExists( 'brew' )
		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'homebrew',
			'Homebrew',
			brew ? 'ok' : 'warn',
			brew ? 'installed' : 'not installed',
			brew ? {} : { hint: 'Run: umac app install <app> (umac installs Homebrew automatically)' },
		) )

		const git = await commandExists( 'git' )
		results.push( check(
			CHECK_GROUP.ENVIRONMENT,
			'git',
			'git',
			git ? 'ok' : 'warn',
			git ? 'installed' : 'not installed',
		) )

		return results

	}

	async #permissions(): Promise<CheckResult[]> {

		const results: CheckResult[] = []

		const automation = await probe(
			'osascript',
			[ '-e', 'tell application "System Events" to get name of first process' ],
			5000,
		)
		const denied     = /-1743|not authori[sz]ed|not allowed/i.test( automation.stderr )
		results.push( check(
			CHECK_GROUP.PERMISSIONS,
			'automation',
			'Automation (System Events)',
			automation.failed ? 'fail' : 'ok',
			automation.failed ? ( denied ? 'not authorized' : automation.stderr.trim() ) : 'authorized',
			automation.failed
				? {
					hint : 'System Settings → Privacy & Security → Automation',
					pane : PERMISSION_PANES.automation,
				}
				: {},
		) )

		const axScript      = 'ObjC.import("ApplicationServices"); $.AXIsProcessTrusted()'
		const accessibility = await probe( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			axScript,
		] )
		const axEnabled     = accessibility.stdout.trim() === 'true'
		results.push( check(
			CHECK_GROUP.PERMISSIONS,
			'accessibility',
			'Accessibility',
			axEnabled ? 'ok' : 'warn',
			axEnabled ? 'enabled' : 'not enabled',
			axEnabled
				? {}
				: {
					hint : 'System Settings → Privacy & Security → Accessibility',
					pane : PERMISSION_PANES.accessibility,
				},
		) )

		const shotPath = joinPath( getTempDir(), `umac-doctor-${process.pid}.png` )
		const shot     = await probe( 'screencapture', [ '-x', shotPath ], 5000 )
		const shotOk   = !shot.failed && await existsFile( shotPath )
		await removeFileIfExist( shotPath )

		results.push( check(
			CHECK_GROUP.PERMISSIONS,
			'screen-recording',
			'Screen Recording',
			shotOk ? 'ok' : 'warn',
			shotOk ? 'enabled' : 'not enabled',
			shotOk
				? {}
				: {
					hint : 'System Settings → Privacy & Security → Screen Recording',
					pane : PERMISSION_PANES.screenRecording,
				},
		) )

		const db = joinPath( getHomeDir(), 'Library/Messages/chat.db' )
		if ( !( await existsFile( db ) ) ) {

			results.push( check(
				CHECK_GROUP.PERMISSIONS,
				'full-disk-access',
				'Full Disk Access',
				'skip',
				'Messages database not found',
				{ hint: 'Open Messages once to create the database' },
			) )

		}
		else {

			const readable = await probe( 'test', [ '-r', db ] )
			results.push( check(
				CHECK_GROUP.PERMISSIONS,
				'full-disk-access',
				'Full Disk Access',
				readable.failed ? 'fail' : 'ok',
				readable.failed ? 'database not readable' : 'granted',
				readable.failed
					? {
						hint : 'System Settings → Privacy & Security → Full Disk Access',
						pane : PERMISSION_PANES.fullDiskAccess,
					}
					: {},
			) )

		}

		return results

	}

	async #security(): Promise<CheckResult[]> {

		const results: CheckResult[] = []

		const gatekeeper = await probe( 'spctl', [ '--status' ] )
		results.push( check(
			CHECK_GROUP.SECURITY,
			'gatekeeper',
			'Gatekeeper',
			gatekeeper.stdout.includes( 'disabled' ) ? 'warn' : 'ok',
			gatekeeper.stdout.trim() || 'unknown',
		) )

		const sip = await probe( 'csrutil', [ 'status' ] )
		results.push( check(
			CHECK_GROUP.SECURITY,
			'sip',
			'System Integrity Protection',
			sip.stdout.includes( 'disabled' ) ? 'warn' : 'ok',
			sip.stdout.trim() || 'unknown',
		) )

		const filevault = await probe( 'fdesetup', [ 'status' ] )
		results.push( check(
			CHECK_GROUP.SECURITY,
			'filevault',
			'FileVault',
			filevault.stdout.includes( 'On' ) ? 'ok' : 'warn',
			filevault.stdout.trim() || 'unknown',
			filevault.stdout.includes( 'On' ) ? {} : { hint: 'System Settings → Privacy & Security → FileVault' },
		) )

		const firewall   = await probe(
			'/usr/libexec/ApplicationFirewall/socketfilterfw',
			[ '--getglobalstate' ],
		)
		const firewallOn = /enabled/i.test( firewall.stdout )
		results.push( check(
			CHECK_GROUP.SECURITY,
			'firewall',
			'Firewall',
			firewallOn ? 'ok' : 'warn',
			firewall.stdout.trim() || 'unknown',
		) )

		return results

	}

	async #umac(): Promise<CheckResult[]> {

		const results: CheckResult[] = []

		results.push( check(
			CHECK_GROUP.UMAC,
			'version',
			'umac version',
			'ok',
			`${name} ${version}`,
		) )

		const cache = await probe( 'test', [ '-w', PATH.CACHE_DIR ] )
		results.push( check(
			CHECK_GROUP.UMAC,
			'cache-writable',
			'Cache directory writable',
			cache.failed ? 'fail' : 'ok',
			PATH.CACHE_DIR,
		) )

		return results

	}

	async run( options: { only?: string } = {} ): Promise<CheckResult[]> {

		const groups = [
			CHECK_GROUP.ENVIRONMENT,
			CHECK_GROUP.PERMISSIONS,
			CHECK_GROUP.SECURITY,
			CHECK_GROUP.UMAC,
		]

		const results: CheckResult[] = []

		for ( const group of groups ) {

			if ( options.only && options.only !== group ) continue
			if ( group === CHECK_GROUP.ENVIRONMENT ) results.push( ...await this.#environment() )
			if ( group === CHECK_GROUP.PERMISSIONS ) results.push( ...await this.#permissions() )
			if ( group === CHECK_GROUP.SECURITY ) results.push( ...await this.#security() )
			if ( group === CHECK_GROUP.UMAC ) results.push( ...await this.#umac() )

		}

		return results

	}

}
