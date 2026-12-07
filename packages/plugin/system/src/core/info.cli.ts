import { CliCore } from './_shared'
import { Info }    from './info'

const info =  new Info()

export const cliInfo: CliCore = {
	cmd : {
		value : 'info',
		desc  : 'Show info about system',
		cmds  : [
			{
				value : 'list',
				desc  : 'List all info types',
			},
			{
				value : 'view',
				desc  : 'View system info',
				flags : [
					{
						value : 'type',
						desc  : 'Type of info',
					},
					{
						value : 'format',
						desc  : 'format of info. Available: json, raw. Default: raw',
					},
				],
				examples : [
					{
						value : '$0 info view --type USB -f json',
						desc  : 'View USB info in json format',
					},
				],
			},
		],
		flags : [
			{
				value : 'list',
				desc  : 'List all info',

			},
		],
	},
	fn : async ( {
		argv, getHelp, io,
	} ) => {

		if ( argv.existsCmd( 'list' ) ) {

			const list = await info.list( )
			if ( io.json ) io.data( list )
			else io.out( list.join( '\n' ) )

		}
		else if ( argv.existsCmd( 'view' ) ) {

			const type   = argv.getFlagValue( 'type' )
			const format = io.json ? 'json' : ( argv.getFlagValue( 'format' ) === 'json' ? 'json' : 'raw' )
			const res    = await info.get(
				type ? [ type ] : [],
				format,
			)

			if ( format === 'json' ) {

				try {

					io.data( JSON.parse( res ) )

				}
				catch {

					io.data( res )

				}

			}
			else io.out( res )

		}
		else io.log( getHelp( ) )

	},
}
