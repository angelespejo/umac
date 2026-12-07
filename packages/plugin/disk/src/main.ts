import {
	infoStyle,
	liStyle,
	UmacCommand,
	underline,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Disk } from './core'

export const CMD = {
	LIST  : 'list',
	SPACE : 'space',
	INFO  : 'info',
	EJECT : 'eject',
} as const

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value : CMD.LIST,
				desc  : 'List disks and their partitions',
				flags : [
					{
						value : '-r, --res',
						desc  : 'Output format: "text" (default) or "json"',
					},
				],
				examples : [
					{
						value : '$0 list',
						desc  : 'List all disks',
					},
					{
						value : '$0 list --res=json',
						desc  : 'List all disks as JSON',
					},
				],
			},
			{
				value : CMD.SPACE,
				desc  : 'Show disk space usage',
				flags : [
					{
						value : '-r, --res',
						desc  : 'Output format: "text" (default) or "json"',
					},
				],
				examples : [
					{
						value : '$0 space',
						desc  : 'Show space usage of mounted volumes',
					},
					{
						value : '$0 space --res=json',
						desc  : 'Show space usage as JSON',
					},
				],
			},
			{
				value    : CMD.INFO,
				desc     : 'Show detailed info about a disk or volume',
				examples : [
					{
						value : '$0 info /dev/disk0',
						desc  : 'Show info of the root volume',
					},
				],
			},
			{
				value    : CMD.EJECT,
				desc     : 'Eject a disk or volume',
				examples : [
					{
						value : '$0 eject disk3s1',
						desc  : 'Eject the volume disk3s1',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const disk   = new Disk()
		const format = io.json ? 'json' : ( argv.getFlagValue( 'res' ) || argv.getFlagValue( 'r' ) || 'text' )

		// 1. LIST
		if ( argv.existsCmd( CMD.LIST ) ) {

			const result = await disk.list()

			if ( format === 'json' ) {

				io.data( result )
				return

			}

			for ( const entry of result ) {

				io.out( `\n${underline( `${entry.device} (${entry.kind})` )}` )
				entry.partitions.forEach( part => {

					const name = part.name ? ` ${part.name}` : ''
					io.out( liStyle( `${part.type}${name} — ${part.size} (${part.identifier})` ) )

				} )

			}

		}
		// 2. SPACE
		else if ( argv.existsCmd( CMD.SPACE ) ) {

			const result = await disk.space()

			if ( format === 'json' ) {

				io.data( result )
				return

			}

			io.out( underline( 'Filesystem  Size  Used  Avail  Capacity  Mounted on' ) )
			result.forEach( row => io.out( infoStyle( `${row.filesystem}  ${row.size}  ${row.used}  ${row.avail}  ${row.capacity}  ${row.mount}` ) ) )

		}
		// 3. INFO
		else if ( argv.existsCmd( CMD.INFO ) ) {

			const volume = ( argv.getCmdValues( CMD.INFO ) || [] )[0]
			if ( !volume ) throw new Error( `Please specify a disk or volume. Example: disk info "/dev/disk0"` )

			const output = await disk.info( volume )

			if ( io.json ) io.data( {
				volume,
				info : output,
			} )
			else io.out( output )

		}
		// 4. EJECT
		else if ( argv.existsCmd( CMD.EJECT ) ) {

			const volume = ( argv.getCmdValues( CMD.EJECT ) || [] )[0]
			if ( !volume ) throw new Error( `Please specify a disk or volume. Example: disk eject disk3s1` )

			const output = await disk.eject( volume )

			if ( io.json ) io.data( {
				volume,
				ejected : true,
			} )
			else {

				io.out( output )
				io.success( `"${volume}" ejected successfully` )

			}

		}

	},
} )

export default cli
export {
	cli,
	Disk,
}
