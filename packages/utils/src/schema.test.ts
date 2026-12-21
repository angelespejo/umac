import {
	describe, expect, it,
} from 'vitest'

import {
	buildPluginSchema,
	flattenSchemaCommands,
	parseFlagSpec,
	buildPluginSchema as buildSchema,
} from './schema'

import type { HelpOpts } from './print'

const helpOpts: HelpOpts = {
	title        : 'demo',
	desc         : 'Demo plugin',
	helpURL      : 'https://example.com',
	flagsGeneral : [],
	cmds         : [
		{
			value      : 'convert, cv',
			posicional : 'input [output]',
			desc       : 'Convert something',
			flags      : [
				{
					value : '-q, --quality <number>',
					desc  : 'Output quality',
				},
				{
					value : '--fast',
					desc  : 'Fast mode',
				},
				{
					value : '--tag <string...>',
					desc  : 'Tags',
				},
			],
			examples : [
				{
					value : '$0 convert a.png b.png',
					desc  : 'Convert a file',
				},
			],
			meta : { readOnly: false },
		},
		{
			value : 'tools',
			desc  : 'Nested commands',
			cmds  : [
				{
					value : 'clean',
					desc  : 'Clean things',
					meta  : { destructive: true },
				},
			],
		},
	],
}

describe( 'parseFlagSpec', () => {

	it( 'merges short and long names with a value hint', () => {

		expect( parseFlagSpec( '-q, --quality <number>', 'Output quality' ) ).toEqual( [
			{
				name        : 'quality',
				aliases     : [ '-q' ],
				type        : 'number',
				required    : false,
				description : 'Output quality',
				valueHint   : '<number>',
			},
		] )

	} )

	it( 'supports boolean and multi-value flags', () => {

		expect( parseFlagSpec( '--fast', 'Fast mode' )[0] ).toMatchObject( {
			name : 'fast',
			type : 'boolean',
		} )
		expect( parseFlagSpec( '--tag <string...>', 'Tags' )[0] ).toMatchObject( {
			name : 'tag',
			type : 'array',
		} )

	} )

} )

describe( 'buildPluginSchema', () => {

	it( 'builds commands, arguments and JSON schema', () => {

		const schema  = buildSchema( helpOpts, { plugin: 'demo' } )
		const convert = schema.commands[0]

		expect( schema.plugin ).toBe( 'demo' )
		expect( convert.name ).toBe( 'convert' )
		expect( convert.aliases ).toEqual( [ 'cv' ] )
		expect( convert.arguments.map( arg => arg.name ) ).toEqual( [
			'input',
			'output',
			'quality',
			'fast',
			'tag',
		] )
		expect( convert.inputSchema.required ).toEqual( [ 'input' ] )
		expect( convert.inputSchema.properties.tag ).toMatchObject( {
			type  : 'array',
			items : { type: 'string' },
		} )
		expect( convert.examples[0].command ).toBe( 'umac demo convert a.png b.png' )

	} )

	it( 'flattens nested commands and preserves metadata', () => {

		const schema = buildPluginSchema( helpOpts, { plugin: 'demo' } )
		const flat   = flattenSchemaCommands( schema )

		expect( flat.map( command => command.path.join( ' ' ) ) ).toEqual( [ 'convert', 'tools clean' ] )
		expect( flat[1].meta?.destructive ).toBe( true )

	} )

} )
