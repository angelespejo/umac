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
	Print,
	parseJobLine,
	parsePrinterStatusLine,
	parsePrintersOutput,
	parseStatusOutput,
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

	const dir = await mkdtemp( join( tmpdir(), 'umac-print-' ) )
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

	it( 'parses printer status lines', () => {

		expect( parsePrinterStatusLine( 'printer HP_LaserJet is idle.  enabled since Sun Dec 21 10:00:00 2026' ) ).toEqual( {
			name    : 'HP_LaserJet',
			status  : 'idle',
			enabled : true,
		} )
		expect( parsePrinterStatusLine( 'printer Brother_MFC disabled since Sun Dec 21 09:00:00 2026 -' ) ).toEqual( {
			name    : 'Brother_MFC',
			status  : 'disabled',
			enabled : false,
		} )
		expect( parsePrinterStatusLine( 'printer Office now printing Office-12.  enabled since Sun Dec 21 09:00:00 2026' ) ).toEqual( {
			name    : 'Office',
			status  : 'printing',
			enabled : true,
		} )
		expect( parsePrinterStatusLine( 'not a printer line' ) ).toBeNull()

	} )

	it( 'parses printers and the default destination', () => {

		const output = [
			'printer HP_LaserJet is idle.  enabled since Sun Dec 21 10:00:00 2026',
			'printer Brother_MFC disabled since Sun Dec 21 09:00:00 2026 -',
			'system default destination: HP_LaserJet',
		].join( '\n' )

		const result = parsePrintersOutput( output )

		expect( result.default ).toBe( 'HP_LaserJet' )
		expect( result.printers ).toEqual( [
			{
				name    : 'HP_LaserJet',
				status  : 'idle',
				enabled : true,
				default : true,
			},
			{
				name    : 'Brother_MFC',
				status  : 'disabled',
				enabled : false,
				default : false,
			},
		] )

		const noDefault = parsePrintersOutput( 'printer Solo is idle. enabled since today\n' )
		expect( noDefault.default ).toBeNull()
		expect( noDefault.printers[0].default ).toBe( false )

	} )

	it( 'parses print job lines', () => {

		expect( parseJobLine( 'HP_LaserJet-42 alice 1024 Sun Dec 21 12:00:00 2026' ) ).toEqual( {
			id          : 'HP_LaserJet-42',
			printer     : 'HP_LaserJet',
			number      : 42,
			user        : 'alice',
			size        : 1024,
			submittedAt : 'Sun Dec 21 12:00:00 2026',
		} )
		expect( parseJobLine( 'My-Printer-7 bob 2048 Sun Dec 21 13:00:00 2026' ) ).toEqual( {
			id          : 'My-Printer-7',
			printer     : 'My-Printer',
			number      : 7,
			user        : 'bob',
			size        : 2048,
			submittedAt : 'Sun Dec 21 13:00:00 2026',
		} )
		expect( parseJobLine( 'no entries' ) ).toBeNull()

	} )

	it( 'parses status output', () => {

		const result = parseStatusOutput( [ 'printer HP_LaserJet is idle. enabled since today', 'printer Office is processing. enabled since today' ].join( '\n' ) )

		expect( result ).toHaveLength( 2 )
		expect( result[1] ).toEqual( {
			name    : 'Office',
			status  : 'processing',
			enabled : true,
		} )

	} )

} )

