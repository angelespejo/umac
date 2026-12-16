import {
	mkdtemp,
	rm,
	writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join }   from 'node:path'
import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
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
	ANALYZE_SCRIPT,
	FEATURE_PRINT_SCRIPT,
	METADATA_SCRIPT,
	OCR_LANGUAGES_SCRIPT,
	PALETTE_SCRIPT,
} = await import( './scripts' )

const { Image }                   = await import( './core' )
const { buildDescriptionSummary } = await import( './info' )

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

const metadataPayload = {
	typeIdentifier : 'public.png',
	props          : {
		'PixelWidth'  : 100,
		'PixelHeight' : 50,
		'ColorModel'  : 'RGB',
		'Depth'       : 8,
		'HasAlpha'    : true,
		'DPIWidth'    : 72,
		'DPIHeight'   : 72,
		'ProfileName' : 'sRGB',
		'{Exif}'      : { Make: 'TestMake' },
		'{GPS}'       : {},
		'{TIFF}'      : {},
	},
}

const palettePixels = ( colors: number[][] ) => {

	const pixels: number[] = []
	for ( const color of colors ) pixels.push( color[0], color[1], color[2], color[3] ?? 255 )
	return JSON.stringify( {
		grid : 2,
		pixels,
	} )

}

const vectorBase64 = ( values: number[] ): string =>
	Buffer.from( new Float32Array( values ).buffer ).toString( 'base64' )

let tempDir : string,
	imagePath : string

beforeAll( async () => {

	tempDir   = await mkdtemp( join( tmpdir(), 'umac-image-test-' ) )
	imagePath = join( tempDir, 'image.png' )
	await writeFile( imagePath, 'fake-image-data' )

} )

afterAll( async () => {

	await rm( tempDir, {
		recursive : true,
		force     : true,
	} )

} )

beforeEach( () => {

	mocks.run.mockReset()
	mocks.existsFile.mockReset()
	mocks.ensureDir.mockReset()
	mocks.existsFile.mockResolvedValue( true )
	mocks.ensureDir.mockResolvedValue( undefined )

	mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

		if ( bin === 'sw_vers' ) return ok( '15.4\n' )

		if ( bin === 'osascript' ) {

			const script = args[3]

			if ( script === METADATA_SCRIPT ) return ok( JSON.stringify( metadataPayload ) )
			if ( script === OCR_LANGUAGES_SCRIPT ) return ok( JSON.stringify( [ 'en-US', 'es-ES' ] ) )
			if ( script === PALETTE_SCRIPT ) return ok( palettePixels( [
				[
					255,
					0,
					0,
				],
				[
					255,
					0,
					0,
				],
				[
					255,
					0,
					0,
				],
				[
					0,
					0,
					255,
				],
			] ) )
			if ( script === ANALYZE_SCRIPT ) return ok( JSON.stringify( {
				width  : 100,
				height : 50,
			} ) )
			if ( script === FEATURE_PRINT_SCRIPT ) return ok( JSON.stringify( [
				{
					elementType : 1,
					count       : 3,
					data        : vectorBase64( [
						1,
						0,
						0,
					] ),
				},
				{
					elementType : 1,
					count       : 3,
					data        : vectorBase64( [
						0,
						1,
						0,
					] ),
				},
			] ) )

		}

		return fail( `unexpected command: ${bin} ${args.join( ' ' )}` )

	} )

} )

const getCalls = () => mocks.run.mock.calls as unknown as [ string, string[] ][]

const analyzeCallOptions = () => {

	const call = getCalls().find( ( [ bin, args ] ) => bin === 'osascript' && args[3] === ANALYZE_SCRIPT )
	return call ? JSON.parse( call[1][6] ) : undefined

}

describe( 'info', () => {

	it( 'returns metadata only by default', async () => {

		const result = await new Image().info( imagePath )

		expect( result ).toMatchObject( {
			input          : imagePath,
			width          : 100,
			height         : 50,
			format         : 'png',
			typeIdentifier : 'public.png',
			colorModel     : 'RGB',
			depth          : 8,
			hasAlpha       : true,
			dpi            : {
				x : 72,
				y : 72,
			},
			profile : 'sRGB',
			exif    : { Make: 'TestMake' },
		} )
		expect( result.palette ).toBeUndefined()
		expect( result.labels ).toBeUndefined()
		expect( getCalls().some( ( [ bin ] ) => bin === 'sw_vers' ) ).toBe( false )

	} )

	it( 'includes the palette when requested', async () => {

		const result = await new Image().info( imagePath, { palette: { colors: 2 } } )

		expect( result.palette ).toHaveLength( 2 )
		expect( result.palette?.[0].hex ).toBe( '#ff0000' )
		expect( result.palette?.[1].hex ).toBe( '#0000ff' )
		expect( result.palette?.reduce( ( sum, color ) => sum + color.weight, 0 ) ).toBeCloseTo( 1 )

	} )

	it( 'includes labels and OCR sections', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			if ( bin === 'osascript' && args[3] === METADATA_SCRIPT ) return ok( JSON.stringify( metadataPayload ) )
			if ( bin === 'osascript' && args[3] === ANALYZE_SCRIPT ) return ok( JSON.stringify( {
				width  : 100,
				height : 50,
				labels : [
					{
						label      : 'cat',
						confidence : 0.91234,
					},
				],
				ocr : {
					text  : '',
					lines : [
						{
							text       : 'bottom',
							confidence : 0.7,
							box        : {
								x      : 0.1,
								y      : 0.6,
								width  : 0.2,
								height : 0.1,
							},
						},
						{
							text       : 'top',
							confidence : 0.9,
							box        : {
								x      : 0.1,
								y      : 0.1,
								width  : 0.4,
								height : 0.1,
							},
						},
					],
				},
			} ) )

			return fail( `unexpected command: ${bin}` )

		} )

		const result = await new Image().info( imagePath, {
			labels : { top: 3 },
			ocr    : { lang: [ 'en-US' ] },
		} )

		expect( result.labels ).toEqual( [
			{
				label      : 'cat',
				confidence : 0.9123,
			},
		] )
		expect( result.ocr?.text ).toBe( 'top\nbottom' )
		expect( result.ocr?.lines[0] ).toMatchObject( {
			text     : 'top',
			pixelBox : {
				x      : 10,
				y      : 5,
				width  : 40,
				height : 5,
			},
		} )
		expect( analyzeCallOptions() ).toMatchObject( {
			classify : {
				top           : 3,
				minConfidence : 0.01,
			},
			ocr : { lang: [ 'en-US' ] },
		} )

	} )

	it( 'builds a native description with --describe', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			if ( bin === 'osascript' && args[3] === METADATA_SCRIPT ) return ok( JSON.stringify( metadataPayload ) )
			if ( bin === 'osascript' && args[3] === PALETTE_SCRIPT ) return ok( palettePixels( [
				[
					255,
					255,
					255,
				],
			] ) )
			if ( bin === 'osascript' && args[3] === ANALYZE_SCRIPT ) return ok( JSON.stringify( {
				width  : 100,
				height : 50,
				labels : [
					{
						label      : 'people',
						confidence : 0.8,
					},
				],
				ocr : {
					text  : '',
					lines : [
						{
							text       : 'hello',
							confidence : 0.9,
							box        : {
								x      : 0.1,
								y      : 0.1,
								width  : 0.2,
								height : 0.1,
							},
						},
					],
				},
				faces : [
					{
						box : {
							x      : 0.2,
							y      : 0.2,
							width  : 0.3,
							height : 0.3,
						},
						confidence : 0.9,
						quality    : 0.5,
					},
				],
				humans  : [],
				animals : [
					{
						box : {
							x      : 0.1,
							y      : 0.1,
							width  : 0.5,
							height : 0.5,
						},
						confidence : 0.8,
						labels     : [
							{
								label      : 'cat',
								confidence : 0.9,
							},
						],
					},
				],
				barcodes : [
					{
						box : {
							x      : 0.1,
							y      : 0.1,
							width  : 0.2,
							height : 0.2,
						},
						confidence : 1,
						symbology  : 'VNBarcodeSymbologyQR',
						payload    : 'hi',
					},
				],
				saliency : [
					{
						box : {
							x      : 0.1,
							y      : 0.1,
							width  : 0.2,
							height : 0.2,
						},
						confidence : 0.5,
					},
				],
				aesthetics : {
					score     : 0.75,
					isUtility : false,
				},
			} ) )

			return fail( `unexpected command: ${bin}` )

		} )

		const result = await new Image().describe( imagePath, { colors: 1 } )

		expect( result.metadata.width ).toBe( 100 )
		expect( result.labels[0] ).toEqual( {
			label      : 'people',
			confidence : 0.8,
		} )
		expect( result.ocr.text ).toBe( 'hello' )
		expect( result.faces[0].quality ).toBe( 0.5 )
		expect( result.animals[0].labels[0].label ).toBe( 'cat' )
		expect( result.barcodes[0].payload ).toBe( 'hi' )
		expect( result.aesthetics ).toEqual( {
			score     : 0.75,
			isUtility : false,
		} )
		expect( result.summary ).toContain( 'people (80%)' )
		expect( result.summary ).toContain( '1 face' )
		expect( result.summary ).toContain( '1 animal' )
		expect( result.summary ).toContain( 'Dominant colors: #ffffff' )

	} )

	it( 'validates palette color count', async () => {

		await expect( new Image().info( imagePath, { palette: { colors: 0 } } ) )
			.rejects.toThrow( 'positive integer' )

	} )

} )

