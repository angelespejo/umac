import { createHash } from 'node:crypto'
import {
	mkdir,
	mkdtemp,
	rm,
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

const mocks = vi.hoisted( () => ( {
	run        : vi.fn(),
	runJXACode : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Files,
	parseDuSize,
	parseFinderTags,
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

const hash            = 'a'.repeat( 64 )
const temps: string[] = []

const makeTemp = async (): Promise<string> => {

	const dir = await mkdtemp( join( tmpdir(), 'umac-files-' ) )
	temps.push( dir )
	return dir

}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.runJXACode.mockReset()
	mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

		if ( bin === 'mdls' ) return ok( '(\n    "Work",\n    "Red\\n6"\n)' )
		if ( bin === 'du' ) return ok( `10\t${args[1]}\n` )
		if ( bin === 'open' ) return ok()
		if ( bin === 'shasum' ) return ok( `${hash}  ${args[2]}\n` )
		if ( bin === 'ditto' || bin === 'zip' || bin === 'tar' ) return ok()
		return fail( `unexpected command: ${bin}` )

	} )

} )

afterEach( async () => {

	for ( const dir of temps.splice( 0 ) ) await rm( dir, {
		recursive : true,
		force     : true,
	} )

} )

describe( 'parsers', () => {

	it( 'parses Finder tags from mdls output', () => {

		expect( parseFinderTags( '(\n    "Red\\n6",\n    "Work"\n)' ) ).toEqual( [ 'Red', 'Work' ] )
		expect( parseFinderTags( '(\n    "Red\n6",\n    Work\n)' ) ).toEqual( [ 'Red', 'Work' ] )
		expect( parseFinderTags( '(null)' ) ).toEqual( [] )
		expect( parseFinderTags( '' ) ).toEqual( [] )

	} )

	it( 'parses du sizes in KiB into bytes', () => {

		expect( parseDuSize( '128\t/tmp/file\n' ) ).toBe( 128 * 1024 )
		expect( () => parseDuSize( 'not-a-number' ) ).toThrow( 'Could not parse du output' )

	} )

} )

