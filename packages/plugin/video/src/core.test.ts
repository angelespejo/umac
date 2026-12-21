import path from 'node:path'
import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( { run: vi.fn() } ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Video,
	resolvePreset,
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

const input = '/tmp/clip.mov'

const jxaInfo = {
	duration   : 12.5,
	width      : 1920,
	height     : 1080,
	fps        : 30,
	videoCodec : 'h264',
	audioCodec : 'aac',
	codecs     : [ 'h264', 'aac' ],
	hasVideo   : true,
	hasAudio   : true,
}

const mdlsJson = JSON.stringify( {
	kMDItemDurationSeconds : 12.5,
	kMDItemPixelWidth      : 1920,
	kMDItemPixelHeight     : 1080,
	kMDItemCodecs          : [ 'H.264', 'AAC' ],
	kMDItemVideoBitRate    : 5000000,
} )

beforeEach( () => {

	mocks.run.mockReset()

} )

describe( 'resolvePreset', () => {

	it( 'resolves aliases and exact preset names', () => {

		expect( resolvePreset( 'highest' ) ).toBe( 'PresetHighestQuality' )
		expect( resolvePreset( '1280x720' ) ).toBe( 'Preset1280x720' )
		expect( resolvePreset( '960x540' ) ).toBe( 'Preset960x540' )
		expect( resolvePreset( 'PresetAppleM4V720pHD' ) ).toBe( 'PresetAppleM4V720pHD' )
		expect( resolvePreset( 'AVAssetExportPreset1280x720' ) ).toBe( 'Preset1280x720' )

	} )

	it( 'rejects unknown presets', () => {

		expect( () => resolvePreset( 'does-not-exist' ) ).toThrow( 'Unknown video preset' )

	} )

} )

describe( 'Video.info', () => {

	it( 'merges mdls and AVFoundation metadata', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'mdls' ) return ok( mdlsJson )
			if ( bin === 'osascript' ) return ok( JSON.stringify( jxaInfo ) )
			return fail( 'unexpected' )

		} )

		const info = await new Video().info( input )

		expect( info ).toEqual( {
			path       : path.resolve( input ),
			duration   : 12.5,
			width      : 1920,
			height     : 1080,
			fps        : 30,
			codecs     : [ 'h264', 'aac' ],
			videoCodec : 'h264',
			audioCodec : 'aac',
			hasVideo   : true,
			hasAudio   : true,
			bitrate    : 5000000,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'mdls', expect.arrayContaining( [ '-json', path.resolve( input ) ] ) )

	} )

	it( 'falls back to mdls when JXA fails', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'mdls' ) return ok( mdlsJson )
			return fail( 'execution error: Error: Error: AVFoundation unavailable (-2700)' )

		} )

		const info = await new Video().info( input )

		expect( info.duration ).toBe( 12.5 )
		expect( info.fps ).toBeNull()
		expect( info.codecs ).toEqual( [ 'h264', 'aac' ] )

	} )

	it( 'throws when both sources fail', async () => {

		mocks.run.mockResolvedValue( fail( 'not found' ) )

		await expect( new Video().info( input ) ).rejects.toThrow( 'Could not read video information' )

	} )

} )

