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
	Pdf,
	parseJxaError,
} = await import( './core' )
const { PDF_SCRIPT } = await import( './scripts' )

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
	inputPath : string

beforeAll( async () => {

	tempDir   = await mkdtemp( join( tmpdir(), 'umac-pdf-test-' ) )
	inputPath = join( tempDir, 'document.pdf' )
	await writeFile( inputPath, 'fake-pdf-content' )

} )

afterAll( async () => {

	await rm( tempDir, {
		recursive : true,
		force     : true,
	} )

} )

const getOsascriptCalls = () =>
	mocks.run.mock.calls.filter( ( [ bin ]: [ string ] ) => bin === 'osascript' )

const lastCall = () => {

	const calls = getOsascriptCalls()
	const call  = calls[calls.length - 1] as unknown as [ string, string[] ] | undefined

	return {
		bin     : call?.[0],
		args    : call?.[1],
		action  : call?.[1]?.[5],
		input   : call?.[1]?.[6],
		options : JSON.parse( call?.[1]?.[7] ?? '{}' ),
	}

}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.existsFile.mockReset()
	mocks.ensureDir.mockReset()

	mocks.existsFile.mockResolvedValue( true )
	mocks.ensureDir.mockResolvedValue( undefined )
	mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

		if ( bin === 'sw_vers' ) return ok( '15.4\n' )
		if ( bin !== 'osascript' || args[3] !== PDF_SCRIPT ) return fail( `unexpected command: ${bin} ${args.join( ' ' )}` )

		const action  = args[5]
		const options = JSON.parse( args[7] ?? '{}' )

		if ( action === 'info' ) return ok( JSON.stringify( {
			pageCount    : 2,
			encrypted    : false,
			locked       : false,
			majorVersion : 1,
			minorVersion : 4,
			permissions  : null,
			metadata     : {
				title            : 'Doc',
				author           : null,
				subject          : null,
				keywords         : [],
				creator          : null,
				producer         : null,
				creationDate     : null,
				modificationDate : null,
			},
			pages : [
				{
					index    : 0,
					width    : 612,
					height   : 792,
					rotation : 0,
					label    : '1',
				},
				{
					index    : 1,
					width    : 612,
					height   : 792,
					rotation : 90,
					label    : '2',
				},
			],
		} ) )
		if ( action === 'text' ) return ok( JSON.stringify( {
			pageCount : 2,
			pages     : [
				{
					page : 1,
					text : 'Hello',
					ocr  : false,
				},
			],
			text : 'Hello',
		} ) )
		if ( action === 'search' ) return ok( JSON.stringify( {
			count   : 1,
			matches : [
				{
					page   : 1,
					text   : 'Hello',
					bounds : {
						x      : 10,
						y      : 20,
						width  : 30,
						height : 40,
					},
				},
			],
		} ) )
		if ( action === 'outline' ) return ok( JSON.stringify( { items: [] } ) )
		if ( action === 'metadata' ) {

			if ( options.output ) return ok( JSON.stringify( {
				output   : options.output,
				metadata : {
					title            : options.title ?? null,
					author           : null,
					subject          : null,
					keywords         : options.keywords ?? [],
					creator          : null,
					producer         : null,
					creationDate     : null,
					modificationDate : null,
				},
			} ) )
			return ok( JSON.stringify( {
				metadata : {
					title            : 'Doc',
					author           : null,
					subject          : null,
					keywords         : [],
					creator          : null,
					producer         : null,
					creationDate     : null,
					modificationDate : null,
				},
			} ) )

		}
		if ( action === 'merge' ) return ok( JSON.stringify( {
			output : options.output,
			pages  : 3,
		} ) )
		if ( action === 'split' ) {

			if ( options.output.endsWith( '.pdf' ) ) return ok( JSON.stringify( {
				pageCount : 3,
				files     : [
					{
						output : options.output,
						pages  : [ 1, 2 ],
					},
				],
			} ) )
			return ok( JSON.stringify( {
				pageCount : 3,
				files     : [
					{
						output : `${options.output}/document-page-1.pdf`,
						pages  : [ 1 ],
					},
				],
			} ) )

		}
		if ( action === 'rotate' ) return ok( JSON.stringify( {
			output  : options.output,
			pages   : [ 1 ],
			degrees : options.degrees,
		} ) )
		if ( action === 'extract' ) return ok( JSON.stringify( {
			files : [
				{
					page   : 1,
					output : '/tmp/out.png',
					width  : 850,
					height : 1100,
				},
			],
		} ) )
		if ( action === 'from-images' ) return ok( JSON.stringify( {
			output    : options.output,
			pageCount : 1,
		} ) )
		if ( action === 'optimize' ) {

			await writeFile( options.output, 'smaller' )
			return ok( JSON.stringify( {
				output  : options.output,
				options : {
					screen          : options.screen,
					jpeg            : options.jpeg,
					burnAnnotations : options.burnAnnotations,
				},
			} ) )

		}
		if ( action === 'encrypt' ) return ok( JSON.stringify( { output: options.output } ) )
		if ( action === 'decrypt' ) return ok( JSON.stringify( { output: options.output } ) )
		if ( action === 'watermark' ) return ok( JSON.stringify( {
			output : options.output,
			pages  : [ 1 ],
			type   : options.image ? 'image' : 'text',
		} ) )

		return fail( `unknown action: ${action}` )

	} )

} )

