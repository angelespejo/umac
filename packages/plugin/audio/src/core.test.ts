/* eslint-disable camelcase */
import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run            : vi.fn(),
	runAppleScript : vi.fn(),
	commandExists  : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Audio,
	parseAudioDevices,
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

const volumeSettings = 'output volume:50, input volume:75, alert volume:100, output muted:false'

const profilerJson = JSON.stringify( {
	SPAudioDataType : [
		{
			_name                   : 'MacBook Pro Audio',
			coreaudio_device_output : '2',
			_items                  : [
				{
					_name                                 : 'MacBook Pro Speakers',
					coreaudio_output_source               : 'Built-in',
					coreaudio_default_audio_output_device : 'spaudio_yes',
					coreaudio_device_output               : '2',
				},
				{
					_name                                : 'MacBook Pro Microphone',
					coreaudio_input_source               : 'Built-in',
					coreaudio_default_audio_input_device : 'spaudio_yes',
					coreaudio_device_input               : '1',
				},
			],
		},
		{
			_name                   : 'External Headphones',
			coreaudio_device_output : '2',
			coreaudio_output_source : 'USB',
		},
	],
} )

beforeEach( () => {

	mocks.run.mockReset()
	mocks.runAppleScript.mockReset()
	mocks.commandExists.mockReset()

	mocks.runAppleScript.mockImplementation( async ( script: string ) => {

		if ( script.includes( 'get volume settings' ) ) return volumeSettings
		return ''

	} )

} )

describe( 'VolumeControl', () => {

	it( 'reads and parses volume settings', async () => {

		const result = await new Audio().volume.get()

		expect( result ).toEqual( {
			outputVolume : 50,
			inputVolume  : 75,
			alertVolume  : 100,
			muted        : false,
		} )

	} )

	it( 'sets the output volume and validates the range', async () => {

		const volume = new Audio().volume

		await volume.set( 40 )
		expect( mocks.runAppleScript ).toHaveBeenCalledWith( 'set volume output volume 40' )

		await expect( volume.set( 101 ) ).rejects.toThrow( 'between 0 and 100' )
		await expect( volume.set( -1 ) ).rejects.toThrow( 'between 0 and 100' )

	} )

	it( 'sets and reads the mute state', async () => {

		const volume = new Audio().volume

		await volume.setMuted( true )
		expect( mocks.runAppleScript ).toHaveBeenCalledWith( 'set volume output muted true' )

		mocks.runAppleScript.mockResolvedValue( 'output volume:10, input volume:75, alert volume:100, output muted:true' )
		expect( await volume.isMuted() ).toBe( true )

	} )

	it( 'increases and decreases volume with clamping', async () => {

		const volume = new Audio().volume

		await volume.up( 20 )
		expect( mocks.runAppleScript ).toHaveBeenCalledWith( 'set volume output volume 70' )

		await volume.down( 100 )
		expect( mocks.runAppleScript ).toHaveBeenCalledWith( 'set volume output volume 0' )

		await expect( volume.up( -1 ) ).rejects.toThrow( 'non-negative number' )

	} )

} )

