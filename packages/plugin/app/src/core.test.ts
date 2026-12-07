import {
	beforeEach, describe, expect, it, vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run            : vi.fn(),
	runInteractive : vi.fn(),
	commandExists  : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		run            : mocks.run,
		runInteractive : mocks.runInteractive,
		commandExists  : mocks.commandExists,
	}

} )

const { Apps } = await import( './core' )

const ok = ( stdout = '' ) => ( {
	code   : 0,
	stdout,
	stderr : '',
	failed : false,
} )

describe( 'Apps', () => {

	beforeEach( () => {

		mocks.run.mockReset()
		mocks.runInteractive.mockReset()
		mocks.commandExists.mockReset()

		mocks.run.mockResolvedValue( ok() )
		mocks.runInteractive.mockResolvedValue( 0 )
		mocks.commandExists.mockResolvedValue( true )

	} )

	it( 'installs with an argument array, not a shell string', async () => {

		await new Apps().install( [ 'vlc', 'iina' ] )

		expect( mocks.run ).toHaveBeenCalledWith( 'brew', [
			'install',
			'--cask',
			'vlc',
			'iina',
		] )

	} )

	it( 'uninstalls with an argument array', async () => {

		await new Apps().uninstall( [ 'vlc' ] )

		expect( mocks.run ).toHaveBeenCalledWith( 'brew', [
			'uninstall',
			'--cask',
			'vlc',
		] )

	} )

	it( 'searches without interpolation', async () => {

		await new Apps().search( 'video player' )

		expect( mocks.run ).toHaveBeenCalledWith( 'brew', [
			'search',
			'--cask',
			'--desc',
			'video player',
		] )

	} )

	it( 'throws when brew fails, even with empty stderr', async () => {

		mocks.run.mockResolvedValue( {
			code   : 1,
			stdout : '',
			stderr : '',
			failed : true,
		} )

		await expect( new Apps().install( [ 'nope' ] ) ).rejects.toThrow( /exit 1/ )

	} )

	it( 'reads Gatekeeper status from stdout', async () => {

		mocks.run.mockResolvedValue( ok( 'assessments disabled' ) )

		expect( await new Apps().getUndevPermissions() ).toBe( true )

	} )

	it( 'assumes Gatekeeper enabled when spctl fails', async () => {

		mocks.run.mockResolvedValue( {
			code   : 1,
			stdout : '',
			stderr : 'nope',
			failed : true,
		} )

		expect( await new Apps().getUndevPermissions() ).toBe( true )

	} )

	it( 'changes Gatekeeper status with runInteractive', async () => {

		await new Apps().settUndevPermissions( true )

		expect( mocks.runInteractive ).toHaveBeenCalledWith( 'sudo', [ 'spctl', '--master-disable' ] )
		expect( mocks.run ).toHaveBeenCalledWith( 'killall', [ 'Finder' ] )

	} )

} )
