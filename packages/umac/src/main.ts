import { cli as app         } from '@umac-js/app'
import { cli as appearance  } from '@umac-js/appearance'
import { cli as audio       } from '@umac-js/audio'
import { cli as bluetooth   } from '@umac-js/bluetooth'
import { cli as cache       } from '@umac-js/cache'
import { cli as calendar    } from '@umac-js/calendar'
import { cli as defaults    } from '@umac-js/defaults'
import { cli as desktop     } from '@umac-js/desktop'
import { cli as disk        } from '@umac-js/disk'
import { cli as display     } from '@umac-js/display'
import { cli as doctor      } from '@umac-js/doctor'
import { cli as files       } from '@umac-js/files'
import { cli as finder      } from '@umac-js/finder'
import { cli as fonts       } from '@umac-js/fonts'
import { cli as image       } from '@umac-js/image'
import { cli as interacting } from '@umac-js/interacting'
import { cli as launch      } from '@umac-js/launch'
import { cli as messages    } from '@umac-js/messages'
import { cli as network     } from '@umac-js/network'
import { cli as notes       } from '@umac-js/notes'
import { cli as open        } from '@umac-js/open'
import { cli as pdf         } from '@umac-js/pdf'
import { cli as print       } from '@umac-js/print'
import { cli as reminders   } from '@umac-js/reminders'
import { cli as run         } from '@umac-js/run'
import { cli as shortcuts   } from '@umac-js/shortcuts'
import { cli as speech      } from '@umac-js/speech'
import { cli as spotlight   } from '@umac-js/spotlight'
import { cli as sys         } from '@umac-js/system'
import { cli as terminal    } from '@umac-js/terminal'
import {
	Argv,
	buildPluginSchema,
	GLOBAL_BOOLEAN_FLAGS,
	generateCompletions,
	UmacCommand,
} from '@umac-js/utils'
import { cli as video       } from '@umac-js/video'
import { cli as window      } from '@umac-js/window'
import { cli as workflow    } from '@umac-js/workflow'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { createMcpServer } from './mcp'

import type { CatalogEntry } from './catalog'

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
	AUDIO       : 'audio',
	BLUETOOTH   : 'bluetooth',
	CALENDAR    : 'calendar',
	DEFAULTS    : 'defaults',
	FILES       : 'files',
	FONTS       : 'fonts',
	LAUNCH      : 'launch',
	NETWORK     : 'network',
	PRINT       : 'print',
	REMINDERS   : 'reminders',
	SPEECH      : 'speech',
	VIDEO       : 'video',
	WINDOW      : 'window',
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
	[CMD_ID.AUDIO]       : audio as unknown as UmacCommand,
	[CMD_ID.BLUETOOTH]   : bluetooth as unknown as UmacCommand,
	[CMD_ID.CALENDAR]    : calendar as unknown as UmacCommand,
	[CMD_ID.DEFAULTS]    : defaults as unknown as UmacCommand,
	[CMD_ID.FILES]       : files as unknown as UmacCommand,
	[CMD_ID.FONTS]       : fonts as unknown as UmacCommand,
	[CMD_ID.LAUNCH]      : launch as unknown as UmacCommand,
	[CMD_ID.NETWORK]     : network as unknown as UmacCommand,
	[CMD_ID.PRINT]       : print as unknown as UmacCommand,
	[CMD_ID.REMINDERS]   : reminders as unknown as UmacCommand,
	[CMD_ID.SPEECH]      : speech as unknown as UmacCommand,
	[CMD_ID.VIDEO]       : video as unknown as UmacCommand,
	[CMD_ID.WINDOW]      : window as unknown as UmacCommand,
}

const getAlias = ( id: commandID ) =>
	( CMD_ALIAS as Record<string, string> )[id]

const getEntries = (): CatalogEntry[] =>
	( Object.keys( PLUGINS ) as commandID[] ).map( id => ( {
		id,
		alias  : getAlias( id ),
		schema : buildPluginSchema( PLUGINS[id].helpOpts, { plugin: id } ),
	} ) )