describe( 'AudioDevices', () => {

	it( 'parses audio profiler output', () => {

		const result = parseAudioDevices( JSON.parse( profilerJson ) )

		expect( result.outputs.map( device => device.name ) ).toEqual( [ 'MacBook Pro Speakers', 'External Headphones' ] )
		expect( result.inputs.map( device => device.name ) ).toEqual( [ 'MacBook Pro Microphone' ] )
		expect( result.outputs[0].defaultOutput ).toBe( true )
		expect( result.inputs[0].defaultInput ).toBe( true )

	} )

	it( 'lists devices using system_profiler', async () => {

		mocks.run.mockResolvedValue( ok( profilerJson ) )

		const result = await new Audio().devices.list()

		expect( mocks.run ).toHaveBeenCalledWith( 'system_profiler', [ 'SPAudioDataType', '-json' ] )
		expect( result.outputs ).toHaveLength( 2 )
		expect( result.inputs ).toHaveLength( 1 )

	} )

	it( 'switches output using SwitchAudioSource when available', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'system_profiler' ) return ok( profilerJson )
			return ok()

		} )
		mocks.commandExists.mockResolvedValue( true )

		const result = await new Audio().devices.setOutput( 'external headphones' )

		expect( result ).toEqual( {
			device : 'External Headphones',
			method : 'SwitchAudioSource',
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'SwitchAudioSource', [
			'-t',
			'output',
			'-s',
			'External Headphones',
		] )

	} )

	it( 'explains how to install SwitchAudioSource when switching fails', async () => {

		mocks.run.mockImplementation( async ( bin: string ) => {

			if ( bin === 'system_profiler' ) return ok( profilerJson )
			return fail( 'CoreAudio unavailable' )

		} )
		mocks.commandExists.mockResolvedValue( false )

		await expect( new Audio().devices.setOutput( 'External Headphones' ) )
			.rejects.toThrow( 'switchaudio-source' )

	} )

	it( 'rejects unknown output devices', async () => {

		mocks.run.mockResolvedValue( ok( profilerJson ) )

		await expect( new Audio().devices.setOutput( 'Missing Device' ) )
			.rejects.toThrow( 'Audio output device not found' )

	} )

} )

describe( 'MediaPlayer', () => {

	it( 'controls playback through AppleScript', async () => {

		mocks.runAppleScript.mockResolvedValue( 'Music' )

		const result = await new Audio().player.play()

		expect( result ).toEqual( {
			action : 'play',
			player : 'Music',
		} )
		expect( mocks.runAppleScript ).toHaveBeenCalledWith( expect.any( String ), [ 'play' ] )

	} )

	it( 'falls back to nowplaying-cli for actions', async () => {

		mocks.runAppleScript.mockRejectedValue( new Error( 'No player' ) )
		mocks.commandExists.mockResolvedValue( true )
		mocks.run.mockResolvedValue( ok() )

		const result = await new Audio().player.toggle()

		expect( result.player ).toBe( 'nowplaying-cli' )
		expect( mocks.run ).toHaveBeenCalledWith( 'nowplaying-cli', [ 'togglePlayPause' ] )

	} )

	it( 'reads current track from AppleScript', async () => {

		mocks.runAppleScript.mockResolvedValue( [
			'Spotify',
			'playing',
			'Song',
			'Artist',
			'Album',
			'180000',
			'30',
		].join( '\x1f' ) )

		const track = await new Audio().player.now()

		expect( track ).toEqual( {
			player   : 'Spotify',
			state    : 'playing',
			title    : 'Song',
			artist   : 'Artist',
			album    : 'Album',
			duration : 180,
			position : 30,
		} )

	} )

	it( 'reads current track from nowplaying-cli when no app responds', async () => {

		mocks.runAppleScript.mockRejectedValue( new Error( 'No supported music player is running.' ) )
		mocks.commandExists.mockResolvedValue( true )
		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			title        : 'Song',
			artist       : 'Artist',
			album        : 'Album',
			duration     : 200,
			elapsedTime  : 12,
			playbackRate : 1,
		} ) ) )

		const track = await new Audio().player.now()

		expect( track.title ).toBe( 'Song' )
		expect( track.state ).toBe( 'playing' )
		expect( track.position ).toBe( 12 )

	} )

} )

describe( 'Audio', () => {

	it( 'combines volume and devices into status', async () => {

		mocks.run.mockResolvedValue( ok( profilerJson ) )

		const status = await new Audio().status()

		expect( status.volume ).toBe( 50 )
		expect( status.muted ).toBe( false )
		expect( status.outputs ).toHaveLength( 2 )
		expect( status.defaultOutput?.name ).toBe( 'MacBook Pro Speakers' )

	} )

} )