describe( 'parseJxaError', () => {

	it( 'extracts the message from an osascript error', () => {

		expect( parseJxaError( '/tmp/script.js: execution error: Error: Error: PDF is password protected. Use --password to unlock it. (-2700)\n' ) )
			.toBe( 'PDF is password protected. Use --password to unlock it.' )

	} )

	it( 'returns plain stderr unchanged', () => {

		expect( parseJxaError( '  something failed  ' ) ).toBe( 'something failed' )

	} )

} )

describe( 'Pdf', () => {

	it( 'returns info including file size', async () => {

		const result = await new Pdf().info( inputPath )

		expect( result.input ).toBe( inputPath )
		expect( result.fileSize ).toBe( Buffer.byteLength( 'fake-pdf-content' ) )
		expect( result.pageCount ).toBe( 2 )
		expect( lastCall().action ).toBe( 'info' )

	} )

	it( 'validates input existence', async () => {

		mocks.existsFile.mockResolvedValue( false )

		await expect( new Pdf().info( '/tmp/missing.pdf' ) )
			.rejects.toThrow( 'Input file does not exist or is not a file' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'passes text options including OCR and normalized page arrays', async () => {

		const result = await new Pdf().text( inputPath, {
			pages  : [ 1, 3 ],
			ocr    : true,
			ocrAll : true,
			lang   : [ 'en-US' ],
		} )

		expect( result.text ).toBe( 'Hello' )
		expect( lastCall().action ).toBe( 'text' )
		expect( lastCall().options ).toEqual( {
			pages    : '1,3',
			ocr      : true,
			ocrAll   : true,
			lang     : [ 'en-US' ],
			password : undefined,
		} )

	} )

	it( 'searches with options and rejects empty queries', async () => {

		const pdf    = new Pdf()
		const result = await pdf.search( inputPath, 'Hello', {
			pages         : '1-2',
			caseSensitive : true,
		} )

		expect( result.count ).toBe( 1 )
		expect( lastCall().action ).toBe( 'search' )
		expect( lastCall().options ).toMatchObject( {
			query         : 'Hello',
			pages         : '1-2',
			caseSensitive : true,
		} )

		await expect( pdf.search( inputPath, '   ' ) ).rejects.toThrow( 'Search query cannot be empty' )

	} )

	it( 'reads outline', async () => {

		const result = await new Pdf().outline( inputPath )

		expect( result.items ).toEqual( [] )
		expect( lastCall().action ).toBe( 'outline' )

	} )

	it( 'reads and writes metadata with default output', async () => {

		const pdf = new Pdf()

		const read = await pdf.metadata( inputPath )
		expect( read.title ).toBe( 'Doc' )
		expect( lastCall().options ).toEqual( { password: undefined } )

		const written = await pdf.metadata( inputPath, undefined, {
			title    : 'New',
			keywords : [ 'a', 'b' ],
		}, { password: 'secret' } )

		expect( written.output ).toBe( join( tempDir, 'document-metadata.pdf' ) )
		expect( written.metadata.title ).toBe( 'New' )
		expect( lastCall().action ).toBe( 'metadata' )
		expect( lastCall().options ).toMatchObject( {
			title    : 'New',
			keywords : [ 'a', 'b' ],
			output   : join( tempDir, 'document-metadata.pdf' ),
			password : 'secret',
		} )

		await expect( pdf.metadata( inputPath, undefined, {} ) ).rejects.toThrow( 'Specify at least one metadata field' )

	} )

	it( 'merges PDFs with default output based on the first input', async () => {

		const result = await new Pdf().merge( [ inputPath, inputPath ] )

		expect( result.output ).toBe( join( tempDir, 'document-merged.pdf' ) )
		expect( result.inputs ).toHaveLength( 2 )
		expect( lastCall().action ).toBe( 'merge' )
		expect( lastCall().options.inputs ).toHaveLength( 2 )

		await expect( new Pdf().merge( [] ) ).rejects.toThrow( 'Specify at least one PDF' )

	} )

	it( 'splits selected pages into one file or multiple files', async () => {

		const pdf = new Pdf()

		const single = await pdf.split( inputPath, undefined, { pages: '1-2' } )
		expect( single.files[0]?.output ).toBe( join( tempDir, 'document-pages.pdf' ) )
		expect( lastCall().options.output ).toBe( join( tempDir, 'document-pages.pdf' ) )

		const multi = await pdf.split( inputPath, undefined, { each: true } )
		expect( multi.files[0]?.output ).toBe( join( tempDir, 'document-split/document-page-1.pdf' ) )
		expect( lastCall().options.output ).toBe( join( tempDir, 'document-split' ) )
		expect( lastCall().options.each ).toBe( true )

		await expect( pdf.split( inputPath, undefined, {
			each  : true,
			chunk : 2,
		} ) ).rejects.toThrow( 'Use either --each or --chunk' )
		await expect( pdf.split( inputPath, undefined, { chunk: 0 } ) )
			.rejects.toThrow( 'Chunk size must be a positive integer' )

	} )

	it( 'extracts pages through split', async () => {

		const result = await new Pdf().extractPages( inputPath, '1-2', join( tempDir, 'excerpt.pdf' ) )

		expect( result.files[0]?.pages ).toEqual( [ 1, 2 ] )
		expect( lastCall().options.pages ).toBe( '1-2' )

	} )

	it( 'rotates pages and validates degrees', async () => {

		const pdf    = new Pdf()
		const result = await pdf.rotate( inputPath, 90, undefined, { pages: [ 1 ] } )

		expect( result.output ).toBe( join( tempDir, 'document-rotated.pdf' ) )
		expect( lastCall().options.degrees ).toBe( 90 )
		expect( lastCall().options.pages ).toBe( '1' )

		await expect( pdf.rotate( inputPath, 45 ) ).rejects.toThrow( 'multiple of 90' )

	} )

	it( 'renders pages to images with format inference and validation', async () => {

		const pdf = new Pdf()

		const result = await pdf.toImages( inputPath, join( tempDir, 'page.jpg' ) )
		expect( result.format ).toBe( 'jpeg' )
		expect( lastCall().options.format ).toBe( 'jpeg' )
		expect( lastCall().options.dpi ).toBe( 150 )
		expect( lastCall().options.quality ).toBe( 90 )

		await expect( pdf.toImages( inputPath, join( tempDir, 'page.jpg' ), { format: 'png' } ) )
			.rejects.toThrow( 'does not match format' )
		await expect( pdf.toImages( inputPath, undefined, { format: 'webp' as never } ) )
			.rejects.toThrow( 'Invalid image format' )
		await expect( pdf.toImages( inputPath, undefined, { dpi: 0 } ) )
			.rejects.toThrow( 'DPI must be a positive number' )
		await expect( pdf.toImages( inputPath, undefined, { quality: 101 } ) )
			.rejects.toThrow( 'between 1 and 100' )
		await expect( pdf.toImages( inputPath, undefined, { background: 'red' } ) )
			.rejects.toThrow( 'Invalid background color' )

	} )

	it( 'creates PDFs from images and validates options', async () => {

		const pdf    = new Pdf()
		const result = await pdf.fromImages( [ inputPath ], undefined, {
			pageSize   : 'a4',
			margin     : 36,
			background : '#ffffff',
		} )

		expect( result.output ).toBe( join( tempDir, 'document-images.pdf' ) )
		expect( lastCall().options.pageSize ).toBe( 'a4' )
		expect( lastCall().options.margin ).toBe( 36 )

		await expect( pdf.fromImages( [] ) ).rejects.toThrow( 'Specify at least one image' )
		await expect( pdf.fromImages( [ inputPath ], undefined, { pageSize: 'tabloid' as never } ) )
			.rejects.toThrow( 'Invalid page size' )
		await expect( pdf.fromImages( [ inputPath ], undefined, { margin: -1 } ) )
			.rejects.toThrow( 'Margin must be a non-negative number' )

	} )

	it( 'optimizes PDFs with defaults and macOS version checks', async () => {

		const pdf    = new Pdf()
		const output = join( tempDir, 'small.pdf' )
		const result = await pdf.optimize( inputPath, output )

		expect( result.sizeBefore ).toBeGreaterThan( result.sizeAfter )
		expect( result.options ).toEqual( {
			screen          : true,
			jpeg            : true,
			burnAnnotations : false,
		} )
		expect( lastCall().options.screen ).toBe( true )
		expect( lastCall().options.jpeg ).toBe( true )

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'sw_vers' ) return ok( '13.3\n' )
			return ok()

		} )

		await expect( pdf.optimize( inputPath, output ) ).rejects.toThrow( 'requires macOS 13.4' )

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'sw_vers' ) return ok( '12.7\n' )
			return ok()

		} )

		await expect( pdf.optimize( inputPath, output, {
			screen          : false,
			jpeg            : false,
			burnAnnotations : true,
		} ) ).rejects.toThrow( 'requires macOS 13' )

	} )

	it( 'encrypts and decrypts with validation', async () => {

		const pdf = new Pdf()

		const encrypted = await pdf.encrypt( inputPath, undefined, {
			userPassword  : 'user',
			ownerPassword : 'owner',
			permissions   : 16,
		} )

		expect( encrypted.output ).toBe( join( tempDir, 'document-encrypted.pdf' ) )
		expect( lastCall().options ).toMatchObject( {
			userPassword  : 'user',
			ownerPassword : 'owner',
			permissions   : 16,
		} )

		await expect( pdf.encrypt( inputPath ) ).rejects.toThrow( 'Specify --user-password' )
		await expect( pdf.encrypt( inputPath, undefined, {
			ownerPassword : 'owner',
			permissions   : 300,
		} ) )
			.rejects.toThrow( 'Permissions must be an integer between 0 and 255' )

		const decrypted = await pdf.decrypt( inputPath, undefined, { password: 'secret' } )
		expect( decrypted.output ).toBe( join( tempDir, 'document-decrypted.pdf' ) )
		expect( lastCall().options.password ).toBe( 'secret' )

	} )

	it( 'adds text or image watermarks with validation', async () => {

		const pdf = new Pdf()

		const text = await pdf.watermark( inputPath, undefined, {
			text     : 'DRAFT',
			opacity  : 0.3,
			position : 'tile',
			rotation : 45,
			pages    : '1-2',
		} )

		expect( text.output ).toBe( join( tempDir, 'document-watermarked.pdf' ) )
		expect( text.type ).toBe( 'text' )
		expect( lastCall().options ).toMatchObject( {
			text     : 'DRAFT',
			opacity  : 0.3,
			position : 'tile',
			rotation : 45,
			pages    : '1-2',
			output   : join( tempDir, 'document-watermarked.pdf' ),
		} )

		const image = await pdf.watermark( inputPath, join( tempDir, 'marked.pdf' ), {
			image   : inputPath,
			opacity : 0.5,
		} )
		expect( image.type ).toBe( 'image' )
		expect( lastCall().options.image ).toBe( inputPath )

		await expect( pdf.watermark( inputPath ) ).rejects.toThrow( 'Specify a watermark text or --image' )
		await expect( pdf.watermark( inputPath, undefined, {
			text  : 'x',
			image : inputPath,
		} ) ).rejects.toThrow( 'Specify either text or image' )
		await expect( pdf.watermark( inputPath, undefined, {
			text    : 'x',
			opacity : 2,
		} ) ).rejects.toThrow( 'Opacity must be a number between 0 and 1' )
		await expect( pdf.watermark( inputPath, undefined, {
			text     : 'x',
			position : 'middle' as never,
		} ) ).rejects.toThrow( 'Invalid position' )
		await expect( pdf.watermark( inputPath, undefined, {
			text  : 'x',
			color : 'red',
		} ) ).rejects.toThrow( 'Invalid color' )

	} )

} )
