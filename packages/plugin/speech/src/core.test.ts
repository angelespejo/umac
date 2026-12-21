import path from 'node:path'
import {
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
	parseVoices,
	Speech,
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

beforeEach( () => {

	mocks.run.mockReset()

} )

describe( 'parseVoices', () => {

	it( 'parses names with spaces, locales and samples', () => {

		const output = [
			'Albert              en_US    # Hello! My name is Albert.',
			'Eddy (English (UK)) en_GB    # Hello! My name is Eddy.',
			'Monica              es_ES    # Hola, me llamo Monica.',
		].join( '\n' )

		expect( parseVoices( output ) ).toEqual( [
			{
				name   : 'Albert',
				locale : 'en_US',
				sample : 'Hello! My name is Albert.',
			},
			{
				name   : 'Eddy (English (UK))',
				locale : 'en_GB',
				sample : 'Hello! My name is Eddy.',
			},
			{
				name   : 'Monica',
				locale : 'es_ES',
				sample : 'Hola, me llamo Monica.',
			},
		] )

	} )

} )

describe( 'Speech.voices', () => {

	it( 'lists voices through say', async () => {

		mocks.run.mockResolvedValue( ok( 'Alex en_US # Hello' ) )

		const voices = await new Speech().voices()

		expect( mocks.run ).toHaveBeenCalledWith( 'say', [ '-v', '?' ] )
		expect( voices[0].name ).toBe( 'Alex' )

	} )

	it( 'throws when say fails', async () => {

		mocks.run.mockResolvedValue( fail( 'say: command not found' ) )

		await expect( new Speech().voices() ).rejects.toThrow( 'command not found' )

	} )

} )

describe( 'Speech.speak', () => {

	it( 'runs say with optional voice and rate', async () => {

		mocks.run.mockResolvedValue( ok() )

		const speech = new Speech()

		expect( await speech.speak( 'Hello' ) ).toEqual( {
			text   : 'Hello',
			voice  : null,
			rate   : null,
			spoken : true,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'say', [ 'Hello' ] )

		await speech.speak( 'Hola', {
			voice : 'Monica',
			rate  : 180,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'say', [
			'-v',
			'Monica',
			'-r',
			'180',
			'Hola',
		] )

	} )

	it( 'validates text and rate', async () => {

		const speech = new Speech()

		await expect( speech.speak( '   ' ) ).rejects.toThrow( 'Text to speak is required' )
		await expect( speech.speak( 'Hello', { rate: 0 } ) ).rejects.toThrow( 'Rate must be' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )

describe( 'Speech.transcribe', () => {

	it( 'transcribes a file with language options', async () => {

		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			text       : 'hello world',
			confidence : 0.92345,
			language   : 'en-US',
			onDevice   : false,
		} ) ) )

		const result = await new Speech().transcribe( '/tmp/audio.m4a', { language: 'en-US' } )

		expect( result ).toEqual( {
			path       : path.resolve( '/tmp/audio.m4a' ),
			text       : 'hello world',
			confidence : 0.9235,
			language   : 'en-US',
			onDevice   : false,
		} )

		const call = mocks.run.mock.calls[0]
		expect( call[0] ).toBe( 'osascript' )
		expect( call[1][3] ).toContain( 'SFSpeechRecognizer' )
		expect( call[1].slice( -3 ) ).toEqual( [
			path.resolve( '/tmp/audio.m4a' ),
			'en-US',
			'false',
		] )

	} )

	it( 'passes the on-device flag', async () => {

		mocks.run.mockResolvedValue( ok( JSON.stringify( {
			text       : 'hola',
			confidence : null,
			language   : 'es-ES',
			onDevice   : true,
		} ) ) )

		const result = await new Speech().transcribe( '/tmp/audio.wav', {
			language : 'es-ES',
			onDevice : true,
		} )

		expect( result.onDevice ).toBe( true )
		expect( result.confidence ).toBeNull()
		expect( mocks.run.mock.calls[0][1].slice( -1 ) ).toEqual( [ 'true' ] )

	} )

	it( 'validates file and language', async () => {

		const speech = new Speech()

		await expect( speech.transcribe( '' ) ).rejects.toThrow( 'audio or video file is required' )
		await expect( speech.transcribe( '/tmp/a.wav', { language: 'english' } ) )
			.rejects.toThrow( 'Invalid language tag' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'surfaces permission errors descriptively', async () => {

		mocks.run.mockResolvedValue( fail( '/tmp/speech.js: execution error: Error: Error: Speech Recognition permission was denied. Enable it in System Settings. (-2700)' ) )

		await expect( new Speech().transcribe( '/tmp/a.wav' ) )
			.rejects.toThrow( 'permission was denied' )

	} )

} )

describe( 'Speech.locales', () => {

	it( 'lists supported locales through JXA', async () => {

		mocks.run.mockResolvedValue( ok( JSON.stringify( [ 'en-US', 'es-ES' ] ) ) )

		const locales = await new Speech().locales()

		expect( locales ).toEqual( [ 'en-US', 'es-ES' ] )
		expect( mocks.run.mock.calls[0][1][3] ).toContain( 'supportedLocales' )

	} )

	it( 'throws on invalid JXA output', async () => {

		mocks.run.mockResolvedValue( ok( JSON.stringify( { unexpected: true } ) ) )

		await expect( new Speech().locales() ).rejects.toThrow( 'Could not read supported speech recognition locales.' )

	} )

} )
