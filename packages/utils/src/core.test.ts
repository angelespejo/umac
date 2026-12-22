import {
	afterEach, describe, expect, it, vi,
} from 'vitest'

import { Argv }                 from './argv'
import { UmacCommand }          from './core'
import {
	colorsEnabled, setColorMode,
} from './style'

const build = ( fn?: ( argv: Argv ) => Promise<void>, version = '1.2.3' ) =>
	new UmacCommand( {
		name        : 'umac-test',
		description : 'Test command',
		version,
		fn          : async ( { argv } ) => {

			if ( fn ) await fn( argv )

		},
	} )

describe( 'UmacCommand', () => {

	afterEach( () => {

		process.exitCode = 0
		setColorMode( 'auto' )
		vi.restoreAllMocks()

	} )

	it( 'prints help without args', async () => {

		const log = vi.spyOn( console, 'log' ).mockImplementation( () => {} )
		await build().run( [] )

		expect( log ).toHaveBeenCalled()
		expect( String( log.mock.calls[0][0] ) ).toContain( 'umac-test' )

	} )

	it( 'prints help with --help', async () => {

		const log = vi.spyOn( console, 'log' ).mockImplementation( () => {} )
		await build().run( [ '--help' ] )

		expect( log ).toHaveBeenCalled()

	} )

	it( 'inherits examples$0 in nested command help', async () => {

		const log = vi.spyOn( console, 'log' ).mockImplementation( () => {} )
		const cli = new UmacCommand( {
			name        : 'umac',
			description : 'Test command',
			fn          : async () => {},
			helpOpts    : {
				cmds : [
					{
						value      : 'network',
						desc       : 'Network utils',
						examples$0 : 'umac network',
						cmds       : [
							{
								value    : 'port',
								desc     : 'Check a TCP port',
								examples : [
									{
										value : '$0 port localhost 443 --timeout 1000',
										desc  : 'Check localhost port 443',
									},
								],
							},
						],
					},
				],
			},
		} )

		await cli.run( [
			'network',
			'port',
			'--help',
		] )

		const output = String( log.mock.calls[0][0] )
		expect( output ).toContain( 'umac network port localhost 443 --timeout 1000' )
		expect( output ).not.toMatch( /umac port localhost/ )

	} )

	it( 'prints the version with --version', async () => {

		const log = vi.spyOn( console, 'log' ).mockImplementation( () => {} )
		await build().run( [ '--version' ] )

		expect( String( log.mock.calls[0][0] ) ).toContain( '1.2.3' )

	} )

	it( 'does not run the command for --help', async () => {

		vi.spyOn( console, 'log' ).mockImplementation( () => {} )
		const fn = vi.fn( async () => {} )

		await build( fn ).run( [ '--help' ] )

		expect( fn ).not.toHaveBeenCalled()

	} )

	it( 'passes global boolean flags without swallowing positionals', async () => {

		let received: Argv | undefined

		await build( async argv => {

			received = argv

		} ).run( [
			'--json',
			'disk',
			'space',
		] )

		expect( received?.positionals ).toEqual( [ 'disk', 'space' ] )
		expect( received?.has( 'json' ) ).toBe( true )

	} )

	it( 'sets exitCode 1 when the command throws', async () => {

		const error = vi.spyOn( console, 'error' ).mockImplementation( () => {} )

		await build( async () => {

			throw new Error( 'boom' )

		} ).run( [ 'disk' ] )

		expect( process.exitCode ).toBe( 1 )
		expect( error ).toHaveBeenCalled()
		expect( String( error.mock.calls[0][0] ) ).toContain( 'boom' )

	} )

	it( 'emits JSON errors with --json', async () => {

		const error = vi.spyOn( console, 'error' ).mockImplementation( () => {} )

		await build( async () => {

			throw new Error( 'boom' )

		} ).run( [ 'disk', '--json' ] )

		const payload = JSON.parse( String( error.mock.calls[0][0] ) )
		expect( payload.error.message ).toBe( 'boom' )

	} )

	it( 'disables colors with --no-color', async () => {

		vi.spyOn( console, 'log' ).mockImplementation( () => {} )
		await build().run( [ '--no-color', 'disk' ] )

		expect( colorsEnabled() ).toBe( false )

	} )

	it( 'restores console.debug after running', async () => {

		const original = console.debug
		vi.spyOn( console, 'log' ).mockImplementation( () => {} )

		await build().run( [ 'disk' ] )

		expect( console.debug ).toBe( original )

	} )

} )
