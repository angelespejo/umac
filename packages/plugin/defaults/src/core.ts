import {
	run,
	validateHomeDir,
} from '@umac-js/utils'
import {
	mkdir,
	stat,
} from 'node:fs/promises'
import { dirname } from 'node:path'

export type DefaultsType = 'string' | 'int' | 'float' | 'bool'

export type DefaultsValueType
	= | DefaultsType
		| 'array'
		| 'dictionary'
		| 'data'
		| 'date'
		| 'other'

export type DefaultsGetResult = {
	domain : string
	key    : string | null
	raw    : string
	value  : unknown
}

export type DefaultsSetOptions = {
	type? : DefaultsType
}

export type DefaultsSetResult = {
	domain : string
	key    : string
	type   : DefaultsType
	value  : string | number | boolean
}

export type DefaultsDeleteResult = {
	domain  : string
	key     : string | null
	deleted : true
}

export type DefaultsExportResult = {
	domain : string
	file   : string | null
	output : string
}

export type DefaultsImportResult = {
	domain   : string
	file     : string
	imported : true
}

type CommandResult = {
	code   : number
	stdout : string
	stderr : string
	failed : boolean
}

const assertOk = ( result: CommandResult, fallback: string ): void => {

	if ( result.failed )
		throw new Error( result.stderr.trim() || result.stdout.trim() || fallback )

}

const validateName = ( value: string, label: string ): string => {

	const trimmed = value.trim()
	if ( !trimmed ) throw new Error( `Please specify a ${label}.` )
	return trimmed

}

const splitTopLevel = ( body: string ): string[] => {

	const items: string[] = []
	let current           = '',
		depth             = 0,
		quote             = false,
		escaped           = false

	for ( const char of body ) {

		if ( escaped ) {

			current += char
			escaped  = false
			continue

		}

		if ( char === '\\' ) {

			current += char
			escaped  = true
			continue

		}

		if ( char === '"' ) {

			quote    = !quote
			current += char
			continue

		}

		if ( !quote ) {

			if ( [
				'(',
				'{',
				'[',
			].includes( char ) ) depth++
			else if ( [
				')',
				'}',
				']',
			].includes( char ) ) depth--
			else if ( char === ',' && depth === 0 ) {

				items.push( current )
				current = ''
				continue

			}

		}

		current += char

	}

	if ( current.trim() || items.length ) items.push( current )

	return items.map( item => item.trim() ).filter( Boolean )

}

/**
 * Parses the output of `defaults read-type`.
 *
 * @param   {string}            output - Raw `defaults read-type` output.
 * @returns {DefaultsValueType}        Normalized value type.
 */
export const parseDefaultsTypeOutput = ( output: string ): DefaultsValueType => {

	const match = output.trim().toLowerCase().match( /type is\s+(\w+)/ )
	const type  = match?.[1] ?? ''

	if ( type === 'boolean' || type === 'bool' ) return 'bool'
	if ( type === 'integer' || type === 'int' ) return 'int'
	if ( type === 'float' || type === 'real' ) return 'float'
	if ( type === 'string' ) return 'string'
	if ( type === 'array' ) return 'array'
	if ( type === 'dictionary' || type === 'dict' ) return 'dictionary'
	if ( type === 'data' ) return 'data'
	if ( type === 'date' ) return 'date'
	return 'other'

}

const parseDefaultsArray = ( raw: string ): unknown[] => {

	const trimmed = raw.trim()
	const body    = trimmed.startsWith( '(' ) && trimmed.endsWith( ')' )
		? trimmed.slice( 1, -1 )
		: trimmed

	return splitTopLevel( body ).map( item => parseDefaultsValue( item ) )

}

/**
 * Parses a raw `defaults read` value into a JavaScript value when possible.
 *
 * @param   {string}            raw    - Raw value.
 * @param   {DefaultsValueType} [type] - Known value type.
 * @returns {unknown}                  Parsed value.
 */
