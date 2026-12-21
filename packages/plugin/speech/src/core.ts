import { run } from '@umac-js/utils'
import path    from 'node:path'

export type Voice = {
	name   : string
	locale : string
	sample : string
}

export type TranscribeOptions = {
	language? : string
	onDevice? : boolean
}

export type TranscriptionResult = {
	path       : string
	text       : string
	confidence : number | null
	language   : string | null
	onDevice   : boolean
}

export type SpeakOptions = {
	voice? : string
	rate?  : number
}

export type SpeakResult = {
	text   : string
	voice  : string | null
	rate   : number | null
	spoken : boolean
}

const TRANSCRIBE_SCRIPT = `
ObjC.import('Foundation')
ObjC.import('Speech')
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() )
}
function unwrap( value ) {
	if ( isNil( value ) ) return null
	try { return ObjC.unwrap( value ) } catch ( error ) { return String( value ) }
}
function run( argv ) {
	var input = argv[0]
	var localeId = argv[1] || ''
	var onDevice = argv[2] === 'true'
	var status = Number( $.SFSpeechRecognizer.authorizationStatus )
	if ( status !== 3 ) {
		var authDone = false
		var authStatus = -1
		$.SFSpeechRecognizer.requestAuthorization( function( newStatus ) {
			authStatus = Number( newStatus )
			authDone = true
		} )
		var authDeadline = Date.now() + 60000
		while ( !authDone && Date.now() < authDeadline ) {
			$.NSRunLoop.currentRunLoop.runUntilDate( $.NSDate.dateWithTimeIntervalSinceNow( 0.05 ) )
		}
		if ( !authDone ) throw new Error( 'Timed out waiting for Speech Recognition authorization.' )
		status = authStatus
	}
	if ( status === 1 ) throw new Error( 'Speech Recognition permission was denied. Enable it in System Settings > Privacy & Security > Speech Recognition.' )
	if ( status === 2 ) throw new Error( 'Speech Recognition is restricted on this device.' )
	if ( status !== 3 ) throw new Error( 'Speech Recognition is not authorized (status ' + status + '). Grant permission in System Settings > Privacy & Security > Speech Recognition.' )
	var locale = localeId ? $.NSLocale.alloc.initWithLocaleIdentifier( localeId ) : $.NSLocale.currentLocale
	var recognizer = $.SFSpeechRecognizer.alloc.initWithLocale( locale )
	if ( isNil( recognizer ) ) throw new Error( 'Could not create a speech recognizer' + ( localeId ? ' for locale ' + localeId : '' ) + '.' )
	var available = true
	try { available = Boolean( recognizer.available ) } catch ( error ) {
		try { available = Boolean( recognizer.isAvailable() ) } catch ( inner ) {}
	}
	if ( !available ) throw new Error( 'Speech recognition is not available' + ( localeId ? ' for locale ' + localeId : '' ) + '.' )
	var url = $.NSURL.fileURLWithPath( input )
	if ( isNil( url ) ) throw new Error( 'Invalid audio or video file path: ' + input )
	var request = $.SFSpeechURLRecognitionRequest.alloc.initWithURL( url )
	request.shouldReportPartialResults = false
	try { request.taskHint = 1 } catch ( error ) {}
	if ( onDevice ) {
		var supportsOnDevice = false
		try { supportsOnDevice = Boolean( recognizer.supportsOnDeviceRecognition ) } catch ( error ) {}
		if ( !supportsOnDevice ) throw new Error( 'On-device speech recognition is not supported' + ( localeId ? ' for locale ' + localeId : '' ) + '.' )
		request.requiresOnDeviceRecognition = true
	}
	var done = false
	var finalResult = null
	var failure = null
	var task = recognizer.recognitionTaskWithRequestResultHandler( request, function( result, error ) {
		if ( !isNil( error ) ) {
			var message = null
			try { message = ObjC.unwrap( error.localizedDescription ) } catch ( e ) {}
			failure = message || 'Speech recognition failed.'
			done = true
			return
		}
		if ( isNil( result ) ) return
		var isFinal = false
		try { isFinal = Boolean( result.final ) } catch ( error ) {
			try { isFinal = Boolean( result.isFinal() ) } catch ( inner ) {}
		}
		var text = ''
		var confidenceTotal = 0
		var confidenceCount = 0
		try {
			var transcription = result.bestTranscription
			if ( !isNil( transcription ) ) {
				text = unwrap( transcription.formattedString ) || ''
				var segments = transcription.segments
				if ( !isNil( segments ) ) {
					for ( var i = 0; i < Number( segments.count ); i++ ) {
						var segment = segments.objectAtIndex( i )
						var confidence = Number( segment.confidence )
						if ( isFinite( confidence ) ) {
							confidenceTotal += confidence
							confidenceCount++
						}
					}
				}
			}
		} catch ( error ) {}
		finalResult = {
			text: text,
			confidence: confidenceCount ? confidenceTotal / confidenceCount : null,
			isFinal: isFinal
		}
		if ( isFinal ) done = true
	} )
	var deadline = Date.now() + 300000
	while ( !done && Date.now() < deadline ) {
		$.NSRunLoop.currentRunLoop.runUntilDate( $.NSDate.dateWithTimeIntervalSinceNow( 0.05 ) )
	}
	try { if ( !isNil( task ) ) task.cancel() } catch ( error ) {}
	if ( failure ) throw new Error( failure )
	if ( !done || !finalResult ) throw new Error( 'Speech recognition timed out.' )
	var usedLocale = localeId || null
	try {
		var identifier = unwrap( recognizer.locale.localeIdentifier )
		if ( identifier ) usedLocale = identifier
	} catch ( error ) {}
	return JSON.stringify( {
		text: finalResult.text,
		confidence: finalResult.confidence,
		language: usedLocale,
		onDevice: onDevice
	} )
}
`

