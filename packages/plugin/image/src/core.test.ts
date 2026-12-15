import {
	beforeEach, describe, expect, it, vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run        : vi.fn(),
	existsFile : vi.fn(),
	ensureDir  : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Image,
	JXA_SCRIPT,
	parseJxaError,
} = await import( './core' )

const ok = ( stdout = '' ) => ( {
	code   : 0,
	stdout,
	stderr : '',
	failed : false,
} )

const fail = ( stderr = '', code = 1 ) => ( {
	code,
	stdout : '',
	stderr,
	failed : true,
} )

describe( 'parseJxaError', () => {

	it( 'extracts the message from an osascript error', () => {

		expect( parseJxaError( '/tmp/script.js: execution error: Error: Error: No foreground subject was detected in the image (-2700)\n' ) )
			.toBe( 'No foreground subject was detected in the image' )

	} )

	it( 'returns plain stderr unchanged', () => {

		expect( parseJxaError( '  something failed  ' ) ).toBe( 'something failed' )

	} )

} )

describe( 'Image.removeBackground', () => {

	beforeEach( () => {

		mocks.run.mockReset()
		mocks.existsFile.mockReset()
		mocks.ensureDir.mockReset()

		mocks.existsFile.mockResolvedValue( true )
		mocks.ensureDir.mockResolvedValue( undefined )
		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			return ok()

		} )

	} )

	it( 'writes to <name>-no-bg.png by default', async () => {

		const result = await new Image().removeBackground( '/tmp/photo.jpg' )

		expect( result ).toEqual( {
			input  : '/tmp/photo.jpg',
			output : '/tmp/photo-no-bg.png',
		} )
		expect( mocks.ensureDir ).toHaveBeenCalledWith( '/tmp' )

		const call = mocks.run.mock.calls.find( ( [ bin ] ) => bin === 'osascript' )
		expect( call?.[1] ).toEqual( [
			'-l',
			'JavaScript',
			'-e',
			JXA_SCRIPT,
			'--',
			'/tmp/photo.jpg',
			'/tmp/photo-no-bg.png',
		] )

	} )

	it( 'uses an explicit output path and creates its directory', async () => {

		const result = await new Image().removeBackground( '/tmp/photo.jpg', '/tmp/out/cutout.png' )

		expect( result.output ).toBe( '/tmp/out/cutout.png' )
		expect( mocks.ensureDir ).toHaveBeenCalledWith( '/tmp/out' )

	} )

	it( 'appends .png when the explicit output has no extension', async () => {

		const result = await new Image().removeBackground( '/tmp/photo.jpg', '/tmp/cutout' )

		expect( result.output ).toBe( '/tmp/cutout.png' )

	} )

	it( 'rejects non-png output paths', async () => {

		await expect( new Image().removeBackground( '/tmp/photo.jpg', '/tmp/cutout.jpg' ) )
			.rejects.toThrow( 'Output file must have a .png extension' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'fails when the input image does not exist', async () => {

		mocks.existsFile.mockResolvedValue( false )

		await expect( new Image().removeBackground( '/tmp/missing.jpg' ) )
			.rejects.toThrow( 'Input image does not exist or is not a file' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'requires macOS 14 or later', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'sw_vers' ) return ok( '13.6.1\n' )
			return ok()

		} )

		await expect( new Image().removeBackground( '/tmp/photo.jpg' ) )
			.rejects.toThrow( 'requires macOS 14' )
		expect( mocks.ensureDir ).not.toHaveBeenCalled()

	} )

	it( 'surfaces a readable error when osascript fails', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			return fail( '/tmp/script.js: execution error: Error: Error: No foreground subject was detected in the image (-2700)' )

		} )

		await expect( new Image().removeBackground( '/tmp/photo.jpg' ) )
			.rejects.toThrow( 'No foreground subject was detected in the image' )

	} )

} )
