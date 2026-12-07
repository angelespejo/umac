import {
	describe, expect, it,
} from 'vitest'

import { Argv } from './argv'

const GLOBAL_BOOLEANS = [
	'help',
	'h',
	'json',
	'quiet',
	'y',
	'debug',
	'color',
]

describe( 'Argv', () => {

	it( 'splits commands and flag values', () => {

		const argv = new Argv( [
			'notes',
			'list',
			'--name',
			'open',
		] )

		expect( argv.positionals ).toEqual( [ 'notes', 'list' ] )
		expect( argv.value( 'name' ) ).toBe( 'open' )
		expect( argv.existsCmd( 'list' ) ).toBe( true )
		// The regression: a flag value must not be treated as a command.
		expect( argv.existsCmd( 'open' ) ).toBe( false )

	} )

	it( 'keeps greedy multi-value flags', () => {

		const argv = new Argv( [
			'notes',
			'move',
			'Note',
			'--to',
			'Work',
			'Projects',
		] )

		expect( argv.positionals ).toEqual( [
			'notes',
			'move',
			'Note',
		] )
		expect( argv.getFlagValues( 'to' ) ).toEqual( [ 'Work', 'Projects' ] )
		expect( argv.getFlagValue( 'to' ) ).toBe( 'Work' )

	} )

	it( 'supports --key=value', () => {

		const argv = new Argv( [
			'disk',
			'list',
			'--res=json',
		] )

		expect( argv.positionals ).toEqual( [ 'disk', 'list' ] )
		expect( argv.getFlagValue( 'res' ) ).toBe( 'json' )

	} )

	it( 'supports -k=value', () => {

		const argv = new Argv( [
			'disk',
			'list',
			'-r=json',
		] )
		expect( argv.getFlagValue( 'r' ) ).toBe( 'json' )

	} )

	it( 'supports short flags with values', () => {

		const argv = new Argv( [
			'run',
			'bash',
			'-i',
			'echo hola',
		] )

		expect( argv.positionals ).toEqual( [ 'run', 'bash' ] )
		expect( argv.value( 'i' ) ).toBe( 'echo hola' )

	} )

	it( 'knows boolean flags so they do not swallow the command', () => {

		const argv = new Argv( [
			'--json',
			'disk',
			'space',
		], GLOBAL_BOOLEANS )

		expect( argv.positionals ).toEqual( [ 'disk', 'space' ] )
		expect( argv.has( 'json' ) ).toBe( true )
		expect( argv.values( 'json' ) ).toBeUndefined()

	} )

	it( 'is greedy without a boolean-flag list (documented behavior)', () => {

		const argv = new Argv( [
			'--json',
			'disk',
			'space',
		] )

		expect( argv.positionals ).toEqual( [] )
		expect( argv.values( 'json' ) ).toEqual( [ 'disk', 'space' ] )

	} )

	it( 'parses --no-key as key=false', () => {

		const argv = new Argv( [ '--no-color', 'disk' ], GLOBAL_BOOLEANS )
		expect( argv.value( 'color' ) ).toBe( 'false' )
		expect( argv.positionals ).toEqual( [ 'disk' ] )

	} )

	it( 'stops flag values at --', () => {

		const argv = new Argv( [
			'run',
			'--',
			'-x',
			'y',
		] )
		expect( argv.positionals ).toEqual( [
			'run',
			'-x',
			'y',
		] )
		expect( argv.flags.size ).toBe( 0 )

	} )

	it( 'treats negative numbers as positionals', () => {

		const argv = new Argv( [
			'sys',
			'temperature',
			'-10',
		] )
		expect( argv.positionals ).toEqual( [
			'sys',
			'temperature',
			'-10',
		] )

	} )

	it( 'supports boolean clusters', () => {

		const argv = new Argv( [ '-abc' ] )
		expect( argv.has( 'a' ) ).toBe( true )
		expect( argv.has( 'b' ) ).toBe( true )
		expect( argv.has( 'c' ) ).toBe( true )

	} )

	it( 'accumulates repeated flags', () => {

		const argv = new Argv( [
			'x',
			'-v',
			'a',
			'-v',
			'b',
		] )
		expect( argv.values( 'v' ) ).toEqual( [ 'a', 'b' ] )

	} )

	it( 'does not treat a flag value as a command or alias', () => {

		const argv = new Argv( [
			'app',
			'install',
			'--tag',
			'i',
		] )
		expect( argv.existsCmd( 'install' ) ).toBe( true )
		expect( argv.existsCmd( 'i' ) ).toBe( false )
		expect( argv.getFlagValue( 'tag' ) ).toBe( 'i' )

	} )

	it( 'returns undefined for missing commands and flags', () => {

		const argv = new Argv( [ 'notes', 'list' ] )
		expect( argv.getCmdValues( 'missing' ) ).toBeUndefined()
		expect( argv.getFlagValue( 'missing' ) ).toBeUndefined()
		expect( argv.getFlagValues( 'missing' ) ).toBeUndefined()

	} )

	it( 'exposes positional helpers', () => {

		const argv = new Argv( [
			'notes',
			'add',
			'A',
			'B',
			'--flag',
		] )

		expect( argv.existsPositional() ).toBe( true )
		expect( argv.getPositionalAt( 2 ) ).toBe( 'A' )
		expect( argv.getPositionalAfter( 'add' ) ).toBe( 'A' )
		expect( argv.getCmds() ).toEqual( [
			'notes',
			'add',
			'A',
			'B',
		] )
		expect( new Argv( [] ).getCmds() ).toBeUndefined()

	} )

	it( 'preserves empty values and quotes', () => {

		const argv = new Argv( [
			'x',
			'--folder=',
			'--desc',
			'say "hi" & $HOME',
		] )
		expect( argv.value( 'folder' ) ).toBe( '' )
		expect( argv.value( 'desc' ) ).toBe( 'say "hi" & $HOME' )

	} )

	it( 'keeps legacy getters working', () => {

		const argv = new Argv( [
			'umac',
			'disk',
			'list',
		] )

		expect( argv.getBin() ).toBe( 'umac' )
		expect( argv.existsOpts() ).toBe( false )
		expect( argv.getCmd( 'missing' ) ).toBeUndefined()

	} )

} )
