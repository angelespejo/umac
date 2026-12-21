import { type SchemaCommand } from '@umac-js/utils'
import { spawn }              from 'node:child_process'
import process                from 'node:process'

import type { CatalogEntry } from './catalog'

type JsonRpcRequest = {
	jsonrpc : '2.0'
	id?     : string | number | null
	method  : string
	params? : Record<string, unknown>
}

type JsonRpcResponse = {
	jsonrpc : '2.0'
	id      : string | number | null
	result? : unknown
	error?  : {
		code    : number
		message : string
		data?   : unknown
	}
}

export type McpTool = {
	name        : string
	description : string
	inputSchema : SchemaCommand['inputSchema']
	annotations : {
		readOnlyHint?    : boolean
		destructiveHint? : boolean
		idempotentHint?  : boolean
		openWorldHint?   : boolean
	}
	command : SchemaCommand
	plugin  : string
}

export type McpOptions = {
	version?          : string
	allow?            : string[]
	deny?             : string[]
	allowDestructive? : boolean
	runner?            : ( args: string[] ) => Promise<{
		stdout : string
		stderr : string
		code   : number
	}>
}

const ALWAYS_BLOCKED_PATHS = [
	'dialog',
	'alert',
	'prompt',
]

const DESTRUCTIVE_RE = /(uninstall|remove|delete|shutdown|reboot|eject|clear|trash|cancel|kill|unload|destroy|format|erase|sleep-now|force)/i

const isBlockedInteractive = ( tool: Pick<McpTool, 'plugin' | 'command'> ) => {

	if ( tool.plugin !== 'interacting' ) return false
	return tool.command.path.some( segment => ALWAYS_BLOCKED_PATHS.includes( segment ) )

}

const isDestructive = ( tool: Pick<McpTool, 'plugin' | 'command'> ) => {

	if ( tool.command.meta?.destructive === true ) return true
	if ( tool.command.meta?.readOnly === true ) return false
	const signature = `${tool.plugin} ${tool.command.path.join( ' ' )} ${tool.command.name}`
	return DESTRUCTIVE_RE.test( signature )

}

export const toolName = ( plugin: string, command: SchemaCommand ) =>
	[
		'umac',
		plugin,
		...command.path,
	].map( part => part.replace( /[^a-zA-Z0-9_]/g, '_' ).replace( /_+/g, '_' ) ).filter( Boolean ).join( '_' )

export const buildTools = ( entries: CatalogEntry[], options: McpOptions = {} ): McpTool[] => {

	const allow            = options.allow?.length ? new Set( options.allow ) : undefined
	const deny             = new Set( options.deny ?? [] )
	const allowDestructive = Boolean( options.allowDestructive )
	const tools: McpTool[] = []

	for ( const entry of entries ) {

		if ( allow && !allow.has( entry.id ) ) continue
		if ( deny.has( entry.id ) ) continue

		const visit = ( command: SchemaCommand ) => {

			if ( command.commands?.length ) {

				for ( const child of command.commands ) visit( child )
				return

			}

			const tool: McpTool = {
				name        : toolName( entry.id, command ),
				description : command.description || `${entry.id} ${command.path.join( ' ' )}`,
				inputSchema : command.inputSchema,
				annotations : {
					readOnlyHint    : command.meta?.readOnly ?? false,
					destructiveHint : isDestructive( {
						plugin : entry.id,
						command,
					} ),
					idempotentHint : false,
					openWorldHint  : false,
				},
				command,
				plugin : entry.id,
			}

			if ( isBlockedInteractive( tool ) ) return
			if ( tool.annotations.destructiveHint && !allowDestructive ) return
			tools.push( tool )

		}

		for ( const command of entry.schema.commands ) visit( command )

	}

	return tools

}

export const commandToArgs = ( tool: McpTool, input: Record<string, unknown> = {} ): string[] => {

	const args: string[] = [ tool.plugin, ...tool.command.path ]
	const positionals    = tool.command.arguments.filter( arg => arg.kind === 'positional' )

	for ( const arg of positionals ) {

		const value = input[arg.name]
		if ( value === undefined || value === null || value === '' ) continue
		if ( Array.isArray( value ) ) args.push( ...value.map( String ) )
		else args.push( String( value ) )

	}

	for ( const flag of tool.command.flags ) {

		const value = input[flag.name] ?? input[flag.aliases[0] ?? '']
		if ( value === undefined || value === null ) continue

		if ( flag.type === 'boolean' ) {

			if ( value === true || value === 'true' || value === '1' ) args.push( `--${flag.name}` )
			continue

		}

		if ( Array.isArray( value ) ) {

			if ( !value.length ) continue
			args.push( `--${flag.name}`, ...value.map( String ) )

		}
		else args.push( `--${flag.name}`, String( value ) )

	}

	args.push( '--json' )
	return args

}

