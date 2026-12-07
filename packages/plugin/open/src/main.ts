import {
	bold,
	const2Flag,
	existsPath,
	flag2Const,
	getBaseName,
	isDirectory,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Open,
	APP_PATH,
	type OpenAppOption,
} from './core'

const browserOpts = [ ...Object.keys( APP_PATH ).map( key => const2Flag( key ) ), 'browser-default' ]

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : 'path',
				posicional : true,
				desc       : 'The path to open. Defaults to the current directory',
			},
		],
		flagsDesc : `if no flags are provided, the default path will be opened in ${bold( 'Finder' )}`,
		flags     : browserOpts.map( key => ( {
			value : `--${key}`,
			desc  : `Open Path in ${bold( key )}`,
		} ) ),
		examples : [
			{
				value : `$0 /path/to/file`,
				desc  : 'Open the file in Finder',
			},
			{
				value : `$0 /path/to/file --chrome`,
				desc  : 'Open the file in Chrome',
			},
			{
				value : `$0 ./package.json --text-edit`,
				desc  : 'Open the file in TextEdit App',
			},
		],
	},
	fn : async ( {
		argv, process, io,
	} ) => {

		const path           = argv.getPositionalAt( 0 ) || process.cwd()
		const idFlag         = browserOpts.find( key => argv.existsFlag( key ) )
		const ID             = idFlag ? flag2Const( idFlag ) : undefined
		const browserDefault = ID === 'BROWSER_DEFAULT'

		const open = new Open()

		// `Open.run` resolves string values through `APP_PATH`.
		const appOption: OpenAppOption | undefined = browserDefault
			? { type: 'browser-default' as const }
			: ID || undefined

		await open.run( path, appOption )

		const isDir = ( await existsPath( path ) ) ? await isDirectory( path ) : false

		const targetName = browserDefault
			? 'Browser default'
			: ID
				? ( APP_PATH[ID as keyof typeof APP_PATH] ? getBaseName( APP_PATH[ID as keyof typeof APP_PATH] ).replace( '.app', '' ) : ID )
				: 'Finder'

		if ( io.json ) io.data( {
			path,
			app : targetName,
			isDir,
		} )
		else io.success( `Opened "${path}" in ${bold( targetName )}` )

	},
} )

export default cli

export {
	APP_PATH,
	Open,
	cli,
}
