import {
	errorStyle,
	infoStyle,
	readStdinText,
	successStyle,
} from '@umac-js/utils'

import { CliCore }   from './_shared'
import { Clipboard } from './clipboard'

const clipboard = new Clipboard()

export const cliClipboard: CliCore = {
	cmd : {
		value : 'clipboard',
		desc  : 'Read, write, inspect or manage clipboard history and images',
		cmds  : [
			{
				value    : 'read',
				desc     : 'Read the current clipboard content',
				examples : [
					{
						value : '$0 clipboard read',
						desc  : 'Print the clipboard content',
					},
				],
			},
			{
				value      : 'write',
				posicional : 'text',
				desc       : 'Write text to the clipboard (use - to read from stdin)',
				examples   : [
					{
						value : '$0 clipboard write "Hello world!"',
						desc  : 'Copy text to the clipboard',
					},
					{
						value : 'echo hello | $0 clipboard write -',
						desc  : 'Copy stdin to the clipboard',
					},
				],
			},
			{
				value : 'info',
				desc  : 'Show clipboard content types and text',
			},
			{
				value      : 'image',
				posicional : '[output]',
				desc       : 'Save the image in the clipboard to a PNG file',
			},
			{
				value      : 'copy-image',
				posicional : 'path',
				desc       : 'Copy an image file to the clipboard',
			},
			{
				value : 'history',
				desc  : 'List, clear or pick entries from the clipboard history',
				flags : [
					{
						value : '--clear',
						desc  : 'Clear clipboard history',
					},
					{
						value : '--pick <index>',
						desc  : 'Copy a history entry back to the clipboard',
					},
					{
						value : '--limit, -n <count>',
						desc  : 'Number of entries to show (default 20)',
					},
				],
				examples : [
					{
						value : '$0 clipboard history',
						desc  : 'Show recent clipboard entries',
					},
					{
						value : '$0 clipboard history --pick 0',
						desc  : 'Restore the most recent clipboard entry',
					},
				],
			},
			{
				value : 'record',
				desc  : 'Record the current clipboard in the history',
			},
		],
	},
	fn : async ( {
		argv,
		getHelp,
		io,
	} ) => {

		if ( argv.existsCmd( 'read' ) ) {

			const content = await clipboard.readRecorded()
			console.log( content )

		}
		else if ( argv.existsCmd( 'write' ) ) {

			let text = argv.getPositionalAfter( 'write' )
			if ( text === '-' ) text = ( await readStdinText() ).trimEnd()
			if ( !text ) {

				io.error( errorStyle( 'Please provide a text after "write" command. Example: clipboard write "Hello world!"' ) )
				return

			}

			await clipboard.write( text )
			if ( io.json ) io.data( {
				copied : true,
				chars  : text.length,
			} )
			else console.log( successStyle( 'Copied to clipboard' ) )

		}
		else if ( argv.existsCmd( 'info' ) ) {

			const info = await clipboard.info()
			if ( io.json ) io.data( info )
			else {

				io.log( infoStyle( [ 'Types:', info.types.length ? info.types.join( ', ' ) : '(empty)' ] ) )
				if ( info.text ) io.log( infoStyle( [ 'Text:', info.text.slice( 0, 200 ) ] ) )

			}

		}
		else if ( argv.existsCmd( 'image' ) ) {

			const output = argv.getPositionalAfter( 'image' )
			const result = await clipboard.saveImage( output )
			if ( io.json ) io.data( result )
			else io.log( successStyle( `Image saved to ${result.path} (${result.bytes} bytes)` ) )

		}
		else if ( argv.existsCmd( 'copy-image' ) ) {

			const path = argv.getPositionalAfter( 'copy-image' )
			if ( !path ) throw new Error( 'Please specify an image path.' )
			const result = await clipboard.writeImage( path )
			if ( io.json ) io.data( {
				copied : true,
				path   : result.path,
			} )
			else io.log( successStyle( `Copied image ${result.path} to clipboard` ) )

		}
		else if ( argv.existsCmd( 'history' ) ) {

			if ( argv.existsFlag( 'clear' ) ) {

				await clipboard.historyClear()
				if ( io.json ) io.data( { cleared: true } )
				else io.log( successStyle( 'Clipboard history cleared' ) )
				return

			}

			const pick = argv.value( 'pick' )
			if ( pick !== undefined ) {

				const index = Number( pick )
				if ( !Number.isInteger( index ) || index < 0 ) throw new Error( 'Use a non-negative integer with --pick.' )
				const entry = await clipboard.historyPick( index )
				if ( io.json ) io.data( entry )
				else io.log( successStyle( `Restored clipboard entry #${index} (${entry.type})` ) )
				return

			}

			const limit   = Number( argv.value( 'limit' ) ?? argv.value( 'n' ) ?? 20 )
			const entries = ( await clipboard.history() ).slice( 0, Number.isFinite( limit ) && limit > 0 ? limit : 20 )
			if ( io.json ) io.data( entries )
			else if ( !entries.length ) io.log( infoStyle( [ 'Clipboard history:', '(empty)' ] ) )
			else entries.forEach( ( entry, index ) => {

				const preview = entry.type === 'text'
					? entry.value.replace( /\s+/g, ' ' ).slice( 0, 80 )
					: entry.value
				io.out( `${index}. [${entry.timestamp}] (${entry.type}) ${preview}` )

			} )

		}
		else if ( argv.existsCmd( 'record' ) ) {

			const entry = await clipboard.record()
			if ( io.json ) io.data( {
				recorded : Boolean( entry ),
				entry    : entry ?? null,
			} )
			else io.log( successStyle( entry ? `Recorded clipboard entry (${entry.type})` : 'Clipboard is empty' ) )

		}
		else console.log( await getHelp() )

	},
}