export const parseDefaultsValue = (
	raw: string,
	type?: DefaultsValueType,
): unknown => {

	const trimmed = raw.trim()
	if ( !trimmed ) return ''

	if ( type === 'bool' ) return /^(?:1|true|yes|on)$/i.test( trimmed )
	if ( type === 'int' || type === 'float' ) {

		const num = Number( trimmed )
		return Number.isFinite( num ) ? num : trimmed

	}
	if ( type === 'string' ) {

		if ( trimmed.startsWith( '"' ) && trimmed.endsWith( '"' ) ) {

			try {

				return JSON.parse( trimmed )

			}
			catch {

				return trimmed.slice( 1, -1 )

			}

		}
		return trimmed

	}
	if ( type === 'array' ) return parseDefaultsArray( trimmed )
	if ( type === 'dictionary' || type === 'data' || type === 'date' ) return trimmed

	if ( trimmed.startsWith( '(' ) && trimmed.endsWith( ')' ) ) return parseDefaultsArray( trimmed )
	if ( trimmed.startsWith( '"' ) && trimmed.endsWith( '"' ) ) {

		try {

			return JSON.parse( trimmed )

		}
		catch {

			return trimmed.slice( 1, -1 )

		}

	}
	if ( /^(?:true|false|yes|no)$/i.test( trimmed ) )
		return /^(?:true|yes)$/i.test( trimmed )
	if ( /^-?\d+$/.test( trimmed ) ) return Number( trimmed )
	if ( /^-?(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?$/i.test( trimmed ) ) return Number( trimmed )

	return trimmed

}

/**
 * Parses the comma or newline separated output of `defaults domains`.
 *
 * @param   {string}   output - Raw output.
 * @returns {string[]}        Domain names.
 */
export const parseDomains = ( output: string ): string[] =>
	output
		.split( /[,\n]/ )
		.map( domain => domain.trim() )
		.filter( Boolean )

/**
 * Infers a defaults type from a string value.
 *
 * @param   {string}       value - Raw value.
 * @returns {DefaultsType}       Inferred type.
 */
export const inferType = ( value: string ): DefaultsType => {

	const trimmed    = value.trim()
	const normalized = trimmed.toLowerCase()

	if ( [
		'true',
		'false',
		'yes',
		'no',
		'on',
		'off',
	].includes( normalized ) ) return 'bool'
	if ( /^-?\d+$/.test( trimmed ) ) return 'int'
	if ( /^-?(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?$/i.test( trimmed ) ) return 'float'
	return 'string'

}

const normalizeValue = (
	value: string,
	type : DefaultsType,
): string | number | boolean => {

	if ( type === 'bool' ) {

		const normalized = value.trim().toLowerCase()
		if ( [
			'true',
			'1',
			'yes',
			'on',
		].includes( normalized ) ) return true
		if ( [
			'false',
			'0',
			'no',
			'off',
		].includes( normalized ) ) return false
		throw new Error( `Invalid boolean value: ${value}. Use true or false.` )

	}

	if ( type === 'int' ) {

		const trimmed = value.trim()
		if ( !/^-?\d+$/.test( trimmed ) )
			throw new Error( `Invalid integer value: ${value}` )
		return Number( trimmed )

	}

	if ( type === 'float' ) {

		const trimmed = value.trim()
		const num     = Number( trimmed )
		if ( !trimmed || !Number.isFinite( num ) )
			throw new Error( `Invalid float value: ${value}` )
		return num

	}

	return value

}

export class Defaults {

	/**
	 * Reads a defaults domain or a single key.
	 *
	 * @param   {string}                     domain - Defaults domain.
	 * @param   {string}                     [key]  - Optional key.
	 * @returns {Promise<DefaultsGetResult>}        Parsed value and raw output.
	 */
	async get( domain: string, key?: string ): Promise<DefaultsGetResult> {

		const domainName = validateName( domain, 'defaults domain' )
		const keyName    = key === undefined ? undefined : validateName( key, 'defaults key' )
		const result     = await run( 'defaults', keyName
			? [
				'read',
				domainName,
				keyName,
			]
			: [ 'read', domainName ] )

		assertOk( result, `Could not read defaults for ${domainName}` )

		let type: DefaultsValueType | undefined
		if ( keyName ) {

			const typeResult = await run( 'defaults', [
				'read-type',
				domainName,
				keyName,
			] )
			if ( !typeResult.failed ) type = parseDefaultsTypeOutput( typeResult.stdout )

		}

		const raw = result.stdout.trim()
		return {
			domain : domainName,
			key    : keyName ?? null,
			raw,
			value  : parseDefaultsValue( raw, type ),
		}

	}

	/**
	 * Writes a value to a defaults domain key.
	 *
	 * @param   {string}                     domain    - Defaults domain.
	 * @param   {string}                     key       - Key name.
	 * @param   {string}                     value     - Raw value.
	 * @param   {DefaultsSetOptions}         [options] - Value type options.
	 * @returns {Promise<DefaultsSetResult>}           Written value.
	 */
	async set(
		domain: string,
		key: string,
		value: string,
		options: DefaultsSetOptions = {},
	): Promise<DefaultsSetResult> {

		const domainName = validateName( domain, 'defaults domain' )
		const keyName    = validateName( key, 'defaults key' )
		const type       = options.type ?? inferType( value )
		const normalized = normalizeValue( value, type )
		const flag       = type === 'bool'
			? '-bool'
			: type === 'int'
				? '-int'
				: type === 'float'
					? '-float'
					: '-string'
		const argument   = type === 'bool'
			? ( normalized ? 'true' : 'false' )
			: String( normalized )

		const result = await run( 'defaults', [
			'write',
			domainName,
			keyName,
			flag,
			argument,
		] )
		assertOk( result, `Could not write defaults key ${domainName} ${keyName}` )

		return {
			domain : domainName,
			key    : keyName,
			type,
			value  : normalized,
		}

	}

	/**
	 * Deletes a defaults domain or one of its keys.
	 *
	 * @param   {string}                        domain - Defaults domain.
	 * @param   {string}                        [key]  - Optional key.
	 * @returns {Promise<DefaultsDeleteResult>}        Delete result.
	 */
	async delete( domain: string, key?: string ): Promise<DefaultsDeleteResult> {

		const domainName = validateName( domain, 'defaults domain' )
		const keyName    = key === undefined ? undefined : validateName( key, 'defaults key' )
		const result     = await run( 'defaults', [
			'delete',
			domainName,
			...( keyName ? [ keyName ] : [] ),
		] )

		assertOk( result, `Could not delete defaults for ${domainName}` )

		return {
			domain  : domainName,
			key     : keyName ?? null,
			deleted : true,
		}

	}

	/**
	 * Lists available defaults domains.
	 *
	 * @returns {Promise<string[]>} Domain names.
	 */
	async domains(): Promise<string[]> {

		const result = await run( 'defaults', [ 'domains' ] )
		assertOk( result, 'Could not list defaults domains' )
		return parseDomains( result.stdout )

	}

	/**
	 * Exports a defaults domain as XML plist output or to a file.
	 *
	 * @param   {string}                        domain - Defaults domain.
	 * @param   {string}                        [file] - Output plist path.
	 * @returns {Promise<DefaultsExportResult>}        Export result.
	 */
	async exportDomain( domain: string, file?: string ): Promise<DefaultsExportResult> {

		const domainName = validateName( domain, 'defaults domain' )

		if ( file ) {

			const resolved = validateHomeDir( file )
			await mkdir( dirname( resolved ), { recursive: true } )
			const result = await run( 'defaults', [
				'export',
				domainName,
				resolved,
			] )
			assertOk( result, `Could not export defaults domain ${domainName}` )
			return {
				domain : domainName,
				file   : resolved,
				output : result.stdout,
			}

		}

		const result = await run( 'defaults', [
			'export',
			domainName,
			'-',
		] )
		assertOk( result, `Could not export defaults domain ${domainName}` )

		return {
			domain : domainName,
			file   : null,
			output : result.stdout,
		}

	}

	/**
	 * Imports a plist file into a defaults domain.
	 *
	 * @param   {string}                        domain - Defaults domain.
	 * @param   {string}                        file   - Input plist path.
	 * @returns {Promise<DefaultsImportResult>}        Import result.
	 */
	async importDomain( domain: string, file: string ): Promise<DefaultsImportResult> {

		const domainName = validateName( domain, 'defaults domain' )
		const resolved   = validateHomeDir( file )
		const stats      = await stat( resolved )

		if ( !stats.isFile() ) throw new Error( `Import path is not a file: ${resolved}` )

		const result = await run( 'defaults', [
			'import',
			domainName,
			resolved,
		] )
		assertOk( result, `Could not import defaults domain ${domainName}` )

		return {
			domain   : domainName,
			file     : resolved,
			imported : true,
		}

	}

}