const LOCALES_SCRIPT = `
ObjC.import('Foundation')
ObjC.import('Speech')
function unwrap( value ) {
	if ( !value ) return null
	try { return ObjC.unwrap( value ) } catch ( error ) { return String( value ) }
}
function run() {
	var locales = null
	try { locales = $.SFSpeechRecognizer.supportedLocales } catch ( error ) {}
	if ( !locales ) {
		try { locales = $.SFSpeechRecognizer.supportedLocales() } catch ( error ) {}
	}
	if ( !locales ) throw new Error( 'Could not read supported speech recognition locales.' )
	var collection = locales
	try { collection = locales.allObjects } catch ( error ) {}
	var result = []
	for ( var i = 0; i < Number( collection.count ); i++ ) {
		var locale = collection.objectAtIndex( i )
		var identifier = null
		try { identifier = unwrap( locale.localeIdentifier ) } catch ( error ) {}
		if ( identifier && result.indexOf( identifier ) === -1 ) result.push( identifier )
	}
	result.sort()
	return JSON.stringify( result )
}
`

const parseJxaError = ( stderr: string ): string => {

	const trimmed = stderr.trim()
	const match   = trimmed.match( /execution error:\s*(?:Error:\s*)+([\s\S]*?)(?:\s+\(-?\d+\))?$/ )
	return match?.[1]?.trim() || trimmed

}

/**
 * Parses the output of `say -v ?` into voice descriptors.
 *
 * @param   {string}  output - Raw `say -v ?` output.
 * @returns {Voice[]}        Parsed voices.
 */
export const parseVoices = ( output: string ): Voice[] => {

	const voices: Voice[] = []

	for ( const line of output.split( /\r?\n/ ) ) {

		const trimmed = line.trim()
		if ( !trimmed ) continue

		const hashIndex = trimmed.indexOf( '#' )
		const left      = ( hashIndex === -1 ? trimmed : trimmed.slice( 0, hashIndex ) ).trim()
		const sample    = hashIndex === -1 ? '' : trimmed.slice( hashIndex + 1 ).trim()
		if ( !left ) continue

		const match = left.match( /^(.*?)\s+([a-zA-Z]{2,3}[_-][A-Za-z0-9_-]+)$/ )
		if ( !match ) continue

		const name = match[1].trim()
		if ( !name ) continue

		voices.push( {
			name,
			locale : match[2],
			sample,
		} )

	}

	return voices

}

const validateLanguage = ( language?: string ): string | undefined => {

	if ( language === undefined ) return undefined
	const trimmed = language.trim()
	if ( !trimmed ) return undefined
	if ( !/^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/.test( trimmed ) )
		throw new Error( `Invalid language tag: ${language}. Use a BCP-47 identifier such as en-US or es-ES.` )
	return trimmed

}

