import { cli as app }         from '@umac-js/app'
import { cli as appearance }  from '@umac-js/appearance'
import { cli as cache }       from '@umac-js/cache'
import { cli as desktop }     from '@umac-js/desktop'
import { cli as disk }        from '@umac-js/disk'
import { cli as display }     from '@umac-js/display'
import { cli as doctor }      from '@umac-js/doctor'
import { cli as finder }      from '@umac-js/finder'
import { cli as image }       from '@umac-js/image'
import { cli as interacting } from '@umac-js/interacting'
import { cli as messages }    from '@umac-js/messages'
import { cli as notes }       from '@umac-js/notes'
import { cli as open }        from '@umac-js/open'
import { cli as pdf }         from '@umac-js/pdf'
import { cli as run }         from '@umac-js/run'
import { cli as shortcuts }   from '@umac-js/shortcuts'
import { cli as spotlight }   from '@umac-js/spotlight'
import { cli as sys }         from '@umac-js/system'
import { cli as terminal }    from '@umac-js/terminal'
import {
	Argv,
	GLOBAL_BOOLEAN_FLAGS,
	UmacCommand,
} from '@umac-js/utils'
import { cli as workflow } from '@umac-js/workflow'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'

export const CMD_ID = {
	OPEN        : 'open',
	APPEARANCE  : 'appearance',
	WORKFLOW    : 'workflow',
	FINDER      : 'finder',
	CACHE       : 'cache',
	DESKTOP     : 'desktop',
	SPOTLIGHT   : 'spotlight',
	TERMINAL    : 'terminal',
	SYSTEM      : 'system',
	INTERACTING : 'interacting',
	APPS        : 'app',
	RUN         : 'run',
	MESSAGES    : 'messages',
	SHORTCUTS   : 'shortcuts',
	DISK        : 'disk',
	NOTES       : 'notes',
	DOCTOR      : 'doctor',
	IMAGE       : 'image',
	DISPLAY     : 'display',
	PDF         : 'pdf',
} as const

type commandID = typeof CMD_ID[keyof typeof CMD_ID]

export const CMD_ALIAS = {
	[CMD_ID.WORKFLOW]    : 'wf',
	[CMD_ID.INTERACTING] : 'interact',
	[CMD_ID.DESKTOP]     : 'desk',
	[CMD_ID.TERMINAL]    : 'term',
	[CMD_ID.SYSTEM]      : 'sys',
	[CMD_ID.IMAGE]       : 'img',
	[CMD_ID.DISPLAY]     : 'disp',
} as const

const PLUGINS: Record<commandID, UmacCommand> = {
	[CMD_ID.OPEN]        : open as unknown as UmacCommand,
	[CMD_ID.APPEARANCE]  : appearance as unknown as UmacCommand,
	[CMD_ID.WORKFLOW]    : workflow as unknown as UmacCommand,
	[CMD_ID.FINDER]      : finder as unknown as UmacCommand,
	[CMD_ID.CACHE]       : cache as unknown as UmacCommand,
	[CMD_ID.DESKTOP]     : desktop as unknown as UmacCommand,
	[CMD_ID.SPOTLIGHT]   : spotlight as unknown as UmacCommand,
	[CMD_ID.TERMINAL]    : terminal as unknown as UmacCommand,
	[CMD_ID.SYSTEM]      : sys as unknown as UmacCommand,
	[CMD_ID.INTERACTING] : interacting as unknown as UmacCommand,
	[CMD_ID.APPS]        : app as unknown as UmacCommand,
	[CMD_ID.RUN]         : run as unknown as UmacCommand,
	[CMD_ID.MESSAGES]    : messages as unknown as UmacCommand,
	[CMD_ID.SHORTCUTS]   : shortcuts as unknown as UmacCommand,
	[CMD_ID.DISK]        : disk as unknown as UmacCommand,
	[CMD_ID.NOTES]       : notes as unknown as UmacCommand,
	[CMD_ID.DOCTOR]      : doctor as unknown as UmacCommand,
	[CMD_ID.IMAGE]       : image as unknown as UmacCommand,
	[CMD_ID.DISPLAY]     : display as unknown as UmacCommand,
	[CMD_ID.PDF]         : pdf as unknown as UmacCommand,
}

const getAlias = ( id: commandID ) =>
	( CMD_ALIAS as Record<string, string> )[id]

const getHelpCmds = ( ) => ( Object.keys( PLUGINS ) as commandID[] ).map( id => {

	const {
		title: _t, ...rest
	} = PLUGINS[id].helpOpts

	return {
		value      : getAlias( id ) ? `${id}, ${getAlias( id )}` : id,
		...rest,
		examples$0 : `${BIN_NAME} ${id}`,
	}

} )

/**
 * Resolves the command from the first positional token, accepting aliases.
 * Returns the raw args with the command token removed, so the plugin receives
 * its own arguments (`[ 'list', '--name', 'x' ]`).
 *
 * @param args
 */
const resolveCommand = ( args: string[] ) => {

	const argv = new Argv( args, GLOBAL_BOOLEAN_FLAGS )
	const name = argv.positionals[0]
	if ( !name ) return undefined

	const ids = Object.keys( PLUGINS ) as commandID[]
	const id  = ids.find( k => k === name || getAlias( k ) === name )
	if ( !id ) return undefined

	const index = args.indexOf( name )

	return {
		id,
		args : index === -1 ? args : [ ...args.slice( 0, index ), ...args.slice( index + 1 ) ],
	}

}

const umac = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : { cmds: getHelpCmds() },
	fn       : async ( {
		argv, io,
	} ) => {

		const resolved = resolveCommand( argv.args )

		if ( !resolved ) {

			io.error( `Unknown command: ${argv.positionals[0] ?? ''}` )
			io.log( `Run "${BIN_NAME} --help" to see the available commands.` )
			process.exitCode = 1
			return

		}

		await PLUGINS[resolved.id].run( resolved.args )

	},
} )

export default umac
