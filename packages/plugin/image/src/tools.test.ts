import {
	readFile,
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
	BLUR_FACES_SCRIPT,
	CROP_SCRIPT,
	QR_SCRIPT,
	STRIP_METADATA_SCRIPT,
} = await import( './scripts' )

const { Image } = await import( './core' )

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

let tempDir : string,
	imagePath : string

beforeAll( async () => {

	tempDir   = await mkdtemp( join( tmpdir(), 'umac-image-tools-test-' ) )
	imagePath = join( tempDir, 'image.png' )
	await writeFile( imagePath, 'fake-image-content' )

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
		if ( bin === 'sips' ) {

			if ( args.includes( '-g' ) ) return ok( 'pixelWidth: 100\npixelHeight: 50\n' )
			return ok()

		}
		if ( bin === 'iconutil' ) return ok()
		if ( bin === 'osascript' ) {

			const script = args[3]

			if ( script === CROP_SCRIPT ) return ok( JSON.stringify( {
				width  : 20,
				height : 20,
			} ) )
			if ( script === STRIP_METADATA_SCRIPT ) return ok( JSON.stringify( {
				width  : 100,
				height : 50,
			} ) )
			if ( script === BLUR_FACES_SCRIPT ) return ok( JSON.stringify( {
				faces    : 0,
				rendered : false,
			} ) )
			if ( script === QR_SCRIPT ) return ok( JSON.stringify( {
				width   : 512,
				height  : 512,
				rawSize : 29,
			} ) )

		}
		return fail( `unexpected command: ${bin} ${args.join( ' ' )}` )

	} )

} )

