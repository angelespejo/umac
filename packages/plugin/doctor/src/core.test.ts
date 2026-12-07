import {
	beforeEach, describe, expect, it, vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run               : vi.fn(),
	commandExists     : vi.fn(),
	getPlatform       : vi.fn(),
	getArch           : vi.fn(),
	existsFile        : vi.fn(),
	removeFileIfExist : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const { Doctor } = await import( './core' )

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

type Responses = Record<string, ReturnType<typeof ok> | ReturnType<typeof fail> | ( ( args: string[] ) => ReturnType<typeof ok> | ReturnType<typeof fail> )>

const mockRun = ( responses: Responses = {} ) => {

	mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

		const key = `${bin} ${args.join( ' ' )}`.trim()
		for ( const [ pattern, value ] of Object.entries( responses ) ) {

			if ( key === pattern || key.startsWith( `${pattern} ` ) )
				return typeof value === 'function' ? value( args ) : value

		}
		return ok()

	} )

}

describe( 'Doctor', () => {

	beforeEach( () => {

		mocks.run.mockReset()
		mocks.commandExists.mockReset()
		mocks.getPlatform.mockReset()
		mocks.getArch.mockReset()
		mocks.existsFile.mockReset()
		mocks.removeFileIfExist.mockReset()

		mocks.commandExists.mockResolvedValue( true )
		mocks.getPlatform.mockResolvedValue( 'macos' )
		mocks.getArch.mockReturnValue( 'arm64' )
		mocks.existsFile.mockResolvedValue( true )
		mocks.removeFileIfExist.mockResolvedValue( undefined )
		mockRun()

	} )

	it( 'reports a healthy environment', async () => {

		mockRun( {
			'sw_vers -productVersion' : ok( '14.0' ),
			'xcode-select -p'         : ok( '/xcode' ),
		} )

		const results = await new Doctor().run( { only: 'environment' } )
		const byId    = Object.fromEntries( results.map( r => [ r.id, r ] ) )

		expect( byId.platform.status ).toBe( 'ok' )
		expect( byId['macos-version'].detail ).toBe( '14.0' )
		expect( byId.homebrew.status ).toBe( 'ok' )
		expect( results.every( r => r.group === 'environment' ) ).toBe( true )

	} )

	it( 'fails the platform check outside macOS', async () => {

		mocks.getPlatform.mockResolvedValue( 'linux' )

		const results  = await new Doctor().run( { only: 'environment' } )
		const platform = results.find( r => r.id === 'platform' )

		expect( platform?.status ).toBe( 'fail' )

	} )

	it( 'detects denied Automation permission', async () => {

		mockRun( { 'osascript -e': fail( 'execution error: Not authorized to send Apple events to System Events. (-1743)' ) } )

		const results    = await new Doctor().run( { only: 'permissions' } )
		const automation = results.find( r => r.id === 'automation' )

		expect( automation?.status ).toBe( 'fail' )
		expect( automation?.detail ).toBe( 'not authorized' )
		expect( automation?.pane ).toContain( 'Privacy_Automation' )

	} )

	it( 'warns when Accessibility is not enabled', async () => {

		mockRun( { 'osascript -l JavaScript': ok( 'false' ) } )

		const results = await new Doctor().run( { only: 'permissions' } )
		const ax      = results.find( r => r.id === 'accessibility' )

		expect( ax?.status ).toBe( 'warn' )

	} )

	it( 'skips Full Disk Access when the Messages database does not exist', async () => {

		mocks.existsFile.mockImplementation( async ( path: string ) => !path.includes( 'chat.db' ) )

		const results = await new Doctor().run( { only: 'permissions' } )
		const fda     = results.find( r => r.id === 'full-disk-access' )

		expect( fda?.status ).toBe( 'skip' )

	} )

	it( 'fails Full Disk Access when the database is not readable', async () => {

		mocks.existsFile.mockResolvedValue( true )
		mockRun( { 'test -r': fail() } )

		const results = await new Doctor().run( { only: 'permissions' } )
		const fda     = results.find( r => r.id === 'full-disk-access' )

		expect( fda?.status ).toBe( 'fail' )

	} )

	it( 'warns about disabled Gatekeeper without failing', async () => {

		mockRun( { 'spctl --status': ok( 'assessments disabled' ) } )

		const results = await new Doctor().run( { only: 'security' } )
		const gk      = results.find( r => r.id === 'gatekeeper' )

		expect( gk?.status ).toBe( 'warn' )

	} )

	it( 'returns only the requested group', async () => {

		const results = await new Doctor().run( { only: 'security' } )

		expect( results.length ).toBeGreaterThan( 0 )
		expect( results.every( r => r.group === 'security' ) ).toBe( true )

	} )

} )
