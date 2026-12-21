import {
	HelpOpts,
	HelpOptsCmd,
} from './print'

export type CommandMeta = {
	/** Command does not modify system state. */
	readOnly?    : boolean
	/** Command may delete, uninstall or change system state irreversibly. */
	destructive? : boolean
	/** macOS permissions needed by the command. */
	permissions? : string[]
	/** Optional category for documentation and clients. */
	category?    : string
}

export type SchemaFlag = {
	name        : string
	aliases     : string[]
	type        : 'boolean' | 'string' | 'number' | 'array'
	required    : boolean
	description : string
	valueHint?  : string
}

export type SchemaArgument = {
	name        : string
	description : string
	required    : boolean
	type        : 'string' | 'number' | 'array'
	kind        : 'positional' | 'option'
	flag?       : string
	position?   : number
}

export type JsonSchema = {
	type       : 'object'
	properties  : Record<string, {
		type        : string | string[]
		description : string
		items?      : { type: string }
		default?    : unknown
	}>
	required?             : string[]
	additionalProperties? : boolean
}

export type SchemaCommand = {
	name        : string
	aliases     : string[]
	path        : string[]
	description : string
	usage       : string
	arguments   : SchemaArgument[]
	flags       : SchemaFlag[]
	inputSchema : JsonSchema
	examples    : {
		command     : string
		description : string
	}[]
	meta?     : CommandMeta
	commands? : SchemaCommand[]
}

export type PluginSchema = {
	plugin      : string
	name        : string
	description : string
	commands    : SchemaCommand[]
}

const stripAnsi = ( value: string ) => value.replace( new RegExp( `${String.fromCharCode( 27 )}\\[[0-9;]*m`, 'g' ), '' )

const splitCommandNames = ( value: string ) =>
	value.split( ',' ).map( item => item.trim() ).filter( Boolean )

const deduceType = ( hint?: string ): 'boolean' | 'string' | 'number' | 'array' => {

	if ( !hint ) return 'boolean'
	const clean = hint.replace( /^[<[]/, '' ).replace( /[>\]]$/, '' ).trim()
	if ( clean.endsWith( '...' ) ) return 'array'
	if ( /^(number|n|count|step|index|id|width|height|quality|dpi|percent|seconds|ms|limit|lines|size|interval|timeout|fps|copies|port|rate)$/i.test( clean ) )
		return 'number'
	return 'string'

}

export const parseFlagSpec = ( spec: string, desc = '' ): SchemaFlag[] => {

	const parts = spec.split( ',' ).map( part => part.trim() ).filter( Boolean )
	const parsed: {
		rawName : string
		hint?   : string
	}[] = []

	for ( const part of parts ) {

		const match = part.match( /^(-{1,2}[a-zA-Z0-9][\w-]*)(?:\s+(.*))?$/ )
		if ( !match?.[1] ) continue
		parsed.push( {
			rawName : match[1],
			hint    : match[2]?.trim() || undefined,
		} )

	}

	if ( !parsed.length ) return []

	const main      = parsed.find( item => item.rawName.startsWith( '--' ) ) ?? parsed[0]
	const valueHint = main.hint
	const type      = deduceType( valueHint )
	const required  = false

	return [
		{
			name    : main.rawName.replace( /^-+/, '' ),
			aliases : parsed
				.filter( item => item !== main )
				.map( item => item.rawName.startsWith( '-' ) && !item.rawName.startsWith( '--' ) ? item.rawName : `--${item.rawName.replace( /^-+/, '' )}` ),
			type,
			required,
			description : stripAnsi( desc ).trim(),
			...( valueHint ? { valueHint } : {} ),
		},
	]

}

const extractPositionals = ( spec?: boolean | string ): SchemaArgument[] => {

	if ( typeof spec !== 'string' || !spec.trim() ) return []

	const tokens: SchemaArgument[] = []
	const add                      = ( raw: string, required: boolean ) => {

		const clean = raw.trim().replace( /^[<[]/, '' ).replace( /[>\]]$/, '' )
		if ( !clean || clean === '...' ) return
		const parts = clean.split( /\s+/ ).filter( Boolean )
		for ( const part of parts ) {

			if ( !part || part === '...' ) continue
			const first = part.split( '|' )[0]
			if ( !first || first === '...' ) continue
			const isArray = first.endsWith( '...' )
			const name    = first.replace( /\.\.\.$/, '' ).replace( /[:.].*$/, '' ).replace( /[^a-zA-Z0-9_-]/g, '' )
			if ( !name || tokens.some( item => item.name === name ) ) continue
			tokens.push( {
				name,
				description : required ? 'Required argument' : 'Optional argument',
				required,
				type        : isArray ? 'array' : /number|count|value/i.test( name ) ? 'number' : 'string',
				kind        : 'positional',
				position    : tokens.length,
			} )

		}

	}

	for ( const match of spec.matchAll( /<([^>]+)>|\[([^\]]+)\]|([^\s[\]<>|]+)/g ) ) {

		if ( match[1] ) add( match[1], true )
		else if ( match[2] ) add( match[2], false )
		else if ( match[3] ) add( match[3], true )

	}

	return tokens

}

const buildInputSchema = (
	flags: SchemaFlag[],
	positional: SchemaArgument[],
): JsonSchema => {

	const properties: JsonSchema['properties'] = {}
	const required: string[]                   = []

	for ( const arg of positional ) {

		properties[arg.name] = {
			type        : arg.type,
			description : arg.description,
		}
		if ( arg.required ) required.push( arg.name )

	}

	for ( const flag of flags ) {

		const schema: JsonSchema['properties'][string] = {
			type        : flag.type === 'number' ? 'number' : flag.type === 'array' ? 'array' : flag.type === 'boolean' ? 'boolean' : 'string',
			description : flag.description || `--${flag.name}`,
		}
		if ( flag.type === 'array' ) schema.items = { type: 'string' }
		properties[flag.name] = schema
		if ( flag.required ) required.push( flag.name )

	}

	return {
		type                 : 'object',
		properties,
		...( required.length ? { required } : {} ),
		additionalProperties : false,
	}

}