const resolveSelfCommand = (): {
	command : string
	prefix  : string[]
} => {

	const env = process.env.UMAC_MCP_COMMAND
	if ( env ) return {
		command : env,
		prefix  : [],
	}

	const script = process.argv[1]
	if ( script && /\.(mjs|cjs|js)$/.test( script ) && !script.includes( 'node_modules' ) ) {

		return {
			command : process.execPath,
			prefix  : [ script ],
		}

	}

	if ( process.versions.bun ) return {
		command : process.execPath,
		prefix  : [],
	}

	return {
		command : 'umac',
		prefix  : [],
	}

}

export const defaultRunner = async ( args: string[] ): Promise<{
	stdout : string
	stderr : string
	code   : number
}> => {

	const {
		command, prefix,
	} = resolveSelfCommand()

	return await new Promise( resolve => {

		const child = spawn( command, [ ...prefix, ...args ], {
			stdio : [
				'ignore',
				'pipe',
				'pipe',
			],
		} )
		let stdout  = '',
			stderr  = ''
		const timer = setTimeout( () => child.kill( 'SIGKILL' ), 5 * 60 * 1000 )
		child.stdout.on( 'data', chunk => {

			stdout += chunk.toString()

		} )
		child.stderr.on( 'data', chunk => {

			stderr += chunk.toString()

		} )
		child.on( 'error', error => {

			clearTimeout( timer )
			resolve( {
				stdout,
				stderr : error.message,
				code   : 127,
			} )

		} )
		child.on( 'close', code => {

			clearTimeout( timer )
			resolve( {
				stdout,
				stderr,
				code : code ?? 1,
			} )

		} )

	} )

}

const parseJsonSafe = ( value: string ): unknown => {

	try {

		return JSON.parse( value )

	}
	catch {

		return undefined

	}

}

export const executeTool = async (
	tool: McpTool,
	input: Record<string, unknown>,
	runner: NonNullable<McpOptions['runner']> = defaultRunner,
) => {

	const args                              = commandToArgs( tool, input )
	const result                            = await runner( args )
	const parsed                            = parseJsonSafe( result.stdout.trim() )
	const text                              = result.stdout.trim() || result.stderr.trim() || ( result.code === 0 ? 'OK' : 'Command failed' )
	const response: Record<string, unknown> = {
		content : [
			{
				type : 'text',
				text,
			},
		],
		isError : result.code !== 0,
	}

	if ( parsed && typeof parsed === 'object' ) response.structuredContent = parsed
	if ( result.code !== 0 && result.stderr.trim() ) response.content = [
		{
			type : 'text',
			text : result.stderr.trim(),
		},
	]

	return response

}

const errorResponse = (
	id: string | number | null,
	code: number,
	message: string,
): JsonRpcResponse => ( {
	jsonrpc : '2.0',
	id,
	error   : {
		code,
		message,
	},
} )

