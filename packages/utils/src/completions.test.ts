import {
	describe, expect, it,
} from 'vitest'

import { generateCompletions } from './completions'

import type { PluginSchema } from './schema'

const schemas: PluginSchema[] = [
	{
		plugin      : 'demo',
		name        : 'demo',
		description : 'Demo plugin',
		commands    : [
			{
				name        : 'run',
				aliases     : [],
				path        : [ 'run' ],
				description : 'Run something',
				usage       : 'umac demo run',
				arguments   : [],
				flags       : [
					{
						name        : 'fast',
						aliases     : [],
						type        : 'boolean',
						required    : false,
						description : 'Fast mode',
					},
				],
				inputSchema : {
					type       : 'object',
					properties : {},
				},
				examples : [],
			},
		],
	},
]

describe( 'generateCompletions', () => {

	it( 'renders zsh, bash and fish scripts', () => {

		const zsh  = generateCompletions( 'zsh', schemas )
		const bash = generateCompletions( 'bash', schemas )
		const fish = generateCompletions( 'fish', schemas )

		expect( zsh ).toContain( '#compdef umac' )
		expect( zsh ).toContain( 'demo' )
		expect( zsh ).toContain( '\'--fast\'' )
		expect( bash ).toContain( 'complete -F _umac_completions umac' )
		expect( bash ).toContain( 'run' )
		expect( fish ).toContain( 'complete -c umac' )
		expect( fish ).toContain( 'demo' )

	} )

	it( 'throws for unsupported shells', () => {

		expect( () => generateCompletions( 'powershell' as 'zsh', schemas ) ).toThrow( /Unsupported shell/ )

	} )

} )
