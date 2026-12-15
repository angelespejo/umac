import {
	beforeEach, describe, expect, it, vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( { run: vi.fn() } ) )

vi.mock( './exec', () => mocks )

const {
	runJXA,
	runJXACode,
} = await import( './jxa' )

const ok = ( stdout = '' ) => ( {
	code   : 0,
	stdout,
	stderr : '',
	failed : false,
} )

const fail = ( stderr = '' ) => ( {
	code   : 1,
	stdout : '',
	stderr,
	failed : true,
} )

describe( 'JXA helpers', () => {

	beforeEach( () => {

		mocks.run.mockReset()

	} )

	it( 'runs raw JXA code through osascript stdin', async () => {

		mocks.run.mockResolvedValue( ok( '{"result":"hello"}\n' ) )

		const result = await runJXACode( '1 + 1' )

		expect( result ).toBe( 'hello' )
		expect( mocks.run ).toHaveBeenCalledWith(
			'osascript',
			[ '-l', 'JavaScript' ],
			expect.objectContaining( {
				input : '1 + 1',
				env   : expect.objectContaining( { OSA_ARGS: '[]' } ),
			} ),
		)

	} )

	it( 'serializes function arguments into OSA_ARGS', async () => {

		mocks.run.mockResolvedValue( ok( '{"result":{"ok":true}}' ) )

		const result = await runJXA<{ ok: boolean }>(
			( a: string, b: number ) => ( { ok: a === 'x' && b === 2 } ),
			'x',
			2,
		)

		expect( result ).toEqual( { ok: true } )
		const options = mocks.run.mock.calls[0][2]
		expect( JSON.parse( options.env.OSA_ARGS ) ).toEqual( [ 'x', 2 ] )
		expect( options.input ).toContain( 'JSON.stringify({ result: out })' )

	} )

	it( 'returns raw stdout when it is not JSON', async () => {

		mocks.run.mockResolvedValue( ok( 'plain output' ) )

		await expect( runJXACode( '1' ) ).resolves.toBe( 'plain output' )

	} )

	it( 'returns undefined when there is no output', async () => {

		mocks.run.mockResolvedValue( ok() )

		await expect( runJXACode( '1' ) ).resolves.toBeUndefined()

	} )

	it( 'throws with stderr when osascript fails', async () => {

		mocks.run.mockResolvedValue( fail( 'execution error: boom' ) )

		await expect( runJXACode( '1' ) ).rejects.toThrow( 'execution error: boom' )

	} )

} )