const commandName = ( value: string ) => splitCommandNames( value )[0] ?? value

const buildCommand = (
	entry: HelpOptsCmd,
	parents: string[],
	plugin?: string,
): SchemaCommand => {

	const names       = splitCommandNames( entry.value )
	const canonical   = entry.value ? commandName( entry.value ) : ( plugin ?? '' )
	const path        = entry.value ? [ ...parents, canonical ].filter( Boolean ) : [ ...parents ].filter( Boolean )
	const positionals = extractPositionals( entry.posicional )
	const flags       = ( entry.flags ?? [] ).flatMap( flag => parseFlagSpec( flag.value, flag.desc ) )
	const usageParts  = [
		'umac',
		...( plugin ? [ plugin ] : [] ),
		...path,
	]
	if ( typeof entry.posicional === 'string' ) usageParts.push( `<${entry.posicional}>` )

	const command: SchemaCommand = {
		name        : canonical,
		aliases     : names.slice( 1 ),
		path,
		description : stripAnsi( entry.desc ?? '' ).trim(),
		usage       : usageParts.join( ' ' ),
		arguments   : [
			...positionals,
			...flags.map( flag => ( {
				name        : flag.name,
				description : flag.description,
				required    : flag.required,
				type        : flag.type === 'number' ? 'number' : flag.type === 'array' ? 'array' : 'string',
				kind        : 'option' as const,
				flag        : `--${flag.name}`,
			} ) ),
		],
		flags,
		inputSchema : buildInputSchema( flags, positionals ),
		examples    : ( entry.examples ?? [] ).map( example => ( {
			command : stripAnsi( example.value ).replaceAll( '$0', [
				'umac',
				plugin,
				...parents,
			].filter( Boolean ).join( ' ' ) ),
			description : stripAnsi( example.desc ?? '' ).trim(),
		} ) ),
	}

	if ( entry.meta ) command.meta = entry.meta
	if ( entry.cmds?.length ) command.commands = entry.cmds.map( child => buildCommand( child, path, plugin ) )

	return command

}

export const resolveCommandPath = ( helpOpts: HelpOpts, tokens: string[] ): string[] => {

	const path: string[]     = []
	let current: HelpOptsCmd = helpOpts

	for ( const token of tokens ) {

		const match = current.cmds?.find( cmd => splitCommandNames( cmd.value ).includes( token ) )
		if ( !match ) break
		path.push( token )
		current = match

	}

	return path

}

export const buildPluginSchema = ( helpOpts: HelpOpts, options: {
	plugin? : string
	path?   : string[]
} = {} ): PluginSchema => {

	const plugin             = options.plugin ?? helpOpts.title.replace( /^umac[- ]/i, '' )
	const path               = options.path ?? []
	let current: HelpOptsCmd = helpOpts,
		matched                = 0
	const parents: string[]  = []

	for ( const segment of path ) {

		const found = current.cmds?.find( cmd => splitCommandNames( cmd.value ).includes( segment ) )
		if ( !found ) break
		parents.push( segment )
		current = found
		matched++

	}

	if ( matched === path.length && path.length > 0 && !current.cmds?.length ) {

		const parentPath = parents.slice( 0, -1 )
		return {
			plugin,
			name        : helpOpts.title,
			description : stripAnsi( helpOpts.desc ?? '' ).trim(),
			commands    : [ buildCommand( current, parentPath, plugin ) ],
		}

	}

	if ( matched === path.length && path.length === 0 ) {

		const cmds = current.cmds ?? []
		if ( cmds.length === 1 && cmds[0].posicional === true ) {

			const synthetic: HelpOptsCmd = {
				...current,
				cmds       : [],
				value      : '',
				posicional : cmds[0].value as string,
				desc       : cmds[0].desc,
				examples   : cmds[0].examples ?? current.examples,
			}
			return {
				plugin,
				name        : helpOpts.title,
				description : stripAnsi( helpOpts.desc ?? '' ).trim(),
				commands    : [ buildCommand( synthetic, [], plugin ) ],
			}

		}
		if ( !cmds.length ) {

			return {
				plugin,
				name        : helpOpts.title,
				description : stripAnsi( helpOpts.desc ?? '' ).trim(),
				commands    : [
					buildCommand( {
						...current,
						cmds  : [],
						value : '',
						desc  : helpOpts.desc,
					}, [], plugin ),
				],
			}

		}

	}

	const effectiveParents = matched === path.length ? parents : parents.slice( 0, matched )
	return {
		plugin,
		name        : helpOpts.title,
		description : stripAnsi( helpOpts.desc ?? '' ).trim(),
		commands    : matched === path.length && current.cmds?.length
			? current.cmds.map( cmd => buildCommand( cmd, effectiveParents, plugin ) )
			: matched === path.length && matched > 0
				? [ buildCommand( current, parents.slice( 0, -1 ), plugin ) ]
				: [],
	}

}

export const flattenSchemaCommands = (
	schema: PluginSchema,
): SchemaCommand[] => {

	const out: SchemaCommand[] = []
	const walk                 = ( commands: SchemaCommand[] ) => {

		for ( const command of commands ) {

			if ( command.commands?.length ) walk( command.commands )
			else out.push( command )

		}

	}

	walk( schema.commands )
	return out

}
