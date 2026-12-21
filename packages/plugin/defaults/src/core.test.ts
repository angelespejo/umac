import {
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

const mocks = vi.hoisted( () => ( { run: vi.fn() } ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Defaults,
	inferType,
	parseDefaultsTypeOutput,
	parseDefaultsValue,
	parseDomains,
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

	const dir = await mkdtemp( join( tmpdir(), 'umac-defaults-' ) )
	temps.push( dir )
	return dir

}

beforeEach( () => {

	mocks.run.mockReset()

} )

afterEach( async () => {

	for ( const dir of temps.splice( 0 ) ) await rm( dir, {
		recursive : true,
		force     : true,
	} )

} )

describe( 'parsers', () => {

	it( 'parses defaults read-type output', () => {

		expect( parseDefaultsTypeOutput( 'Type is boolean' ) ).toBe( 'bool' )
		expect( parseDefaultsTypeOutput( 'Type is integer' ) ).toBe( 'int' )
		expect( parseDefaultsTypeOutput( 'Type is float' ) ).toBe( 'float' )
		expect( parseDefaultsTypeOutput( 'Type is string' ) ).toBe( 'string' )
		expect( parseDefaultsTypeOutput( 'Type is array' ) ).toBe( 'array' )
		expect( parseDefaultsTypeOutput( 'unknown' ) ).toBe( 'other' )

	} )

	it( 'parses typed and inferred defaults values', () => {

		expect( parseDefaultsValue( '1', 'bool' ) ).toBe( true )
		expect( parseDefaultsValue( '0', 'bool' ) ).toBe( false )
		expect( parseDefaultsValue( '42', 'int' ) ).toBe( 42 )
		expect( parseDefaultsValue( '3.14', 'float' ) ).toBeCloseTo( 3.14 )
		expect( parseDefaultsValue( 'hello', 'string' ) ).toBe( 'hello' )
		expect( parseDefaultsValue( '"hello world"', 'string' ) ).toBe( 'hello world' )
		expect( parseDefaultsValue( '(\n 1,\n 2,\n "a"\n)', 'array' ) ).toEqual( [
			1,
			2,
			'a',
		] )
		expect( parseDefaultsValue( 'true' ) ).toBe( true )
		expect( parseDefaultsValue( '42' ) ).toBe( 42 )
		expect( parseDefaultsValue( '3.5' ) ).toBe( 3.5 )
		expect( parseDefaultsValue( 'plain' ) ).toBe( 'plain' )

	} )

	it( 'infers value types and parses domain lists', () => {

		expect( inferType( 'true' ) ).toBe( 'bool' )
		expect( inferType( 'off' ) ).toBe( 'bool' )
		expect( inferType( '42' ) ).toBe( 'int' )
		expect( inferType( '-3' ) ).toBe( 'int' )
		expect( inferType( '3.14' ) ).toBe( 'float' )
		expect( inferType( 'hello' ) ).toBe( 'string' )
		expect( inferType( '1a' ) ).toBe( 'string' )
		expect( parseDomains( 'com.a, com.b,\n com.c ' ) ).toEqual( [
			'com.a',
			'com.b',
			'com.c',
		] )

	} )

} )

describe( 'Defaults', () => {

	it( 'gets a key with its type and parsed value', async () => {

		mocks.run.mockImplementation( async ( _bin: string, args: string[] ) => {

			if ( args[0] === 'read' ) return ok( '42\n' )
			if ( args[0] === 'read-type' ) return ok( 'Type is integer\n' )
			return fail( 'unexpected' )

		} )

		const result = await new Defaults().get( 'com.test', 'Count' )

		expect( result ).toEqual( {
			domain : 'com.test',
			key    : 'Count',
			raw    : '42',
			value  : 42,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'defaults', [
			'read',
			'com.test',
			'Count',
		] )
		expect( mocks.run ).toHaveBeenCalledWith( 'defaults', [
			'read-type',
			'com.test',
			'Count',
		] )

	} )

	it( 'gets a whole domain and surfaces read errors', async () => {

		const defaults = new Defaults()

		mocks.run.mockResolvedValue( ok( 'hello\n' ) )
		const result = await defaults.get( 'com.test' )
		expect( result ).toEqual( {
			domain : 'com.test',
			key    : null,
			raw    : 'hello',
			value  : 'hello',
		} )
		expect( mocks.run ).toHaveBeenCalledTimes( 1 )

		mocks.run.mockReset()
		mocks.run.mockResolvedValue( fail( 'The domain/default pair does not exist' ) )
		await expect( defaults.get( 'com.test', 'Missing' ) ).rejects.toThrow( 'does not exist' )
		expect( mocks.run ).toHaveBeenCalledTimes( 1 )

	} )

	it( 'writes typed values with defaults flags', async () => {

		mocks.run.mockResolvedValue( ok() )
		const defaults = new Defaults()

		const bool = await defaults.set( 'com.test', 'flag', 'true', { type: 'bool' } )
		expect( bool ).toEqual( {
			domain : 'com.test',
			key    : 'flag',
			type   : 'bool',
			value  : true,
		} )
		expect( mocks.run.mock.calls[0][1] ).toEqual( [
			'write',
			'com.test',
			'flag',
			'-bool',
			'true',
		] )

		const int = await defaults.set( 'com.test', 'count', '42' )
		expect( int.type ).toBe( 'int' )
		expect( int.value ).toBe( 42 )
		expect( mocks.run.mock.calls[1][1] ).toEqual( [
			'write',
			'com.test',
			'count',
			'-int',
			'42',
		] )

		const float = await defaults.set( 'com.test', 'rate', '0.5', { type: 'float' } )
		expect( float.value ).toBe( 0.5 )
		expect( mocks.run.mock.calls[2][1] ).toEqual( [
			'write',
			'com.test',
			'rate',
			'-float',
			'0.5',
		] )

		const str = await defaults.set( 'com.test', 'name', 'hello', { type: 'string' } )
		expect( str.value ).toBe( 'hello' )
		expect( mocks.run.mock.calls[3][1] ).toEqual( [
			'write',
			'com.test',
			'name',
			'-string',
			'hello',
		] )

	} )

	it( 'validates values before writing', async () => {

		const defaults = new Defaults()

		await expect( defaults.set( 'com.test', 'flag', 'maybe', { type: 'bool' } ) ).rejects.toThrow( 'Invalid boolean' )
		await expect( defaults.set( 'com.test', 'count', '1.5', { type: 'int' } ) ).rejects.toThrow( 'Invalid integer' )
		await expect( defaults.set( 'com.test', 'rate', 'abc', { type: 'float' } ) ).rejects.toThrow( 'Invalid float' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'deletes a key or an entire domain', async () => {

		mocks.run.mockResolvedValue( ok() )
		const defaults = new Defaults()

		const key = await defaults.delete( 'com.test', 'Count' )
		expect( key ).toEqual( {
			domain  : 'com.test',
			key     : 'Count',
			deleted : true,
		} )
		expect( mocks.run.mock.calls[0][1] ).toEqual( [
			'delete',
			'com.test',
			'Count',
		] )

		const domain = await defaults.delete( 'com.test' )
		expect( domain ).toEqual( {
			domain  : 'com.test',
			key     : null,
			deleted : true,
		} )
		expect( mocks.run.mock.calls[1][1] ).toEqual( [ 'delete', 'com.test' ] )

	} )

	it( 'lists defaults domains', async () => {

		mocks.run.mockResolvedValue( ok( 'com.a, com.b,\ncom.c\n' ) )

		const result = await new Defaults().domains()

		expect( result ).toEqual( [
			'com.a',
			'com.b',
			'com.c',
		] )
		expect( mocks.run ).toHaveBeenCalledWith( 'defaults', [ 'domains' ] )

	} )

	it( 'exports a domain to stdout or a file', async () => {

		mocks.run.mockResolvedValue( ok( '<plist/>' ) )
		const defaults = new Defaults()

		const stdout = await defaults.exportDomain( 'com.test' )
		expect( stdout ).toEqual( {
			domain : 'com.test',
			file   : null,
			output : '<plist/>',
		} )
		expect( mocks.run.mock.calls[0][1] ).toEqual( [
			'export',
			'com.test',
			'-',
		] )

		const dir   = await makeTemp()
		const file  = join( dir, 'prefs.plist' )
		const saved = await defaults.exportDomain( 'com.test', file )
		expect( saved ).toEqual( {
			domain : 'com.test',
			file,
			output : '<plist/>',
		} )
		expect( mocks.run.mock.calls[1][1] ).toEqual( [
			'export',
			'com.test',
			file,
		] )

	} )

	it( 'imports a plist file into a domain', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'prefs.plist' )
		await writeFile( file, '<plist/>' )
		mocks.run.mockResolvedValue( ok() )

		const result = await new Defaults().importDomain( 'com.test', file )

		expect( result ).toEqual( {
			domain   : 'com.test',
			file,
			imported : true,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'defaults', [
			'import',
			'com.test',
			file,
		] )

	} )

} )