describe( 'convert', () => {

	it( 'validates options before touching files', async () => {

		await expect( new Image().convert( imagePath, undefined, { format: 'webp' } ) )
			.rejects.toThrow( 'Unsupported output format: webp' )

		await expect( new Image().convert( imagePath, join( tempDir, 'out.png' ), { format: 'jpeg' } ) )
			.rejects.toThrow( 'does not match format "jpeg"' )

		await expect( new Image().convert( imagePath, undefined, {
			max   : 100,
			width : 50,
		} ) ).rejects.toThrow( 'Max size cannot be combined' )

		await expect( new Image().convert( imagePath, undefined, { fit: 'cover' } ) )
			.rejects.toThrow( 'requires both width and height' )

		await expect( new Image().convert( imagePath, undefined, { quality: 150 } ) )
			.rejects.toThrow( 'between 1 and 100' )

		await expect( new Image().convert( imagePath, undefined, { flip: 'diagonal' as never } ) )
			.rejects.toThrow( 'Invalid flip direction' )

		await expect( new Image().convert( imagePath, undefined, { background: 'red' } ) )
			.rejects.toThrow( 'Invalid background color' )

		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'runs the transformation pipeline in order and encodes the output', async () => {

		const output = join( tempDir, 'result.jpg' )
		const result = await new Image().convert( imagePath, output, {
			format  : 'jpeg',
			quality : 85,
			rotate  : 90,
			flip    : 'horizontal',
			crop    : {
				width  : 20,
				height : 20,
				x      : 5,
				y      : 10,
			},
			pad : {
				width  : 120,
				height : 120,
			},
			background    : '#ff0000',
			stripMetadata : true,
		} )

		expect( result ).toMatchObject( {
			input  : imagePath,
			output,
			format : 'jpeg',
		} )

		const calls     = mocks.run.mock.calls as unknown as [ string, string[] ][]
		const sipsCalls = calls
			.filter( ( [ bin ] ) => bin === 'sips' )
			.map( ( [ , args ] ) => args )

		expect( sipsCalls ).toContainEqual( [
			'-r',
			'90',
			expect.stringContaining( 'umac-image-' ),
		] )
		expect( sipsCalls ).toContainEqual( [
			'-f',
			'horizontal',
			expect.stringContaining( 'umac-image-' ),
		] )
		expect( sipsCalls ).toContainEqual( [
			'-p',
			'120',
			'120',
			'--padColor',
			'FF0000',
			expect.stringContaining( 'umac-image-' ),
		] )
		expect( sipsCalls ).toContainEqual( [
			'-s',
			'format',
			'jpeg',
			'-s',
			'formatOptions',
			'85',
			expect.stringContaining( 'stripped.png' ),
			'--out',
			output,
		] )

		const osascriptCalls = calls
			.filter( ( [ bin ] ) => bin === 'osascript' )
			.map( ( [ , args ] ) => args )
		expect( osascriptCalls[0]?.[3] ).toBe( CROP_SCRIPT )
		expect( osascriptCalls[0]?.slice( 5 ) ).toEqual( [
			expect.stringContaining( 'work.png' ),
			expect.stringContaining( 'crop.png' ),
			'5',
			'10',
			'20',
			'20',
		] )
		expect( osascriptCalls[1]?.[3] ).toBe( STRIP_METADATA_SCRIPT )

	} )

	it( 'uses a default output path with the converted suffix', async () => {

		const result = await new Image().convert( imagePath )

		expect( result.output ).toBe( join( tempDir, 'image-converted.png' ) )

	} )

} )

describe( 'qr', () => {

	it( 'validates options', async () => {

		await expect( new Image().qr( '' ) ).rejects.toThrow( 'cannot be empty' )
		await expect( new Image().qr( 'hello', undefined, { size: 10 } ) ).rejects.toThrow( 'between 32 and 4096' )
		await expect( new Image().qr( 'hello', undefined, { margin: 100 } ) ).rejects.toThrow( 'between 0 and 32' )
		await expect( new Image().qr( 'hello', undefined, { errorCorrection: 'X' as never } ) ).rejects.toThrow( 'Invalid QR error correction' )

	} )

	it( 'generates a QR png', async () => {

		const output = join( tempDir, 'code.png' )
		const result = await new Image().qr( 'https://example.com', output, {
			size   : 512,
			margin : 4,
		} )

		expect( result ).toEqual( {
			text            : 'https://example.com',
			output,
			size            : 512,
			errorCorrection : 'M',
		} )

		const calls   = mocks.run.mock.calls as unknown as [ string, string[] ][]
		const call    = calls.find( ( [ bin ] ) => bin === 'osascript' )
		const payload = call?.[1][7]
		expect( call?.[1][3] ).toBe( QR_SCRIPT )
		expect( call?.[1][5] ).toBe( 'https://example.com' )
		expect( call?.[1][6] ).toBe( output )
		expect( JSON.parse( payload ?? '{}' ) ).toEqual( {
			size            : 512,
			margin          : 4,
			errorCorrection : 'M',
		} )

	} )

} )

describe( 'blurFaces', () => {

	it( 'validates options', async () => {

		await expect( new Image().blurFaces( imagePath, undefined, { style: 'mosaic' as never } ) )
			.rejects.toThrow( 'Invalid blur style' )
		await expect( new Image().blurFaces( imagePath, undefined, { strength: 0 } ) )
			.rejects.toThrow( 'positive number' )
		await expect( new Image().blurFaces( imagePath, undefined, { margin: 2 } ) )
			.rejects.toThrow( 'between 0 and 1' )

	} )

	it( 'copies the image unchanged when no faces are detected', async () => {

		const result = await new Image().blurFaces( imagePath )
		const output = join( tempDir, 'image-blurred.png' )

		expect( result ).toEqual( {
			input : imagePath,
			output,
			faces : 0,
		} )
		expect( await readFile( output, 'utf-8' ) ).toBe( await readFile( imagePath, 'utf-8' ) )

	} )

	it( 'converts to the requested format when faces are blurred', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

			if ( bin === 'sw_vers' ) return ok( '15.4\n' )
			if ( bin === 'sips' ) return ok()
			if ( bin === 'osascript' && args[3] === BLUR_FACES_SCRIPT ) return ok( JSON.stringify( {
				faces    : 2,
				rendered : true,
			} ) )
			return fail( `unexpected command: ${bin}` )

		} )

		const output = join( tempDir, 'blurred.jpg' )
		const result = await new Image().blurFaces( imagePath, output, { style: 'blur' } )

		expect( result ).toEqual( {
			input : imagePath,
			output,
			faces : 2,
		} )

		const calls    = mocks.run.mock.calls as unknown as [ string, string[] ][]
		const sipsCall = calls.find( ( [ bin ] ) => bin === 'sips' )
		expect( sipsCall?.[1] ).toEqual( [
			'-s',
			'format',
			'jpeg',
			'-s',
			'formatOptions',
			'90',
			expect.stringContaining( 'blurred.png' ),
			'--out',
			output,
		] )

	} )

} )

describe( 'icon', () => {

	it( 'rejects non-icns output paths', async () => {

		await expect( new Image().icon( imagePath, join( tempDir, 'icon.png' ) ) )
			.rejects.toThrow( 'Output file must have a .icns extension' )

	} )

	it( 'generates an icns file with iconutil', async () => {

		const output = join( tempDir, 'AppIcon.icns' )
		const result = await new Image().icon( imagePath, output )

		expect( result.output ).toBe( output )
		expect( result.sizes ).toEqual( [
			16,
			32,
			64,
			128,
			256,
			512,
			1024,
		] )

		const calls        = mocks.run.mock.calls as unknown as [ string, string[] ][]
		const iconutilCall = calls.find( ( [ bin ] ) => bin === 'iconutil' )
		expect( iconutilCall?.[1] ).toEqual( [
			'-c',
			'icns',
			expect.stringContaining( 'AppIcon.iconset' ),
			'-o',
			output,
		] )

		const sipsCalls = calls.filter( ( [ bin ] ) => bin === 'sips' )
		expect( sipsCalls.some( ( [ , args ] ) => args.some( arg => arg.endsWith( 'icon_512x512@2x.png' ) ) ) ).toBe( true )

	} )

} )