describe( 'ocr', () => {

	it( 'extracts, sorts and normalizes OCR lines', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			if ( bin === 'osascript' && args[3] === ANALYZE_SCRIPT ) return ok( JSON.stringify( {
				width  : 100,
				height : 50,
				ocr    : {
					text  : '',
					lines : [
						{
							text       : 'second',
							confidence : 0.8,
							box        : {
								x      : 0.1,
								y      : 0.5,
								width  : 0.3,
								height : 0.1,
							},
						},
						{
							text       : 'first',
							confidence : 0.9,
							box        : {
								x      : 0.1,
								y      : 0.1,
								width  : 0.4,
								height : 0.1,
							},
						},
					],
				},
			} ) )
			return fail( `unexpected command: ${bin}` )

		} )

		const result = await new Image().ocr( imagePath, {
			lang         : [ 'es-ES' ],
			fast         : true,
			correction   : false,
			customWords  : [ 'umac' ],
			minHeight    : 0.05,
			autoLanguage : true,
		} )

		expect( result.text ).toBe( 'first\nsecond' )
		expect( result.lines.map( line => line.text ) ).toEqual( [ 'first', 'second' ] )
		expect( result.lines[0].pixelBox ).toEqual( {
			x      : 10,
			y      : 5,
			width  : 40,
			height : 5,
		} )
		expect( analyzeCallOptions().ocr ).toMatchObject( {
			lang         : [ 'es-ES' ],
			fast         : true,
			correction   : false,
			customWords  : [ 'umac' ],
			minHeight    : 0.05,
			autoLanguage : true,
		} )

	} )

	it( 'requires macOS 13 for automatic language detection', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'sw_vers' ) return ok( '12.6\n' )
			return fail( 'unexpected' )

		} )

		await expect( new Image().ocr( imagePath, { autoLanguage: true } ) )
			.rejects.toThrow( 'Automatic language detection requires macOS 13' )

	} )

	it( 'validates minimum text height', async () => {

		await expect( new Image().ocr( imagePath, { minHeight: 2 } ) )
			.rejects.toThrow( 'between 0 and 1' )

	} )

	it( 'lists OCR languages', async () => {

		const languages = await new Image().listOcrLanguages()

		expect( languages ).toEqual( [ 'en-US', 'es-ES' ] )

	} )

} )