const getHelpCmds = ( ) => ( Object.keys( PLUGINS ) as commandID[] ).map( id => {

	const {
		title: _t, ...rest
	} = PLUGINS[id].helpOpts

	return {
		value      : getAlias( id ) ? `${id}, ${getAlias( id )}` : id,
		...rest,
		examples$0 : `${BIN_NAME} ${id}`,
	}

} ).concat( [
	{
		value : 'schema',
		desc  : 'Print the machine-readable command catalog (JSON Schema)',
		flags : [
			{
				value : '--plugin <name>',
				desc  : 'Only output the schema for a plugin',
			},
		],
		examples : [
			{
				value : '$0 schema',
				desc  : 'Print the full catalog of plugins and commands',
			},
			{
				value : '$0 schema --plugin image',
				desc  : 'Print the schema for a single plugin',
			},
		],
	},
	{
		value      : 'completions',
		posicional : 'shell',
		desc       : 'Generate shell completions (zsh, bash or fish)',
		examples   : [
			{
				value : '$0 completions zsh',
				desc  : 'Print zsh completions',
			},
			{
				value : '$0 completions fish',
				desc  : 'Print fish completions',
			},
		],
	},
	{
		value : 'mcp',
		desc  : 'Start the Model Context Protocol server over stdio',
		flags : [
			{
				value : '--allow <csv>',
				desc  : 'Comma-separated allowlist of plugins to expose',
			},
			{
				value : '--deny <csv>',
				desc  : 'Comma-separated denylist of plugins to hide',
			},
			{
				value : '--allow-destructive',
				desc  : 'Expose commands that delete or modify system state',
			},
		],
		examples : [
			{
				value : '$0 mcp',
				desc  : 'Run the MCP server over stdio',
			},
			{
				value : '$0 mcp --allow image,pdf,display',
				desc  : 'Expose only selected plugins to MCP clients',
			},
		],
	},
] )

const getRawOption = ( args: string[], name: string ): string | undefined => {

	for ( let i = 0; i < args.length; i++ ) {

		if ( args[i] === `--${name}` ) return args[i + 1]
		if ( args[i].startsWith( `--${name}=` ) ) return args[i].split( '=' ).slice( 1 ).join( '=' )

	}
	return undefined

}

const runBuiltin = async (
	name: string,
	args: string[],
): Promise<boolean> => {

	if ( name === 'schema' ) {

		const plugin  = getRawOption( args, 'plugin' )
		const entries = getEntries()
		if ( plugin ) {

			const entry = entries.find( item => item.id === plugin || item.alias === plugin )
			if ( !entry ) {

				console.error( `Unknown plugin: ${plugin}` )
				process.exitCode = 1
				return true

			}
			console.log( JSON.stringify( entry.schema, null, 2 ) )
			return true

		}
		console.log( JSON.stringify( {
			name    : BIN_NAME,
			version,
			plugins : entries,
		}, null, 2 ) )
		return true

	}

	if ( name === 'completions' ) {

		const shell = args.find( arg => !arg.startsWith( '-' ) && [
			'zsh',
			'bash',
			'fish',
		].includes( arg ) ) as 'zsh' | 'bash' | 'fish' | undefined

		if ( !shell ) {

			console.error( 'Specify a shell: umac completions zsh|bash|fish' )
			process.exitCode = 1
			return true

		}

		console.log( generateCompletions( shell, getEntries().map( entry => entry.schema ) ) )
		return true

	}

	if ( name === 'mcp' ) {

		const allow            = getRawOption( args, 'allow' )?.split( ',' ).map( item => item.trim() ).filter( Boolean )
		const deny             = getRawOption( args, 'deny' )?.split( ',' ).map( item => item.trim() ).filter( Boolean )
		const allowDestructive = args.includes( '--allow-destructive' ) || process.env.UMAC_MCP_ALLOW_DESTRUCTIVE === '1'
		const server           = createMcpServer( getEntries(), {
			version,
			allow,
			deny,
			allowDestructive,
		} )
		await server.serve()
		return true

	}

	return false

}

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
	name        : BIN_NAME,
	helpURL     : HELP_URL,
	helpOpts    : { cmds: getHelpCmds() },
	deferSchema : true,
	fn          : async ( {
		argv, io,
	} ) => {

		const first = argv.positionals[0] ?? ''
		if ( await runBuiltin( first, argv.rawArgs ) ) return

		if ( argv.has( 'schema' ) && !resolveCommand( argv.args ) ) {

			console.log( JSON.stringify( {
				name    : BIN_NAME,
				version,
				plugins : getEntries(),
			}, null, 2 ) )
			return

		}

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
