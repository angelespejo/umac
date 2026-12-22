
import { Argv }        from './argv'
import {
	homepage,
	version as VERSION,
}   from './const'
import {
	createIO,
	type CliIO,
} from './io'
import { getPlatform } from './os'
import {
	HelpOpts,
	HelpOptsCmd,
	helpOut,
	versionOut,
} from './print'
import { process }     from './process'
import {
	buildPluginSchema,
	resolveCommandPath,
}                   from './schema'
import {
	dim,
	errorStyle,
	setColorMode,
} from './style'

export type UmacPlatform = Awaited<ReturnType<typeof getPlatform>>

export type UmacCommandFn = ( data: {
	argv    : Argv
	process : typeof process
	getHelp : () => string
	io      : CliIO
	plat    : UmacPlatform
} ) => Promise<void>

export type UmacCommandOpts = {
	name         : string
	description  : string
	fn           : UmacCommandFn
	version?     : string
	helpURL?     : string
	helpOpts?    : Omit<HelpOpts, 'title' | 'desc' | 'helpURL'>
	/** Delegate `--schema` to the command callback instead of printing it directly. */
	deferSchema? : boolean
}

export const const2Flag = ( s:string ) => s.toLowerCase().replaceAll( '_', '-' )
export const flag2Const = ( s:string ) => s.toUpperCase().replaceAll( '-', '_' )

/**
 * Global flags that never take values.
 * Needed so `umac --json disk space` does not treat `disk` as the value of `--json`.
 */
export const GLOBAL_BOOLEAN_FLAGS = [
	'help',
	'h',
	'version',
	'v',
	'json',
	'quiet',
	'q',
	'yes',
	'y',
	'debug',
	'color',
	'schema',
]

export class UmacCommand {

	version
	helpOpts     : HelpOpts
	#fn
	deferSchema? : boolean

	constructor(
		{
			fn, name, description, helpURL, version, helpOpts, deferSchema,
		}: UmacCommandOpts,
	) {

		this.version     = version || VERSION
		this.#fn         = fn
		this.deferSchema = Boolean( deferSchema )
		this.helpOpts    = {
			title        : name,
			desc         : description,
			flagsGeneral : [
				{
					value : '-h, --help',
					desc  : 'Display this help message',
				},
				{
					value : '-v, --version',
					desc  : 'Display the current version',
				},
				{
					value : '--json',
					desc  : 'Output machine-readable JSON (disables colors and prompts)',
				},
				{
					value : '-q, --quiet',
					desc  : 'Hide informational output',
				},
				{
					value : '-y, --yes',
					desc  : 'Skip confirmation prompts',
				},
				{
					value : '--no-color',
					desc  : 'Disable ANSI colors',
				},
				{
					value : '--debug',
					desc  : 'Display debug information',
				},
				{
					value : '--schema',
					desc  : 'Print the JSON schema for the command surface',
				},
			],
			helpURL : helpURL || homepage,
			...helpOpts,
		}

	}

	#setHelp( cmds: string[] | undefined ) {

		if ( !cmds || !cmds.length ) return helpOut( this.helpOpts )

		const getCmdHelpOpts = ( helpOpts: HelpOpts | HelpOptsCmd, cmdValue: string ): HelpOptsCmd | undefined => {

			if ( !helpOpts.cmds ) return undefined
			return helpOpts.cmds.find( v => v.value.split( ',' ).map( d => d.trim() ).includes( cmdValue ) )

		}

		let isFirst                = true,
			currentHelpOpts: HelpOptsCmd = this.helpOpts,
			examples$0                        = this.helpOpts.examples$0
		const currentCmd: string[] = []
		for ( const cmd of cmds ) {

			const nextHelpOpts = getCmdHelpOpts( currentHelpOpts, cmd )
			if ( !nextHelpOpts ) break
			currentHelpOpts = nextHelpOpts
			examples$0      = nextHelpOpts.examples$0 ?? examples$0
			currentCmd.push( cmd )
			isFirst = false

		}
		const {
			desc, ...rest
		} = currentHelpOpts

		return helpOut( {
			desc             : isFirst ? desc : this.helpOpts.desc + ': ' + dim( currentHelpOpts.desc ),
			title            : this.helpOpts.title,
			flagsGeneral     : this.helpOpts.flagsGeneral,
			flagsGeneralDesc : this.helpOpts.flagsGeneralDesc,
			...rest,
			examples$0       : rest.examples$0 ?? examples$0,
		}, currentCmd.length ? currentCmd : undefined )

	}

	async run( args: string[] = process.argv.slice( 2 ) ): Promise<void> {

		const argv    = new Argv( args, GLOBAL_BOOLEAN_FLAGS )
		const debug   = argv.has( 'debug' )
		const json    = argv.has( 'json' )
		const quiet   = argv.has( 'quiet' ) || argv.has( 'q' )
		const yes     = argv.has( 'yes' ) || argv.has( 'y' )
		const noColor = argv.value( 'color' ) === 'false' || process.env.NO_COLOR !== undefined
		const io      = createIO( {
			json,
			quiet,
			yes,
		} )

		setColorMode( ( noColor || json ) ? 'never' : 'auto' )

		// Keep `console.debug` quiet unless `--debug`, restoring it afterwards
		// so library consumers are not affected.
		const originalDebug = console.debug
		if ( !debug ) console.debug = () => {}

		try {

			const plat = await getPlatform()

			if ( !argv.args || !argv.args.length || argv.has( 'help' ) || argv.has( 'h' ) ) {

				console.log( this.#setHelp( argv.getCmds() ) )
				return

			}

			if ( argv.has( 'version' ) || argv.has( 'v' ) ) {

				console.log( versionOut( this.version ) )
				return

			}

			if ( argv.has( 'schema' ) && !this.deferSchema ) {

				const schema = buildPluginSchema( this.helpOpts, { path: resolveCommandPath( this.helpOpts, argv.positionals ) } )
				console.log( JSON.stringify( schema, null, 2 ) )
				return

			}

			if ( plat !== 'macos' )
				throw new Error( `This command only works on macOS (detected platform: ${plat}).` )

			console.debug( {
				args  : argv.positionals,
				flags : Object.fromEntries( argv.flags ),
				plat,
			} )

			await this.#fn( {
				argv,
				process,
				getHelp : () => this.#setHelp( argv.getCmds() ),
				io,
				plat,
			} )

		}
		catch ( error ) {

			process.exitCode = 1

			const message = error instanceof Error ? error.message : String( error )

			if ( json ) console.error( JSON.stringify( { error: { message } } ) )
			else console.error( errorStyle( message ) )

			if ( debug && error instanceof Error && error.stack ) console.error( error.stack )

		}
		finally {

			console.debug = originalDebug

		}

	}

}