describe( 'Print', () => {

	it( 'lists printers and handles empty CUPS destinations', async () => {

		const output = [ 'printer HP_LaserJet is idle. enabled since today', 'system default destination: HP_LaserJet' ].join( '\n' )
		mocks.run.mockResolvedValue( ok( output ) )
		const print = new Print()

		const result = await print.printers()
		expect( result.default ).toBe( 'HP_LaserJet' )
		expect( result.printers ).toHaveLength( 1 )
		expect( mocks.run ).toHaveBeenCalledWith( 'lpstat', [ '-p', '-d' ] )

		mocks.run.mockResolvedValue( fail( 'lpstat: No destinations added.\n' ) )
		expect( await print.printers() ).toEqual( {
			printers : [],
			default  : null,
		} )

	} )

	it( 'gets printer status and queued jobs', async () => {

		const print = new Print()

		mocks.run.mockResolvedValue( ok( 'printer HP is idle. enabled since today\n' ) )
		const status = await print.status()
		expect( status ).toEqual( [
			{
				name    : 'HP',
				status  : 'idle',
				enabled : true,
			},
		] )
		expect( mocks.run ).toHaveBeenCalledWith( 'lpstat', [ '-p' ] )

		mocks.run.mockResolvedValue( ok( 'HP-42 alice 1024 Sun Dec 21 12:00:00 2026\n' ) )
		const jobs = await print.jobs()
		expect( jobs ).toEqual( [
			{
				id          : 'HP-42',
				printer     : 'HP',
				number      : 42,
				user        : 'alice',
				size        : 1024,
				submittedAt : 'Sun Dec 21 12:00:00 2026',
			},
		] )
		expect( mocks.run ).toHaveBeenCalledWith( 'lpstat', [ '-o' ] )

		mocks.run.mockResolvedValue( fail( 'lpstat: No entries.\n' ) )
		expect( await print.jobs() ).toEqual( [] )

	} )

	it( 'submits files to lp with options', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'document.pdf' )
		await writeFile( file, 'pdf' )
		mocks.run.mockResolvedValue( ok( 'request id is HP_LaserJet-42 (1 file(s))\n' ) )

		const result = await new Print().print( file, {
			printer   : 'HP_LaserJet',
			copies    : 2,
			landscape : true,
			duplex    : true,
		} )

		expect( result ).toEqual( {
			file,
			printer   : 'HP_LaserJet',
			copies    : 2,
			landscape : true,
			duplex    : true,
			job       : 'HP_LaserJet-42',
			output    : 'request id is HP_LaserJet-42 (1 file(s))',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'lp', [
			'-d',
			'HP_LaserJet',
			'-n',
			'2',
			'-o',
			'landscape',
			'-o',
			'sides=two-sided-long-edge',
			file,
		] )

		mocks.run.mockResolvedValue( ok( 'request id is Default-1 (1 file(s))\n' ) )
		const defaultResult = await new Print().print( file )
		expect( defaultResult.printer ).toBeNull()
		expect( defaultResult.copies ).toBe( 1 )
		expect( defaultResult.job ).toBe( 'Default-1' )
		expect( mocks.run ).toHaveBeenLastCalledWith( 'lp', [ file ] )

	} )

	it( 'validates print options before calling lp', async () => {

		const dir  = await makeTemp()
		const file = join( dir, 'document.pdf' )
		await writeFile( file, 'pdf' )
		const print = new Print()

		await expect( print.print( file, { copies: 0 } ) ).rejects.toThrow( 'Invalid copies' )
		await expect( print.print( file, { copies: 1.5 } ) ).rejects.toThrow( 'Invalid copies' )
		await expect( print.print( file, { printer: '-evil' } ) ).rejects.toThrow( 'Invalid printer' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'cancels a job or all jobs', async () => {

		mocks.run.mockResolvedValue( ok() )
		const print = new Print()

		expect( await print.cancel( 'HP-42' ) ).toEqual( {
			target    : 'HP-42',
			cancelled : true,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'cancel', [ 'HP-42' ] )

		expect( await print.cancel( 'all' ) ).toEqual( {
			target    : 'all',
			cancelled : true,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'cancel', [ '-a' ] )

		await expect( print.cancel() ).rejects.toThrow( 'job ID' )
		await expect( print.cancel( '-evil' ) ).rejects.toThrow( 'Invalid job ID' )
		expect( mocks.run ).toHaveBeenCalledTimes( 2 )

	} )

	it( 'surfaces lpstat errors other than empty queues', async () => {

		mocks.run.mockResolvedValue( fail( 'lpstat: Bad file descriptor' ) )
		await expect( new Print().printers() ).rejects.toThrow( 'Bad file descriptor' )

	} )

} )
