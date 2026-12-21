import {
	mkdir,
	mkdtemp,
	readFile,
	rm,
	stat,
	writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join }   from 'node:path'
import {
	afterEach,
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
	FONT_EXTENSIONS,
	Fonts,
	getDefaultFontDirectories,
	isFontFile,
	parseMdlFonts,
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

const temps: string[] = []

const makeTemp = async (): Promise<string> => {

	const dir = await mkdtemp( join( tmpdir(), 'umac-fonts-' ) )
	temps.push( dir )
	return dir

}

const createFixture = async () => {

	const root    = await makeTemp()
	const userDir = join( root, 'user' )
	const sysDir  = join( root, 'system' )

	await mkdir( join( userDir, 'nested' ), { recursive: true } )
	await mkdir( sysDir, { recursive: true } )
	await writeFile( join( userDir, 'UserFont.ttf' ), 'user' )
	await writeFile( join( userDir, 'nested', 'Another.otf' ), 'another' )
	await writeFile( join( userDir, 'notes.txt' ), 'ignore' )
	await writeFile( join( sysDir, 'SysFont.TTC' ), 'system' )

	const fonts = new Fonts( {
		directories : [
			{
				path   : userDir,
				origin : 'user',
			},
			{
				path   : sysDir,
				origin : 'system',
			},
		],
	} )

	return {
		root,
		userDir,
		sysDir,
		fonts,
	}

}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.run.mockImplementation( async ( bin: string ) => {

		if ( bin === 'mdls' ) return ok( '(\n    "TestFamily",\n    "TestFamily-Bold"\n)' )
		return fail( `unexpected command: ${bin}` )

	} )

} )

afterEach( async () => {

	for ( const dir of temps.splice( 0 ) ) await rm( dir, {
		recursive : true,
		force     : true,
	} )

} )

describe( 'helpers', () => {

	it( 'parses mdls font names', () => {

		expect( parseMdlFonts( '(\n    "Helvetica",\n    "Helvetica-Bold"\n)' ) ).toEqual( [ 'Helvetica', 'Helvetica-Bold' ] )
		expect( parseMdlFonts( '(null)' ) ).toEqual( [] )
		expect( parseMdlFonts( '' ) ).toEqual( [] )

	} )

	it( 'detects font extensions and default directories', () => {

		expect( FONT_EXTENSIONS ).toContain( '.ttf' )
		expect( isFontFile( 'Font.ttf' ) ).toBe( true )
		expect( isFontFile( 'Font.OTF' ) ).toBe( true )
		expect( isFontFile( 'Font.dfont' ) ).toBe( true )
		expect( isFontFile( 'notes.txt' ) ).toBe( false )

		const dirs = getDefaultFontDirectories()
		expect( dirs ).toHaveLength( 4 )
		expect( dirs.filter( dir => dir.origin === 'user' ) ).toHaveLength( 1 )
		expect( dirs.some( dir => dir.path === '/System/Library/Fonts' ) ).toBe( true )

	} )

} )

describe( 'Fonts', () => {

	it( 'lists fonts recursively from configured directories', async () => {

		const {
			root, userDir, sysDir, fonts,
		} = await createFixture()

		const list = await fonts.list()

		expect( list.map( font => font.name ) ).toEqual( [
			'Another',
			'SysFont',
			'UserFont',
		] )
		expect( list.some( font => font.name === 'notes' ) ).toBe( false )

		const another = list.find( font => font.name === 'Another' )
		expect( another ).toEqual( {
			name       : 'Another',
			fileName   : 'Another.otf',
			path       : join( userDir, 'nested', 'Another.otf' ),
			directory  : userDir,
			origin     : 'user',
			extension  : '.otf',
			size       : 7,
			modifiedAt : expect.any( String ),
		} )

		const sysFont = list.find( font => font.name === 'SysFont' )
		expect( sysFont?.origin ).toBe( 'system' )
		expect( sysFont?.directory ).toBe( sysDir )
		expect( sysFont?.extension ).toBe( '.ttc' )
		expect( fonts.userDirectory ).toBe( userDir )
		expect( fonts.directories ).toHaveLength( 2 )
		expect( root ).toBeTruthy()

	} )

	it( 'searches fonts by name and path tokens', async () => {

		const { fonts } = await createFixture()

		const another = await fonts.search( 'another' )
		expect( another.map( font => font.name ) ).toEqual( [ 'Another' ] )

		const nested = await fonts.search( 'nested' )
		expect( nested.map( font => font.name ) ).toEqual( [ 'Another' ] )

		const sys = await fonts.search( 'sysfont' )
		expect( sys.map( font => font.name ) ).toEqual( [ 'SysFont' ] )

		const all = await fonts.search( '   ' )
		expect( all ).toHaveLength( 3 )

	} )

	it( 'reads font metadata and Spotlight names', async () => {

		const {
			userDir, fonts,
		} = await createFixture()
		const file = join( userDir, 'UserFont.ttf' )

		const result = await fonts.info( file )

		expect( result.path ).toBe( file )
		expect( result.name ).toBe( 'UserFont' )
		expect( result.fileName ).toBe( 'UserFont.ttf' )
		expect( result.origin ).toBe( 'user' )
		expect( result.directory ).toBe( userDir )
		expect( result.extension ).toBe( '.ttf' )
		expect( result.isFont ).toBe( true )
		expect( result.fonts ).toEqual( [ 'TestFamily', 'TestFamily-Bold' ] )
		expect( mocks.run ).toHaveBeenCalledWith( 'mdls', [
			'-name',
			'kMDItemFonts',
			'-raw',
			file,
		] )

		mocks.run.mockResolvedValue( fail( 'no spotlight' ) )
		const fallback = await fonts.info( file )
		expect( fallback.fonts ).toEqual( [] )

	} )

	it( 'installs and uninstalls user fonts and reports the directory', async () => {

		const root    = await makeTemp()
		const source  = join( root, 'source' )
		const userDir = join( root, 'user-fonts' )
		await mkdir( source )

		const src = join( source, 'NewFont.ttf' )
		await writeFile( src, 'fontdata' )

		const fonts = new Fonts( {
			directories : [
				{
					path   : userDir,
					origin : 'user',
				},
			],
		} )

		expect( await fonts.dir() ).toEqual( {
			path   : userDir,
			exists : false,
		} )

		const installed = await fonts.install( [ src ] )
		const dest      = join( userDir, 'NewFont.ttf' )
		expect( installed ).toEqual( [
			{
				source      : src,
				destination : dest,
				installed   : true,
			},
		] )
		expect( await readFile( dest, 'utf-8' ) ).toBe( 'fontdata' )
		expect( await fonts.dir() ).toEqual( {
			path   : userDir,
			exists : true,
		} )

		const uninstalled = await fonts.uninstall( 'NewFont' )
		expect( uninstalled ).toEqual( {
			name    : 'NewFont',
			path    : dest,
			removed : true,
		} )
		await expect( stat( dest ) ).rejects.toThrow()
		await expect( fonts.uninstall( 'NewFont' ) ).rejects.toThrow( 'was not found' )

	} )

	it( 'rejects unsupported font installs', async () => {

		const root    = await makeTemp()
		const userDir = join( root, 'user-fonts' )
		const file    = join( root, 'file.txt' )
		await writeFile( file, 'not a font' )

		const fonts = new Fonts( {
			directories : [
				{
					path   : userDir,
					origin : 'user',
				},
			],
		} )

		await expect( fonts.install( [ file ] ) ).rejects.toThrow( 'Unsupported font file' )
		await expect( fonts.install( [] ) ).rejects.toThrow( 'at least one font file' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )
