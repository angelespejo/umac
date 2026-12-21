import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Speech,
	type TranscriptionResult,
	type Voice,
} from './core'

export const CMD = {
	TRANSCRIBE : 'transcribe',
	VOICES     : 'voices',
	SPEAK      : 'speak',
	LOCALES    : 'locales',
} as const

const parseRate = ( value: string | undefined ): number | undefined => {

	if ( value === undefined ) return undefined
	const num = Number( value )
	if ( !Number.isFinite( num ) ) throw new Error( `Invalid rate: ${value}` )
	return num

}

const formatTranscription = ( result: TranscriptionResult ): string => {

	const lines = [
		`Transcript: ${result.text || '(empty)'}`,
		`Language: ${result.language ?? 'auto'}`,
		`Confidence: ${result.confidence !== null ? result.confidence : 'unknown'}`,
		`On device: ${result.onDevice ? 'yes' : 'no'}`,
	]
	return lines.join( '\n' )

}

const formatVoices = ( voices: Voice[] ): string => {

	if ( !voices.length ) return 'No voices found.'
	return voices.map( voice => `${voice.name} (${voice.locale})${voice.sample ? ` - ${voice.sample}` : ''}` ).join( '\n' )

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.TRANSCRIBE,
				posicional : '<file>',
				desc       : 'Transcribe an audio or video file with the Speech framework',
				flags      : [
					{
						value : '--language <bcp47>',
						desc  : 'Recognition language tag, for example en-US or es-ES',
					},
					{
						value : '--on-device',
						desc  : 'Require on-device speech recognition',
					},
				],
				examples : [
					{
						value : '$0 transcribe recording.m4a --language en-US',
						desc  : 'Transcribe a recording in English',
					},
					{
						value : '$0 transcribe recording.wav --on-device --json',
						desc  : 'Transcribe on device and output JSON',
					},
				],
			},
			{
				value    : CMD.VOICES,
				desc     : 'List available speech synthesis voices',
				examples : [
					{
						value : '$0 voices',
						desc  : 'List system voices',
					},
					{
						value : '$0 voices --json',
						desc  : 'List system voices as JSON',
					},
				],
			},
			{
				value      : CMD.SPEAK,
				posicional : '<text>',
				desc       : 'Speak text using the say command',
				flags      : [
					{
						value : '--voice <name>',
						desc  : 'Voice name from "voices"',
					},
					{
						value : '--rate <wpm>',
						desc  : 'Speech rate in words per minute',
					},
				],
				examples : [
					{
						value : '$0 speak "Hello from umac"',
						desc  : 'Speak a message',
					},
					{
						value : '$0 speak "Hola" --voice Monica --rate 180',
						desc  : 'Speak with a specific voice and rate',
					},
				],
			},
			{
				value    : CMD.LOCALES,
				desc     : 'List locales supported by the Speech framework',
				examples : [
					{
						value : '$0 locales --json',
						desc  : 'List supported speech recognition locales as JSON',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const speech = new Speech()

		if ( argv.existsCmd( CMD.TRANSCRIBE ) ) {

			const values = argv.getCmdValues( CMD.TRANSCRIBE ) || []
			const file   = values[0]
			if ( !file ) throw new Error( 'An audio or video file is required.' )

			const language = argv.getFlagValue( 'language' )
			const onDevice = argv.existsFlag( 'on-device' )
			const result   = await speech.transcribe( file, {
				language,
				onDevice,
			} )

			if ( io.json ) io.data( result )
			else io.out( formatTranscription( result ) )
			return

		}

		if ( argv.existsCmd( CMD.VOICES ) ) {

			const result = await speech.voices()
			if ( io.json ) io.data( result )
			else io.out( formatVoices( result ) )
			return

		}

		if ( argv.existsCmd( CMD.SPEAK ) ) {

			const values = argv.getCmdValues( CMD.SPEAK ) || []
			const text   = values.join( ' ' ).trim()
			if ( !text ) throw new Error( 'Text to speak is required.' )

			const voice  = argv.getFlagValue( 'voice' )
			const rate   = argv.existsFlag( 'rate' )
				? parseRate( argv.getFlagValue( 'rate' ) )
				: undefined
			const result = await speech.speak( text, {
				voice,
				rate,
			} )

			if ( io.json ) io.data( result )
			else io.success( `Spoke ${result.text.length} character(s)${result.voice ? ` with voice ${result.voice}` : ''}` )
			return

		}

		if ( argv.existsCmd( CMD.LOCALES ) ) {

			const result = await speech.locales()
			if ( io.json ) io.data( result )
			else io.out( result.join( '\n' ) )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
}

export {
	parseVoices,
	Speech,
} from './core'

export type {
	SpeakOptions,
	SpeakResult,
	TranscribeOptions,
	TranscriptionResult,
	Voice,
} from './core'