describe( 'detect', () => {

	it( 'normalizes detections and filters empty documents', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			if ( bin === 'osascript' && args[3] === ANALYZE_SCRIPT ) return ok( JSON.stringify( {
				width  : 100,
				height : 50,
				faces  : [
					{
						box : {
							x      : 0.2,
							y      : 0.2,
							width  : 0.4,
							height : 0.4,
						},
						confidence : 0.9,
						quality    : 0.6,
						landmarks  : {
							confidence : 0.8,
							regions    : { leftEye: 6 },
						},
					},
				],
				barcodes : [
					{
						box : {
							x      : 0.1,
							y      : 0.1,
							width  : 0.2,
							height : 0.2,
						},
						confidence : 1,
						symbology  : 'VNBarcodeSymbologyQR',
						payload    : 'test',
					},
				],
				saliency  : [],
				documents : [
					{
						box : {
							x      : 0,
							y      : 0,
							width  : 1,
							height : 1,
						},
						confidence : 0,
						corners    : {
							topLeft : {
								x : 0,
								y : 0,
							},
							topRight : {
								x : 1,
								y : 0,
							},
							bottomRight : {
								x : 1,
								y : 1,
							},
							bottomLeft : {
								x : 0,
								y : 1,
							},
						},
					},
					{
						box : {
							x      : 0.1,
							y      : 0.1,
							width  : 0.8,
							height : 0.8,
						},
						confidence : 0.9,
						corners    : {
							topLeft : {
								x : 0.1,
								y : 0.1,
							},
							topRight : {
								x : 0.9,
								y : 0.1,
							},
							bottomRight : {
								x : 0.9,
								y : 0.9,
							},
							bottomLeft : {
								x : 0.1,
								y : 0.9,
							},
						},
					},
				],
				poses : {
					body  : [],
					hands : [],
				},
			} ) )
			return fail( `unexpected command: ${bin}` )

		} )

		const result = await new Image().detect( imagePath, [
			'faces',
			'barcodes',
			'saliency',
			'document',
			'pose',
		], {
			landmarks : true,
			quality   : true,
		} )

		expect( result.faces?.[0] ).toMatchObject( {
			confidence : 0.9,
			quality    : 0.6,
			landmarks  : {
				confidence : 0.8,
				regions    : { leftEye: 6 },
			},
			pixelBox : {
				x      : 20,
				y      : 10,
				width  : 40,
				height : 20,
			},
		} )
		expect( result.barcodes?.[0].payload ).toBe( 'test' )
		expect( result.saliency ).toEqual( [] )
		expect( result.documents ).toHaveLength( 1 )
		expect( result.documents?.[0].corners.topLeft ).toEqual( {
			x : 0.1,
			y : 0.1,
		} )
		expect( result.poses ).toEqual( {
			body  : [],
			hands : [],
		} )
		expect( analyzeCallOptions().faces ).toEqual( {
			landmarks : true,
			quality   : true,
		} )

	} )

	it( 'rejects unknown detection types', async () => {

		await expect( new Image().detect( imagePath, 'nope' as never ) )
			.rejects.toThrow( 'Unknown detection type: nope' )

	} )

	it( 'supports the all alias', async () => {

		const result = await new Image().detect( imagePath, 'all' )

		expect( result.faces ).toEqual( [] )
		expect( result.humans ).toEqual( [] )
		expect( result.animals ).toEqual( [] )
		expect( result.barcodes ).toEqual( [] )
		expect( result.saliency ).toEqual( [] )
		expect( result.documents ).toEqual( [] )
		expect( result.poses ).toEqual( {
			body  : [],
			hands : [],
		} )

	} )

} )

describe( 'compare', () => {

	it( 'computes pairwise distances and similarity', async () => {

		const result = await new Image().compare( [ imagePath, imagePath ] )

		expect( result.images ).toEqual( [ imagePath, imagePath ] )
		expect( result.comparisons ).toHaveLength( 1 )
		expect( result.comparisons[0].distance ).toBeCloseTo( Math.SQRT2, 4 )
		expect( result.comparisons[0].similarity ).toBeCloseTo( 1 / ( 1 + Math.SQRT2 ), 4 )

	} )

	it( 'requires at least two images', async () => {

		await expect( new Image().compare( [ imagePath ] ) )
			.rejects.toThrow( 'at least two input images' )

	} )

} )

describe( 'buildDescriptionSummary', () => {

	it( 'builds a readable summary', () => {

		const summary = buildDescriptionSummary( {
			input    : imagePath,
			metadata : {
				input          : imagePath,
				fileSize       : 100,
				width          : 100,
				height         : 50,
				format         : 'png',
				typeIdentifier : 'public.png',
				colorModel     : 'RGB',
				depth          : 8,
				hasAlpha       : false,
				dpi            : null,
				orientation    : null,
				profile        : null,
				exif           : {},
				gps            : {},
				tiff           : {},
			},
			labels : [
				{
					label      : 'document',
					confidence : 0.5,
				},
			],
			palette : [],
			ocr     : {
				text  : '',
				lines : [],
			},
			faces    : [],
			humans   : [],
			animals  : [],
			barcodes : [],
			saliency : [],
			summary  : '',
		} )

		expect( summary ).toBe( '100x50 PNG image classified as document (50%).' )

	} )

} )
