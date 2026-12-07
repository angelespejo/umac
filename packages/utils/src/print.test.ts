import {
	afterEach, describe, expect, it,
} from 'vitest'

import {
	helpOut,
	visibleLength,
} from './print'
import { setColorMode } from './style'

const strip = ( value: string ) => value.replace( new RegExp( `${String.fromCharCode( 27 )}\\[[0-9;]*m`, 'g' ), '' )

describe( 'helpOut', () => {

	afterEach( () => setColorMode( 'auto' ) )

	it( 'aligns columns by visible length', () => {

		setColorMode( 'never' )

		const output = helpOut( {
			title : 'umac',
			desc  : 'test',
			cmds  : [
				{
					value : 'a',
					desc  : 'short',
				},
				{
					value : 'long-command',
					desc  : 'long',
				},
			],
		} )

		const lines = output.split( '\n' )

		expect( lines.some( l => /^ {2}a {15}short$/.test( l ) ) ).toBe( true )
		expect( lines.some( l => /^ {2}long-command {4}long$/.test( l ) ) ).toBe( true )

	} )

	it( 'produces no ANSI when colors are disabled', () => {

		setColorMode( 'never' )
		const output = helpOut( {
			title : 'umac',
			desc  : 'test',
			flags : [
				{
					value : '--x',
					desc  : 'x',
				},
			],
		} )

		expect( strip( output ) ).toBe( output )

	} )

} )

describe( 'visibleLength', () => {

	it( 'ignores ANSI sequences', () => {

		expect( visibleLength( '\u001B[32mhello\u001B[39m' ) ).toBe( 5 )
		expect( visibleLength( 'hello' ) ).toBe( 5 )

	} )

} )