describe( 'Files', () => {

	it( 'gets file metadata and Finder tags', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'sample.txt' )
		await writeFile( file, 'hello' )

		const result = await new Files().info( file )

		expect( result.path ).toBe( file )
		expect( result.name ).toBe( 'sample.txt' )
		expect( result.type ).toBe( 'file' )
		expect( result.size ).toBe( 5 )
		expect( result.extension ).toBe( '.txt' )
		expect( result.tags ).toEqual( [ 'Work', 'Red' ] )
		expect( mocks.run ).toHaveBeenCalledWith( 'mdls', [
			'-name',
			'kMDItemUserTags',
			'-raw',
			file,
		] )

	} )

	it( 'gets file sizes directly and directory sizes with du', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'a.txt' )
		await writeFile( file, 'hello' )
		const files = new Files()

		const fileSize = await files.size( file )
		expect( fileSize ).toEqual( {
			path  : file,
			type  : 'file',
			bytes : 5,
		} )
		expect( mocks.run ).not.toHaveBeenCalled()

		const dirSize = await files.size( dir )
		expect( dirSize ).toEqual( {
			path  : dir,
			type  : 'directory',
			bytes : 10 * 1024,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'du', [ '-sk', dir ] )

	} )

	it( 'reveals paths in Finder', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'a.txt' )
		await writeFile( file, 'hello' )

		const result = await new Files().reveal( file )

		expect( result ).toEqual( {
			path     : file,
			revealed : true,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'open', [ '-R', file ] )

	} )

	it( 'moves paths to the Trash through JXA', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'a.txt' )
		await writeFile( file, 'hello' )
		mocks.runJXACode.mockResolvedValue( [
			{
				path    : file,
				trashed : true,
				error   : null,
			},
		] )

		const result = await new Files().trash( [ file ] )

		expect( result ).toEqual( [
			{
				path    : file,
				trashed : true,
				error   : null,
			},
		] )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( 'trashItemAtURLResultingItemURLError' )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( file )
		await expect( new Files().trash( [] ) ).rejects.toThrow( 'at least one path' )

	} )

	it( 'reads and sets Finder tags', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'a.txt' )
		await writeFile( file, 'hello' )
		const files = new Files()

		const read = await files.tags( file )
		expect( read ).toEqual( [ 'Work', 'Red' ] )

		mocks.runJXACode.mockResolvedValue( true )
		const updated = await files.tags( file, [ 'Work', 'Urgent' ] )
		expect( updated ).toEqual( [ 'Work', 'Urgent' ] )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( 'setResourceValueForKeyError' )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( 'Urgent' )

		mocks.runJXACode.mockResolvedValue( false )
		await expect( files.tags( file, [ 'Broken' ] ) ).rejects.toThrow( 'Could not set Finder tags' )

	} )

	it( 'computes SHA-256 checksums', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'a.txt' )
		await writeFile( file, 'hello' )

		const result = await new Files().checksum( file )

		expect( result ).toEqual( {
			path      : file,
			algorithm : 'sha256',
			sha256    : hash,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'shasum', [
			'-a',
			'256',
			file,
		] )

	} )

	it( 'compresses one path with ditto and multiple paths with zip', async () => {

		const dir  = await makeTemp()
		const src  = join( dir, 'a.txt' )
		const src2 = join( dir, 'b.txt' )
		const out1 = join( dir, 'one.zip' )
		const out2 = join( dir, 'many.zip' )
		await writeFile( src, 'hello' )
		await writeFile( src2, 'world' )
		const files = new Files()

		const single = await files.compress( out1, [ src ] )
		expect( single ).toEqual( {
			output  : out1,
			sources : [ src ],
			method  : 'ditto',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'ditto', [
			'-c',
			'-k',
			'--keepParent',
			src,
			out1,
		] )

		const multiple = await files.compress( out2, [ src, src2 ] )
		expect( multiple.method ).toBe( 'zip' )
		expect( mocks.run ).toHaveBeenCalledWith( 'zip', [
			'-r',
			out2,
			src,
			src2,
		] )

	} )

	it( 'extracts ZIP archives with ditto and other archives with tar', async () => {

		const dir     = await makeTemp()
		const zipPath = join( dir, 'backup.zip' )
		const tarPath = join( dir, 'backup.tar.gz' )
		await writeFile( zipPath, 'zip-data' )
		await writeFile( tarPath, 'tar-data' )
		const files = new Files()

		const zipResult = await files.uncompress( zipPath )
		expect( zipResult ).toEqual( {
			archive     : zipPath,
			destination : join( dir, 'backup' ),
			method      : 'ditto',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'ditto', [
			'-x',
			'-k',
			zipPath,
			join( dir, 'backup' ),
		] )

		const out       = join( dir, 'extract' )
		const tarResult = await files.uncompress( tarPath, out )
		expect( tarResult ).toEqual( {
			archive     : tarPath,
			destination : out,
			method      : 'tar',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'tar', [
			'-xf',
			tarPath,
			'-C',
			out,
		] )

	} )

	it( 'finds duplicate files by size and SHA-256', async () => {

		const dir = await makeTemp()
		await writeFile( join( dir, 'a.txt' ), 'same' )
		await writeFile( join( dir, 'b.txt' ), 'same' )
		await writeFile( join( dir, 'c.txt' ), 'other' )
		await writeFile( join( dir, 'e.txt' ), '1234' )
		await writeFile( join( dir, 'f.txt' ), '5678' )
		await mkdir( join( dir, 'sub' ) )
		await writeFile( join( dir, 'sub', 'd.txt' ), 'same' )

		const result       = await new Files().duplicates( dir )
		const expectedHash = createHash( 'sha256' ).update( 'same' ).digest( 'hex' )

		expect( result ).toEqual( [
			{
				size   : 4,
				sha256 : expectedHash,
				files  : [
					join( dir, 'a.txt' ),
					join( dir, 'b.txt' ),
					join( dir, 'sub', 'd.txt' ),
				].sort(),
			},
		] )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )
