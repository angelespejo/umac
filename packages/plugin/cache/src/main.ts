import {
	formatBytes,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Cache } from './core'

export const CMD = {
	OPEN   : 'open',
	LIST   : 'list',
	REMOVE : 'rm',
	DNS    : 'dns',
} as const

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value : CMD.OPEN,
				desc  : 'Open cache dir',
			},
			{
				value : CMD.LIST,
				desc  : 'List cache entries by size',
			},
			{
				value : CMD.REMOVE,
				desc  : 'Remove cache dir or path',
				flags : [
					{
						value : '--all',
						desc  : 'Remove every cache entry (requires confirmation)',
					},
				],
				examples : [
					{
						value : '$0 rm',
						desc  : 'Select a cache entry interactively',
					},
					{
						value : '$0 rm com.apple.Safari',
						desc  : 'Remove a specific cache entry',
					},
					{
						value : '$0 rm --all --yes',
						desc  : 'Remove all cache entries without confirmation',
					},
				],
			},
			{
				value : CMD.DNS,
				desc  : 'Flush the DNS cache (requires sudo)',
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const cache = new Cache()

		if ( argv.existsCmd( CMD.OPEN ) ) {

			await cache.openDir()
			io.success( [ 'Cache dir', 'Succesfully opened!' ] )

		}
		else if ( argv.existsCmd( CMD.LIST ) ) {

			const entries = await cache.list()
			const total   = entries.reduce( ( acc, item ) => acc + item.size, 0 )

			if ( io.json ) io.data( {
				dir        : '~/Library/Caches',
				total,
				totalLabel : formatBytes( total ),
				entries,
			} )
			else {

				io.out( `\n${'Entry'.padEnd( 48 )}Size` )
				for ( const entry of entries ) io.out( `${entry.name.padEnd( 48 )}${entry.sizeLabel}` )
				io.out( `\n${'Total'.padEnd( 48 )}${formatBytes( total )}` )

			}

		}
		else if ( argv.existsCmd( CMD.REMOVE ) ) {

			if ( argv.existsFlag( 'all' ) ) {

				const confirmed = await io.confirm( 'Remove all cache entries from ~/Library/Caches?' )
				if ( !confirmed ) return

				const removed = await cache.removeAll()
				if ( io.json ) io.data( { removed } )
				else io.success( [ 'Cache entries removed', `${removed.length}` ] )
				return

			}

			const names = argv.getCmdValues( CMD.REMOVE )

			if ( names?.length ) {

				const removed = await cache.remove( names )
				if ( io.json ) io.data( { removed } )
				else io.success( [ 'Cache entries removed', removed.join( ', ' ) ] )
				return

			}

			if ( !process.stdin.isTTY )
				throw new Error( 'Nothing to remove. Use "cache rm <name...>" or "cache rm --all --yes".' )

			const res = await cache.askForRemove( io )
			if ( res && io.json ) io.data( { removed: res } )

		}
		else if ( argv.existsCmd( CMD.DNS ) ) {

			await cache.removeSystemCache()
			io.success( 'DNS cache flushed' )

		}

	},
} )

export default cli
export {
	cli,
}