describe( 'Video.convert', () => {

	it( 'runs avconvert with a mapped preset and derived output', async () => {

		mocks.run.mockResolvedValue( ok() )

		const result = await new Video().convert( input, undefined, '1280x720' )

		expect( result ).toEqual( {
			input  : path.resolve( input ),
			output : path.resolve( '/tmp/clip.converted.mov' ),
			preset : 'Preset1280x720',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'avconvert', [
			'--source',
			path.resolve( input ),
			'--output',
			path.resolve( '/tmp/clip.converted.mov' ),
			'--preset',
			'Preset1280x720',
			'--replace',
		] )

	} )

	it( 'uses the provided output and surfaces avconvert errors', async () => {

		mocks.run.mockResolvedValue( fail( 'avconvert: unsupported input' ) )

		await expect( new Video().convert( input, '/tmp/out.mp4', '960x540' ) )
			.rejects.toThrow( 'avconvert: unsupported input' )

	} )

} )

describe( 'Video.trim', () => {

	it( 'passes start and duration to avconvert', async () => {

		mocks.run.mockResolvedValue( ok() )

		const result = await new Video().trim( input, '/tmp/trimmed.mov', {
			start    : 5,
			duration : 10,
			preset   : 'PresetAppleM4V720pHD',
		} )

		expect( result.start ).toBe( 5 )
		expect( result.duration ).toBe( 10 )
		expect( mocks.run ).toHaveBeenCalledWith( 'avconvert', [
			'--source',
			path.resolve( input ),
			'--output',
			path.resolve( '/tmp/trimmed.mov' ),
			'--preset',
			'PresetAppleM4V720pHD',
			'--start',
			'5',
			'--duration',
			'10',
			'--replace',
		] )

	} )

	it( 'validates trim options', async () => {

		const video = new Video()

		await expect( video.trim( input, undefined, {
			start    : -1,
			duration : 5,
		} ) ).rejects.toThrow( 'Start time' )

		await expect( video.trim( input, undefined, {
			start    : 0,
			duration : 0,
		} ) ).rejects.toThrow( 'Duration' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )

describe( 'Video.thumbnail', () => {

	it( 'generates a thumbnail through JXA', async () => {

		const output = '/tmp/thumb.png'
		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			input,
			output,
			time   : 2,
			width  : 1280,
			height : 720,
		} ) ) )

		const result = await new Video().thumbnail( input, output, 2 )

		expect( result.width ).toBe( 1280 )
		const call = mocks.run.mock.calls[0]
		expect( call[0] ).toBe( 'osascript' )
		expect( call[1] ).toContain( 'JavaScript' )
		expect( call[1][3] ).toContain( 'AVAssetImageGenerator' )
		expect( call[1].slice( -3 ) ).toEqual( [
			path.resolve( input ),
			path.resolve( output ),
			'2',
		] )

	} )

	it( 'validates thumbnail format and surfaces JXA errors', async () => {

		const video = new Video()

		await expect( video.thumbnail( input, '/tmp/thumb.webp' ) ).rejects.toThrow( '.jpg' )
		expect( mocks.run ).not.toHaveBeenCalled()

		mocks.run.mockResolvedValue( fail( '/tmp/script.js: execution error: Error: Error: Could not generate thumbnail. (-2700)' ) )
		await expect( video.thumbnail( input, '/tmp/thumb.jpg', 1 ) ).rejects.toThrow( 'Could not generate thumbnail.' )

	} )

} )

describe( 'Video.frames', () => {

	it( 'extracts frames with a count payload', async () => {

		const outputDir = '/tmp/frames'
		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			input,
			outputDir,
			count  : 2,
			frames : [
				{
					index  : 1,
					time   : 0,
					path   : '/tmp/frames/frame-0001.jpg',
					width  : 1920,
					height : 1080,
				},
			],
		} ) ) )

		const result = await new Video().frames( input, outputDir, { count: 2 } )

		expect( result.count ).toBe( 2 )
		const args         = mocks.run.mock.calls[0][1] as string[]
		const payloadIndex = args.indexOf( '--' ) + 1
		expect( JSON.parse( args[payloadIndex + 2] ) ).toEqual( { count: 2 } )

	} )

	it( 'supports interval mode and validates options', async () => {

		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			input,
			outputDir : '/tmp/frames',
			count     : 1,
			frames    : [],
		} ) ) )

		const video = new Video()

		await video.frames( input, '/tmp/frames', { interval: 1.5 } )
		const args         = mocks.run.mock.calls[0][1] as string[]
		const payloadIndex = args.indexOf( '--' ) + 1
		expect( JSON.parse( args[payloadIndex + 2] ) ).toEqual( { interval: 1.5 } )

		await expect( video.frames( input, '/tmp/frames', {
			count    : 2,
			interval : 1,
		} ) ).rejects.toThrow( 'only one' )
		await expect( video.frames( input, '/tmp/frames', { count: 0 } ) ).rejects.toThrow( 'positive integer' )
		await expect( video.frames( input, '', { count: 2 } ) ).rejects.toThrow( 'output directory' )

	} )

} )

describe( 'Video.gif', () => {

	it( 'creates a GIF with fps and width options', async () => {

		const output = '/tmp/clip.gif'
		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			input,
			output,
			fps    : 12,
			width  : 640,
			frames : 30,
			size   : {
				width  : 640,
				height : 360,
			},
		} ) ) )

		const result = await new Video().gif( input, undefined, {
			fps   : 12,
			width : 640,
		} )

		expect( result.output ).toBe( output )
		expect( result.frames ).toBe( 30 )
		const args         = mocks.run.mock.calls[0][1] as string[]
		const payloadIndex = args.indexOf( '--' ) + 1
		expect( args[payloadIndex + 1] ).toBe( path.resolve( output ) )
		expect( JSON.parse( args[payloadIndex + 2] ) ).toEqual( {
			fps   : 12,
			width : 640,
		} )

	} )

	it( 'validates GIF options', async () => {

		const video = new Video()

		await expect( video.gif( input, undefined, { fps: 0 } ) ).rejects.toThrow( 'FPS' )
		await expect( video.gif( input, undefined, { width: 0 } ) ).rejects.toThrow( 'Width' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )
