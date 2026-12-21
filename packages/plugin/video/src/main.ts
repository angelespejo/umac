import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Video,
	type VideoInfo,
} from './core'

export const CMD = {
	INFO      : 'info',
	CONVERT   : 'convert',
	TRIM      : 'trim',
	THUMBNAIL : 'thumbnail',
	FRAMES    : 'frames',
	GIF       : 'gif',
} as const

const parseNumber = ( value: string | undefined, label: string ): number => {

	if ( value === undefined ) throw new Error( `${label} requires a value.` )
	const num = Number( value )
	if ( !Number.isFinite( num ) ) throw new Error( `Invalid ${label}: ${value}` )
	return num

}

const parseOptionalNumberFlag = (
	exists: boolean,
	value: string | undefined,
	label: string,
): number | undefined => {

	if ( !exists ) return undefined
	return parseNumber( value, label )

}

const formatInfo = ( info: VideoInfo ): string => {

	const lines = [
		`File: ${info.path}`,
		`Duration: ${info.duration !== null ? `${info.duration}s` : 'unknown'}`,
		`Dimensions: ${info.width !== null && info.height !== null ? `${info.width}x${info.height}` : 'unknown'}`,
		`FPS: ${info.fps !== null ? info.fps : 'unknown'}`,
		`Codecs: ${info.codecs.length ? info.codecs.join( ', ' ) : 'unknown'}`,
		`Video codec: ${info.videoCodec ?? 'none'}`,
		`Audio codec: ${info.audioCodec ?? 'none'}`,
	]
	if ( info.bitrate !== null ) lines.push( `Bitrate: ${info.bitrate}` )
	return lines.join( '\n' )

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.INFO,
				posicional : '<file>',
				desc       : 'Show video duration, dimensions, codecs and fps',
				examples   : [
					{
						value : '$0 info movie.mp4',
						desc  : 'Inspect a video file',
					},
					{
						value : '$0 info movie.mp4 --json',
						desc  : 'Inspect a video file and output JSON',
					},
				],
			},
			{
				value      : CMD.CONVERT,
				posicional : '<input> [output]',
				desc       : 'Convert a video with avconvert',
				flags      : [
					{
						value : '--preset <name>',
						desc  : 'avconvert preset or alias (default PresetHighestQuality)',
					},
				],
				examples : [
					{
						value : '$0 convert input.mov output.mp4 --preset 1280x720',
						desc  : 'Convert to 720p MP4',
					},
					{
						value : '$0 convert input.mov --preset PresetAppleM4V720pHD',
						desc  : 'Convert using the Apple M4V 720p preset',
					},
				],
			},
			{
				value      : CMD.TRIM,
				posicional : '<input> [output]',
				desc       : 'Trim a video with avconvert',
				flags      : [
					{
						value : '--start <seconds>',
						desc  : 'Start time in seconds',
					},
					{
						value : '--duration <seconds>',
						desc  : 'Duration in seconds',
					},
					{
						value : '--preset <name>',
						desc  : 'avconvert preset or alias (default PresetHighestQuality)',
					},
				],
				examples : [
					{
						value : '$0 trim input.mov clip.mov --start 5 --duration 10',
						desc  : 'Extract 10 seconds starting at 5 seconds',
					},
				],
			},
			{
				value      : CMD.THUMBNAIL,
				posicional : '<input> [output]',
				desc       : 'Extract a JPEG or PNG thumbnail with AVFoundation',
				flags      : [
					{
						value : '--time <seconds>',
						desc  : 'Timestamp in seconds (default 0)',
					},
				],
				examples : [
					{
						value : '$0 thumbnail input.mp4 thumb.png --time 2',
						desc  : 'Save a PNG thumbnail from 2 seconds',
					},
				],
			},
			{
				value      : CMD.FRAMES,
				posicional : '<input> <outputDir>',
				desc       : 'Extract frames from a video into a directory',
				flags      : [
					{
						value : '--count <n>',
						desc  : 'Number of frames to extract (default 10)',
					},
					{
						value : '--interval <s>',
						desc  : 'Extract one frame every N seconds',
					},
				],
				examples : [
					{
						value : '$0 frames input.mp4 ./frames --count 5',
						desc  : 'Extract 5 evenly spaced frames',
					},
					{
						value : '$0 frames input.mp4 ./frames --interval 2',
						desc  : 'Extract a frame every 2 seconds',
					},
				],
			},
			{
				value      : CMD.GIF,
				posicional : '<input> [output]',
				desc       : 'Create an animated GIF from a video',
				flags      : [
					{
						value : '--fps <n>',
						desc  : 'Frames per second (default 10)',
					},
					{
						value : '--width <px>',
						desc  : 'Maximum width in pixels (default 480)',
					},
				],
				examples : [
					{
						value : '$0 gif input.mp4 --fps 12 --width 640',
						desc  : 'Create a GIF at 12 fps and 640px wide',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const video = new Video()

		if ( argv.existsCmd( CMD.INFO ) ) {

			const values = argv.getCmdValues( CMD.INFO ) || []
			const input  = values[0]
			if ( !input ) throw new Error( 'An input video file is required.' )
			const result = await video.info( input )

			if ( io.json ) io.data( result )
			else io.out( formatInfo( result ) )
			return

		}

		if ( argv.existsCmd( CMD.CONVERT ) ) {

			const values = argv.getCmdValues( CMD.CONVERT ) || []
			const input  = values[0]
			const output = values[1]
			if ( !input ) throw new Error( 'An input video file is required.' )
			const preset = argv.getFlagValue( 'preset' ) || 'PresetHighestQuality'
			const result = await video.convert( input, output, preset )

			if ( io.json ) io.data( result )
			else io.success( `Video converted to ${result.output} (${result.preset})` )
			return

		}

		if ( argv.existsCmd( CMD.TRIM ) ) {

			const values = argv.getCmdValues( CMD.TRIM ) || []
			const input  = values[0]
			const output = values[1]
			if ( !input ) throw new Error( 'An input video file is required.' )
			const start    = parseNumber( argv.getFlagValue( 'start' ), '--start' )
			const duration = parseNumber( argv.getFlagValue( 'duration' ), '--duration' )
			const preset   = argv.getFlagValue( 'preset' )
			const result   = await video.trim( input, output, {
				start,
				duration,
				preset,
			} )

			if ( io.json ) io.data( result )
			else io.success( `Video trimmed to ${result.output} (${result.start}s + ${result.duration}s)` )
			return

		}

		if ( argv.existsCmd( CMD.THUMBNAIL ) ) {

			const values = argv.getCmdValues( CMD.THUMBNAIL ) || []
			const input  = values[0]
			const output = values[1]
			if ( !input ) throw new Error( 'An input video file is required.' )
			const time   = argv.existsFlag( 'time' )
				? parseNumber( argv.getFlagValue( 'time' ), '--time' )
				: 0
			const result = await video.thumbnail( input, output, time )

			if ( io.json ) io.data( result )
			else io.success( `Thumbnail saved to ${result.output} (${result.width}x${result.height})` )
			return

		}

		if ( argv.existsCmd( CMD.FRAMES ) ) {

			const values    = argv.getCmdValues( CMD.FRAMES ) || []
			const input     = values[0]
			const outputDir = values[1]
			if ( !input || !outputDir ) throw new Error( 'Input video and output directory are required.' )

			const count    = parseOptionalNumberFlag( argv.existsFlag( 'count' ), argv.getFlagValue( 'count' ), '--count' )
			const interval = parseOptionalNumberFlag( argv.existsFlag( 'interval' ), argv.getFlagValue( 'interval' ), '--interval' )
			const result   = await video.frames( input, outputDir, {
				count,
				interval,
			} )

			if ( io.json ) io.data( result )
			else io.success( `Extracted ${result.count} frame(s) to ${result.outputDir}` )
			return

		}

		if ( argv.existsCmd( CMD.GIF ) ) {

			const values = argv.getCmdValues( CMD.GIF ) || []
			const input  = values[0]
			const output = values[1]
			if ( !input ) throw new Error( 'An input video file is required.' )

			const fps    = argv.existsFlag( 'fps' )
				? parseNumber( argv.getFlagValue( 'fps' ), '--fps' )
				: 10
			const width  = argv.existsFlag( 'width' )
				? parseNumber( argv.getFlagValue( 'width' ), '--width' )
				: 480
			const result = await video.gif( input, output, {
				fps,
				width,
			} )

			if ( io.json ) io.data( result )
			else io.success( `GIF saved to ${result.output} (${result.frames} frames)` )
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
	Video,
	VIDEO_PRESETS,
	resolvePreset,
} from './core'

export type {
	ConvertResult,
	FrameInfo,
	FramesOptions,
	FramesResult,
	GifOptions,
	GifResult,
	ThumbnailResult,
	TrimOptions,
	TrimResult,
	VideoInfo,
} from './core'