export const createMcpServer = ( entries: CatalogEntry[], options: McpOptions = {} ) => {

	const tools   = buildTools( entries, options )
	const toolMap = new Map( tools.map( tool => [ tool.name, tool ] ) )
	const version = options.version ?? '0.0.0'
	const runner  = options.runner ?? defaultRunner

	const listResources = () => ( {
		resources : [
			{
				uri         : 'umac://schema/catalog',
				name        : 'umac command catalog',
				description : 'JSON catalog of every plugin command and its arguments',
				mimeType    : 'application/json',
			},
			...entries.map( entry => ( {
				uri         : `umac://schema/${entry.id}`,
				name        : `umac ${entry.id} schema`,
				description : entry.schema.description || entry.id,
				mimeType    : 'application/json',
			} ) ),
		],
	} )

	const readResource = ( uri: string ) => {

		if ( uri === 'umac://schema/catalog' )
			return {
				contents : [
					{
						uri,
						mimeType : 'application/json',
						text     : JSON.stringify( entries, null, 2 ),
					},
				],
			}

		const match = uri.match( /^umac:\/\/schema\/([a-z0-9-]+)$/i )
		if ( match ) {

			const entry = entries.find( item => item.id === match[1] )
			if ( entry ) return {
				contents : [
					{
						uri,
						mimeType : 'application/json',
						text     : JSON.stringify( entry.schema, null, 2 ),
					},
				],
			}

		}

		throw new Error( `Unknown resource: ${uri}` )

	}

	const handle = async ( request: JsonRpcRequest ): Promise<JsonRpcResponse | undefined> => {

		const id = request.id ?? null

		if ( request.jsonrpc !== '2.0' || typeof request.method !== 'string' )
			return errorResponse( id, -32600, 'Invalid Request' )

		if ( request.method.startsWith( 'notifications/' ) ) return undefined

		switch ( request.method ) {

			case 'initialize' : {

				const requested = String( request.params?.protocolVersion ?? '2024-11-05' )
				return {
					jsonrpc : '2.0',
					id,
					result  : {
						protocolVersion : requested,
						capabilities    : {
							tools     : { listChanged: false },
							resources : {
								subscribe   : false,
								listChanged : false,
							},
						},
						serverInfo : {
							name : 'umac',
							version,
						},
						instructions : 'Native, offline macOS utilities. Call tools with JSON arguments; every tool returns JSON in structuredContent.',
					},
				}

			}

			case 'ping' : return {
				jsonrpc : '2.0',
				id,
				result  : {},
			}

			case 'tools/list' : return {
				jsonrpc : '2.0',
				id,
				result  : {
					tools : tools.map( tool => ( {
						name        : tool.name,
						description : tool.description,
						inputSchema : tool.inputSchema,
						annotations : tool.annotations,
					} ) ),
				},
			}

			case 'tools/call' : {

				const name  = String( request.params?.name ?? '' )
				const tool  = toolMap.get( name )
				const input = ( request.params?.arguments ?? {} ) as Record<string, unknown>
				if ( !tool ) return errorResponse( id, -32602, `Unknown tool: ${name}` )
				try {

					const result = await executeTool( tool, input, runner )
					return {
						jsonrpc : '2.0',
						id,
						result,
					}

				}
				catch ( error ) {

					return {
						jsonrpc : '2.0',
						id,
						result  : {
							content : [
								{
									type : 'text',
									text : error instanceof Error ? error.message : String( error ),
								},
							],
							isError : true,
						},
					}

				}

			}

			case 'resources/list' : return {
				jsonrpc : '2.0',
				id,
				result  : listResources(),
			}

			case 'resources/read' : {

				try {

					return {
						jsonrpc : '2.0',
						id,
						result  : readResource( String( request.params?.uri ?? '' ) ),
					}

				}
				catch ( error ) {

					return errorResponse( id, -32602, error instanceof Error ? error.message : String( error ) )

				}

			}

			case 'prompts/list' : return {
				jsonrpc : '2.0',
				id,
				result  : { prompts: [] },
			}

			default : return errorResponse( id, -32601, `Method not found: ${request.method}` )

		}

	}

	const serve = async (): Promise<void> => {

		process.stdin.setEncoding( 'utf8' )
		let buffer = ''

		const write = ( value: JsonRpcResponse ) => {

			process.stdout.write( `${JSON.stringify( value )}\n` )

		}

		const processLine = async ( line: string ) => {

			const trimmed = line.trim()
			if ( !trimmed ) return

			let request: JsonRpcRequest
			try {

				request = JSON.parse( trimmed ) as JsonRpcRequest

			}
			catch {

				write( errorResponse( null, -32700, 'Parse error' ) )
				return

			}

			try {

				const response = await handle( request )
				if ( response && request.id !== undefined ) write( response )

			}
			catch ( error ) {

				if ( request.id !== undefined )
					write( errorResponse( request.id ?? null, -32603, error instanceof Error ? error.message : String( error ) ) )

			}

		}

		process.stdin.on( 'data', chunk => {

			buffer     += chunk
			const lines = buffer.split( '\n' )
			buffer      = lines.pop() ?? ''
			for ( const line of lines ) void processLine( line )

		} )

		await new Promise<void>( resolve => {

			process.stdin.on( 'end', () => {

				if ( buffer.trim() ) void processLine( buffer ).finally( () => resolve() )
				else resolve()

			} )

		} )

	}

	return {
		tools,
		handle,
		serve,
	}

}

export type McpServer = ReturnType<typeof createMcpServer>
