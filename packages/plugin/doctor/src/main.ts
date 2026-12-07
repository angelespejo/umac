import {
	run,
	UmacCommand,
	underline,
} from '@umac-js/utils'

import {
	BIN_NAME,
	CHECK_GROUP,
	CHECK_GROUP_LABEL,
	type CheckGroup,
	HELP_URL,
	version,
} from './const'
import {
	type CheckResult,
	type CheckStatus,
	Doctor,
} from './core'

const STATUS_ICON: Record<CheckStatus, string> = {
	ok   : '✔',
	warn : '⚠',
	fail : '✘',
	skip : '–',
}

const GROUPS: CheckGroup[] = [
	CHECK_GROUP.ENVIRONMENT,
	CHECK_GROUP.PERMISSIONS,
	CHECK_GROUP.SECURITY,
	CHECK_GROUP.UMAC,
]

const cli = new UmacCommand( {
	description : `Check the umac environment and macOS permissions`,
	version,
	name        : BIN_NAME,
	helpURL     : HELP_URL,
	helpOpts    : {
		desc  : `Diagnose the umac environment: tools, macOS permissions and security settings`,
		flags : [
			{
				value : '--only <group>',
				desc  : `Run only one group: ${GROUPS.join( ', ' )}`,
			},
			{
				value : '--fix',
				desc  : 'Open the System Settings pane for every failed check',
			},
		],
		examples : [
			{
				value : '$0',
				desc  : 'Run all checks',
			},
			{
				value : '$0 --json',
				desc  : 'Machine-readable output (useful for CI)',
			},
			{
				value : '$0 --only permissions',
				desc  : 'Only check macOS permissions',
			},
			{
				value : '$0 --fix',
				desc  : 'Open the settings panes for failed checks',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const only = argv.getFlagValue( 'only' )
		if ( only && !GROUPS.includes( only as CheckGroup ) )
			throw new Error( `Invalid group "${only}". Use one of: ${GROUPS.join( ', ' )}` )

		const doctor  = new Doctor()
		const results = await doctor.run( { only } )

		if ( io.json ) {

			io.data( results )

		}
		else {

			for ( const group of GROUPS ) {

				const items = results.filter( r => r.group === group )
				if ( !items.length ) continue

				io.log( `\n${underline( CHECK_GROUP_LABEL[group] )}` )

				for ( const item of items ) {

					io.log( `  ${STATUS_ICON[item.status]} ${item.label.padEnd( 32 )} ${item.detail}` )
					if ( item.hint && item.status !== 'ok' ) io.log( `      ${item.hint}` )

				}

			}

			const count = ( status: CheckStatus ) => results.filter( r => r.status === status ).length
			io.log( `\n${count( 'ok' )} ok · ${count( 'warn' )} warnings · ${count( 'fail' )} failures · ${count( 'skip' )} skipped` )

		}

		const blocking = results.some( r => r.status === 'fail' && r.group !== CHECK_GROUP.SECURITY )
		if ( blocking ) process.exitCode = 1

		if ( argv.existsFlag( 'fix' ) ) {

			const panes = [
				...new Set(
					results
						.filter( r => r.status !== 'ok' && r.pane )
						.map( r => r.pane as string ),
				),
			]

			for ( const pane of panes ) await run( 'open', [ pane ] )

		}

	},
} )

export default cli
export {
	cli,
	Doctor,
}
export type {
	CheckResult,
}
