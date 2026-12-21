import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Defaults,
	type DefaultsType,
} from './core'

export const CMD = {
	GET     : 'get',
	SET     : 'set',
	DELETE  : 'delete',
	DOMAINS : 'domains',
	EXPORT  : 'export',
	IMPORT  : 'import',
} as const

const TYPES: DefaultsType[] = [
	'string',
	'int',
	'float',
	'bool',
]

const requireArg = ( value: string | undefined, message: string ): string => {

	if ( !value ) throw new Error( message )
	return value

}

const parseTypeFlag = ( argv: { existsFlag : ( key: string ) => boolean
	getFlagValue                              : ( key: string ) => string | undefined } ): DefaultsType | undefined => {

	if ( !argv.existsFlag( 'type' ) ) return undefined

	const value = argv.getFlagValue( 'type' )
	if ( !value ) throw new Error( '--type requires a value: string, int, float or bool.' )
	if ( !TYPES.includes( value as DefaultsType ) )
		throw new Error( `Invalid --type value: ${value}. Use string, int, float or bool.` )
	return value as DefaultsType

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.GET,
				posicional : '<domain> [key]',
				desc       : 'Read a defaults domain or key',
				examples   : [
					{
						value : '$0 get com.apple.finder AppleShowAllFiles',
						desc  : 'Read a single Finder preference',
					},
					{
						value : '$0 get com.apple.finder --json',
						desc  : 'Read a whole domain as JSON',
					},
				],
			},
			{
				value      : CMD.SET,
				posicional : '<domain> <key> <value>',
				desc       : 'Write a value to a defaults domain key',
				flags      : [
					{
						value : '--type <string|int|float|bool>',
						desc  : 'Force the value type (inferred when omitted)',
					},
				],
				examples : [
					{
						value : '$0 set com.example.app enabled true --type bool',
						desc  : 'Write a boolean preference',
					},
					{
						value : '$0 set com.example.app retries 3 --type int',
						desc  : 'Write an integer preference',
					},
				],
			},
			{
				value      : CMD.DELETE,
				posicional : '<domain> [key]',
				desc       : 'Delete a defaults key or an entire domain',
				examples   : [
					{
						value : '$0 delete com.example.app retries',
						desc  : 'Delete one key',
					},
					{
						value : '$0 delete com.example.app',
						desc  : 'Delete the whole domain',
					},
				],
			},
			{
				value    : CMD.DOMAINS,
				desc     : 'List known defaults domains',
				examples : [
					{
						value : '$0 domains',
						desc  : 'Print domains separated by new lines',
					},
					{
						value : '$0 domains --json',
						desc  : 'Print domains as JSON',
					},
				],
			},
			{
				value      : CMD.EXPORT,
				posicional : '<domain> [file]',
				desc       : 'Export a defaults domain as a plist',
				examples   : [
					{
						value : '$0 export com.apple.finder',
						desc  : 'Print the domain XML plist',
					},
					{
						value : '$0 export com.apple.finder ~/finder.plist',
						desc  : 'Export the domain to a file',
					},
				],
			},
			{
				value      : CMD.IMPORT,
				posicional : '<domain> <file>',
				desc       : 'Import a plist file into a defaults domain',
				examples   : [
					{
						value : '$0 import com.example.app ~/prefs.plist',
						desc  : 'Import preferences from a plist',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const defaults = new Defaults()

		if ( argv.existsCmd( CMD.GET ) ) {

			const values     = argv.getCmdValues( CMD.GET ) || []
			const globalFlag = argv.existsFlag( 'g' ) || argv.existsFlag( 'global' )
			const domain     = globalFlag ? '-g' : requireArg( values[0], 'Please specify a defaults domain. Example: defaults get com.apple.finder' )
			const key        = globalFlag ? argv.value( 'g' ) ?? argv.value( 'global' ) : values[1]
			const result     = await defaults.get( domain, key )

			if ( io.json ) io.data( result )
			else io.out( result.raw )
			return

		}

		if ( argv.existsCmd( CMD.SET ) ) {

			const values = argv.getCmdValues( CMD.SET ) || []
			const domain = requireArg( values[0], 'Please specify a defaults domain.' )
			const key    = requireArg( values[1], 'Please specify a defaults key.' )
			const value  = requireArg( values.slice( 2 ).join( ' ' ), 'Please specify a value to write.' )
			const type   = parseTypeFlag( argv )
			const result = await defaults.set( domain, key, value, type ? { type } : {} )

			if ( io.json ) io.data( result )
			else io.success( `Set ${result.domain} ${result.key} = ${String( result.value )} (${result.type})` )
			return

		}

		if ( argv.existsCmd( CMD.DELETE ) ) {

			const values = argv.getCmdValues( CMD.DELETE ) || []
			const domain = requireArg( values[0], 'Please specify a defaults domain.' )
			const key    = values[1]
			const result = await defaults.delete( domain, key )

			if ( io.json ) io.data( result )
			else io.success( key
				? `Deleted ${result.domain} ${result.key}`
				: `Deleted defaults domain ${result.domain}` )
			return

		}

		if ( argv.existsCmd( CMD.DOMAINS ) ) {

			const result = await defaults.domains()
			if ( io.json ) io.data( result )
			else io.out( result.join( '\n' ) )
			return

		}

		if ( argv.existsCmd( CMD.EXPORT ) ) {

			const values = argv.getCmdValues( CMD.EXPORT ) || []
			const domain = requireArg( values[0], 'Please specify a defaults domain.' )
			const result = await defaults.exportDomain( domain, values[1] )

			if ( io.json ) io.data( result )
			else if ( result.file ) io.success( `Exported ${result.domain} to ${result.file}` )
			else io.out( result.output.trimEnd() )
			return

		}

		if ( argv.existsCmd( CMD.IMPORT ) ) {

			const values = argv.getCmdValues( CMD.IMPORT ) || []
			const domain = requireArg( values[0], 'Please specify a defaults domain.' )
			const file   = requireArg( values[1], 'Please specify a plist file to import.' )
			const result = await defaults.importDomain( domain, file )

			if ( io.json ) io.data( result )
			else io.success( `Imported ${result.file} into ${result.domain}` )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Defaults,
}

export type {
	DefaultsDeleteResult,
	DefaultsExportResult,
	DefaultsGetResult,
	DefaultsImportResult,
	DefaultsSetOptions,
	DefaultsSetResult,
	DefaultsType,
	DefaultsValueType,
} from './core'
