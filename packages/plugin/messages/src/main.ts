import {
	errorStyle,
	infoStyle,
	successStyle,
	UmacCommand,
	writeOutput,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Messages } from './core'

export const CMD = {
	OPEN        : 'open',
	SEND        : 'send',
	LIST        : 'list',
	MESSAGES    : 'messages',
	SERVICES    : 'services',
	EXPORT      : 'export',
	SEARCH      : 'search',
	ATTACHMENTS : 'attachments',
} as const

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value    : CMD.OPEN,
				desc     : 'Open the Messages app',
				examples : [
					{
						desc  : 'Open Messages app',
						value : '$0 open',
					},
				],
			},
			{
				value : CMD.SEND,
				desc  : 'Send a message to a buddy handle or a chat id',
				flags : [
					{
						value : '-t, --to <target>',
						desc  : 'Buddy handle (email/phone) or chat id (GUID)',
					},
					{
						value : '-m, --message <string>',
						desc  : 'Text to send',
					},
					{
						value : '-s, --service <id>',
						desc  : 'Optional service id to send through (buddy targets)',
					},
				],
				examples : [
					{
						desc  : 'Send to a buddy by handle',
						value : '$0 send -t "angel@pigeonposse.com" -m "Hola!"',
					},
					{
						desc  : 'Send to a specific chat by id',
						value : '$0 send -t "iMessage;-;angel@pigeonposse.com" -m "Hola!"',
					},
				],
			},
			{
				value : CMD.LIST,
				desc  : 'List the currently open chats',
				flags : [
					{
						value : '-r, --res',
						desc  : 'Output format: "text" (default) or "json"',
					},
					{
						value : '-n, --name <string...>',
						desc  : 'Filter by chat name (supports multiple names)',
					},
					{
						value : '-p, --participants <string...>',
						desc  : 'Filter by participant handle',
					},
					{
						value : '-s, --service <string...>',
						desc  : 'Filter by service id (account)',
					},
				],
				examples : [
					{
						desc  : 'List all open chats in text format',
						value : '$0 list',
					},
					{
						desc  : 'Filter chats by name',
						value : '$0 list --name "Work"',
					},
					{
						desc  : 'Filter chats by participant',
						value : '$0 list --participants "angelo@pigeonposse.com"',
					},
					{
						desc  : 'Output chats as JSON',
						value : '$0 list --res=json',
					},
				],
			},
			{
				value : CMD.MESSAGES,
				desc  : 'Read the messages of a chat',
				flags : [
					{
						value : '-l, --limit <number>',
						desc  : 'Maximum number of messages to return',
					},
				],
				examples : [
					{
						desc  : 'Read all messages of a chat',
						value : '$0 messages "iMessage;-;angelo@pigeonposse.com"',
					},
					{
						desc  : 'Read only the last 10 messages',
						value : '$0 messages "iMessage;-;angelo@pigeonposse.com" --limit 10',
					},
				],
			},
			{
				value : CMD.SERVICES,
				desc  : 'List the services configured in Messages',
				flags : [
					{
						value : '-r, --res',
						desc  : 'Output format: "text" (default) or "json"',
					},
				],
				examples : [
					{
						value : '$0 services',
						desc  : 'List services in text format',
					},
					{
						value : '$0 services --res=json',
						desc  : 'List services as JSON',
					},
				],
			},
			{
				value      : CMD.EXPORT,
				posicional : 'chat-id',
				desc       : 'Export a chat conversation as Markdown or JSON',
				flags      : [
					{
						value : '--format <md|json>',
						desc  : 'Export format (default md)',
					},
					{
						value : '-o, --output <file>',
						desc  : 'Output file, or - for stdout',
					},
					{
						value : '--from <date>',
						desc  : 'Only messages after this date',
					},
					{
						value : '--to <date>',
						desc  : 'Only messages before this date',
					},
					{
						value : '--limit <number>',
						desc  : 'Maximum number of messages',
					},
				],
				examples : [
					{
						value : '$0 export "iMessage;-;+34607789798" --format md -o chat.md',
						desc  : 'Export a conversation to Markdown',
					},
				],
			},
			{
				value      : CMD.SEARCH,
				posicional : 'query',
				desc       : 'Search messages in the Messages database',
				flags      : [
					{
						value : '--chat <id>',
						desc  : 'Restrict search to a chat id',
					},
					{
						value : '--from <date>',
						desc  : 'Only messages after this date',
					},
					{
						value : '--to <date>',
						desc  : 'Only messages before this date',
					},
					{
						value : '--limit <number>',
						desc  : 'Maximum number of results (default 100)',
					},
				],
				examples : [
					{
						value : '$0 search "invoice" --limit 20 --json',
						desc  : 'Search messages containing "invoice"',
					},
				],
			},
			{
				value      : CMD.ATTACHMENTS,
				posicional : 'chat-id',
				desc       : 'List (and optionally save) attachments of a chat',
				flags      : [
					{
						value : '--save <dir>',
						desc  : 'Copy attachments to this directory',
					},
					{
						value : '--limit <number>',
						desc  : 'Maximum number of attachments',
					},
				],
				examples : [
					{
						value : '$0 attachments "iMessage;-;+34607789798" --save ./attachments',
						desc  : 'Save all attachments from a conversation',
					},
				],
			},
		],
	},
	fn : async ( { argv } ) => {

		const messages = new Messages()

		// 1. OPEN
		if ( argv.existsCmd( CMD.OPEN ) ) {

			await messages.open()
			console.log( successStyle( `Messages app opened successfully` ) )

		}
		// 2. SEND
		else if ( argv.existsCmd( CMD.SEND ) ) {

			const target  = argv.getFlagValue( 'to' ) || argv.getFlagValue( 't' )
			const message = argv.getFlagValue( 'message' ) || argv.getFlagValue( 'm' )
			const service = argv.getFlagValue( 'service' ) || argv.getFlagValue( 's' )

			if ( !target || !message ) {

				console.log( errorStyle( `Please specify a target and a message. Example: messages send -t "+angel@pigeonposse.com" -m "Hola!"` ) )
				return

			}

			await messages.send( target, message, service ? { service } : {} )
			console.log( successStyle( `Message sent to "${target}" successfully` ) )

		}
		// 3. LIST CHATS
		else if ( argv.existsCmd( CMD.LIST ) ) {

			const format = argv.getFlagValue( 'res' ) || argv.getFlagValue( 'r' ) || 'text'

			const nameFilter         = argv.getFlagValues( 'name' ) || argv.getFlagValues( 'n' )
			const participantsFilter = argv.getFlagValues( 'participants' ) || argv.getFlagValues( 'p' )
			const serviceFilter      = argv.getFlagValues( 'service' ) || argv.getFlagValues( 's' )

			const filterObject: Record<string, unknown> = {}

			if ( nameFilter && nameFilter.length > 0 ) {

				filterObject.name = nameFilter.length === 1 ? nameFilter[0] : nameFilter

			}

			if ( participantsFilter && participantsFilter.length > 0 ) {

				filterObject.participants = participantsFilter.length === 1 ? participantsFilter[0] : participantsFilter

			}

			if ( serviceFilter && serviceFilter.length > 0 ) {

				filterObject.service = serviceFilter.length === 1 ? serviceFilter[0] : serviceFilter

			}

			const hasFilters = Object.keys( filterObject ).length > 0
			const allChats   = await messages.get( hasFilters ? filterObject : undefined )

			if ( format === 'json' ) {

				console.log( JSON.stringify( allChats ) )

			}
			else {

				console.log( infoStyle( [ 'Total Chats:', `${allChats.length}` ] ) )

				if ( allChats.length === 0 ) return

				const formattedList = allChats.map( ( chat, index ) => {

					return [
						` ${index + 1}. [${chat.name || chat.participants[0] || chat.id}]`,
						`    • ID           : ${chat.id}`,
						`    • Name         : ${chat.name || '-'}`,
						`    • Participants : ${chat.participants.join( ', ' ) || '-'}`,
						`    • Service      : ${chat.service}`,
					].join( '\n' )

				} ).join( '\n\n' )

				console.log( `\n${formattedList}\n` )

			}

		}
		// 4. READ MESSAGES
		else if ( argv.existsCmd( CMD.MESSAGES ) ) {

			const chatId = ( argv.getCmdValues( CMD.MESSAGES ) || [] )[0]
			if ( !chatId ) {

				console.log( errorStyle( `Please specify a chat id. Example: messages messages "iMessage;-;+angel@pigeonposse.com"` ) )
				return

			}

			const limitRaw = argv.getFlagValue( 'limit' ) || argv.getFlagValue( 'l' )
			const limit    = limitRaw && !isNaN( parseInt( limitRaw, 10 ) ) ? parseInt( limitRaw, 10 ) : undefined

			const msgs = await messages.getMessages( chatId, limit ? { limit } : {} )

			if ( msgs.length === 0 ) {

				console.log( infoStyle( [ 'Messages:', 'none found' ] ) )
				return

			}

			const formattedList = msgs.map( ( msg, index ) => {

				return [
					` ${index + 1}. ${msg.content}`,
					`    • Date : ${msg.date}`,
					`    • ID   : ${msg.id}`,
				].join( '\n' )

			} ).join( '\n\n' )

			console.log( infoStyle( [ 'Total Messages:', `${msgs.length}` ] ) )
			console.log( `\n${formattedList}\n` )

		}
		// 5. LIST SERVICES
		else if ( argv.existsCmd( CMD.SERVICES ) ) {

			const format   = argv.getFlagValue( 'res' ) || argv.getFlagValue( 'r' ) || 'text'
			const services = await messages.getServices()

			if ( format === 'json' ) {

				console.log( JSON.stringify( services ) )

			}
			else {

				console.log( infoStyle( [ 'Total Services:', `${services.length}` ] ) )

				if ( services.length === 0 ) return

				const formattedList = services.map( ( service, index ) => {

					return [
						` ${index + 1}. [${service.name || service.id}]`,
						`    • ID          : ${service.id}`,
						`    • Name        : ${service.name || '-'}`,
						`    • ServiceType : ${service.serviceType || '-'}`,
					].join( '\n' )

				} ).join( '\n\n' )

				console.log( `\n${formattedList}\n` )

			}

		}

		// 6. EXPORT CONVERSATION
		else if ( argv.existsCmd( CMD.EXPORT ) ) {

			const chatId = ( argv.getCmdValues( CMD.EXPORT ) || [] )[0]
			if ( !chatId ) throw new Error( 'Please specify a chat id.' )
			const limitRaw = argv.getFlagValue( 'limit' ) || argv.getFlagValue( 'l' )
			const limit    = limitRaw ? Number( limitRaw ) : undefined
			const rows     = await messages.getMessageRecords( chatId, {
				limit,
				from : argv.getFlagValue( 'from' ),
				to   : argv.getFlagValue( 'to' ),
			} )
			const format   = ( argv.getFlagValue( 'format' ) || 'md' ).toLowerCase()
			const output   = argv.value( 'output' ) ?? argv.value( 'o' )
			let content: string
			if ( format === 'json' ) content = JSON.stringify( rows, null, 2 ) + '\n'
			else {

				const lines = [ `# Conversation ${chatId}`, '' ]
				for ( const row of rows ) {

					const who = row.fromMe ? 'Me' : ( row.handle || 'Them' )
					lines.push( `- **${who}** (${row.date || 'unknown'}): ${row.content.replace( /\n/g, ' ' )}${row.attachments ? ` _[${row.attachments} attachment(s)]_` : ''}` )

				}
				content = lines.join( '\n' ) + '\n'

			}

			if ( output ) await writeOutput( output, content )
			else if ( io.json || format === 'json' ) io.data( format === 'json' ? rows : rows )
			else io.out( content )
			if ( output && output !== '-' && !io.json ) console.log( successStyle( `Exported ${rows.length} message(s) to ${output}` ) )

		}
		// 7. SEARCH MESSAGES
		else if ( argv.existsCmd( CMD.SEARCH ) ) {

			const query = ( argv.getCmdValues( CMD.SEARCH ) || [] ).join( ' ' )
			if ( !query ) throw new Error( 'Please specify a search query.' )
			const limitRaw = argv.getFlagValue( 'limit' )
			const rows     = await messages.searchMessages( query, {
				chat  : argv.getFlagValue( 'chat' ),
				from  : argv.getFlagValue( 'from' ),
				to    : argv.getFlagValue( 'to' ),
				limit : limitRaw ? Number( limitRaw ) : undefined,
			} )
			if ( io.json ) io.data( rows )
			else if ( !rows.length ) console.log( infoStyle( [ 'Messages:', 'no matches' ] ) )
			else rows.forEach( row => console.log( `${row.date} | ${row.fromMe ? 'Me' : row.handle || 'Them'} | ${row.content}` ) )

		}
		// 8. LIST ATTACHMENTS
		else if ( argv.existsCmd( CMD.ATTACHMENTS ) ) {

			const chatId = ( argv.getCmdValues( CMD.ATTACHMENTS ) || [] )[0]
			if ( !chatId ) throw new Error( 'Please specify a chat id.' )
			const limitRaw = argv.getFlagValue( 'limit' )
			const rows     = await messages.listAttachments( chatId, {
				saveDir : argv.getFlagValue( 'save' ),
				limit   : limitRaw ? Number( limitRaw ) : undefined,
			} )
			if ( io.json ) io.data( rows )
			else if ( !rows.length ) console.log( infoStyle( [ 'Attachments:', '(none)' ] ) )
			else rows.forEach( row => console.log( `${row.date} | ${row.name} | ${row.bytes} bytes${row.savedTo ? ` -> ${row.savedTo}` : ''}` ) )

		}

	},
} )

export default cli
export {
	cli,
	Messages,
}