const validateRate = ( rate?: number ): number | undefined => {

	if ( rate === undefined ) return undefined
	if ( typeof rate !== 'number' || !Number.isFinite( rate ) || rate <= 0 || rate > 1000 )
		throw new Error( 'Rate must be a number between 1 and 1000 words per minute.' )
	return Math.round( rate )

}

export class Speech {

	async #jxa<T>( script: string, args: string[] = [] ): Promise<T> {

		const result = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			script,
			'--',
			...args,
		], { maxBuffer: 1024 * 1024 * 10 } )

		if ( result.failed ) {

			const message = parseJxaError( result.stderr )
			if ( /not authorized|denied|restricted|permission/i.test( message ) )
				throw new Error( message )
			throw new Error( message || `Speech JXA script failed (exit ${result.code}).` )

		}

		const stdout = result.stdout.trim()
		if ( !stdout ) return undefined as T

		try {

			return JSON.parse( stdout ) as T

		}
		catch {

			return stdout as unknown as T

		}

	}

	/**
	 * Transcribes an audio or video file using the macOS Speech framework.
	 *
	 * @param   {string}                       file      - Audio or video file path.
	 * @param   {TranscribeOptions}            [options] - Language and on-device options.
	 * @returns {Promise<TranscriptionResult>}           Transcription result.
	 */
	async transcribe( file: string, options: TranscribeOptions = {} ): Promise<TranscriptionResult> {

		const trimmed = file?.trim()
		if ( !trimmed ) throw new Error( 'An audio or video file is required.' )

		const language = validateLanguage( options.language )
		const onDevice = Boolean( options.onDevice )
		const resolved = path.resolve( trimmed )

		const result = await this.#jxa<{
			text?       : unknown
			confidence? : unknown
			language?   : unknown
			onDevice?   : unknown
		}>( TRANSCRIBE_SCRIPT, [
			resolved,
			language || '',
			onDevice ? 'true' : 'false',
		] )

		const confidence = typeof result?.confidence === 'number' && Number.isFinite( result.confidence )
			? result.confidence
			: null

		return {
			path       : resolved,
			text       : typeof result?.text === 'string' ? result.text : '',
			confidence : confidence !== null ? Math.round( confidence * 10000 ) / 10000 : null,
			language   : typeof result?.language === 'string' ? result.language : language ?? null,
			onDevice   : typeof result?.onDevice === 'boolean' ? result.onDevice : onDevice,
		}

	}

	/**
	 * Lists the voices available to `say`.
	 *
	 * @returns {Promise<Voice[]>} Available system voices.
	 */
	async voices(): Promise<Voice[]> {

		const result = await run( 'say', [ '-v', '?' ] )

		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not list system voices.' )
		return parseVoices( result.stdout )

	}

	/**
	 * Speaks text through the macOS `say` command.
	 *
	 * @param   {string}               text      - Text to speak.
	 * @param   {SpeakOptions}         [options] - Voice and words-per-minute rate.
	 * @returns {Promise<SpeakResult>}           Speak result.
	 */
	async speak( text: string, options: SpeakOptions = {} ): Promise<SpeakResult> {

		const content = text?.trim()
		if ( !content ) throw new Error( 'Text to speak is required.' )

		const rate  = validateRate( options.rate )
		const voice = options.voice?.trim() ? options.voice.trim() : undefined

		const args: string[] = []
		if ( voice ) args.push( '-v', voice )
		if ( rate !== undefined ) args.push( '-r', String( rate ) )
		args.push( content )

		const result = await run( 'say', args )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not speak the provided text.' )

		return {
			text   : content,
			voice  : voice ?? null,
			rate   : rate ?? null,
			spoken : true,
		}

	}

	/**
	 * Lists locales supported by the macOS Speech framework.
	 *
	 * @returns {Promise<string[]>} BCP-47 locale identifiers.
	 */
	async locales(): Promise<string[]> {

		const result = await this.#jxa<unknown>( LOCALES_SCRIPT )
		if ( !Array.isArray( result ) )
			throw new Error( 'Could not read supported speech recognition locales.' )

		return result.filter( ( locale ): locale is string => typeof locale === 'string' )

	}

}
