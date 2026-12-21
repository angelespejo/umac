import { run } from '@umac-js/utils'
import path    from 'node:path'

export const VIDEO_PRESETS = [
	'PresetHighestQuality',
	'Preset640x480',
	'Preset960x540',
	'Preset1280x720',
	'Preset1920x1080',
	'Preset3840x2160',
	'PresetAppleM4V480pSD',
	'PresetAppleM4V720pHD',
	'PresetAppleM4V1080pHD',
	'PresetAppleM4VAppleTV',
	'PresetAppleM4VCellular',
	'PresetAppleM4ViPod',
	'PresetAppleM4VWiFi',
	'PresetAppleM4V480pAudio',
	'PresetAppleM4V720pAudio',
	'PresetAppleM4V1080pAudio',
	'PresetQuickTime',
	'PresetAppleM4A',
	'PresetHEVC1920x1080',
	'PresetHEVC3840x2160',
	'PresetHEVC1920x1080WithAlpha',
	'PresetHEVC3840x2160WithAlpha',
	'PresetHEVCHighestQuality',
	'PresetHEVCHighestQualityWithAlpha',
] as const

const PRESET_ALIASES: Record<string, string> = {
	'highest'         : 'PresetHighestQuality',
	'highest-quality' : 'PresetHighestQuality',
	'high-quality'    : 'PresetHighestQuality',
	'640x480'         : 'Preset640x480',
	'480p'            : 'Preset640x480',
	'960x540'         : 'Preset960x540',
	'540p'            : 'Preset960x540',
	'1280x720'        : 'Preset1280x720',
	'720p'            : 'Preset1280x720',
	'hd'              : 'Preset1280x720',
	'1920x1080'       : 'Preset1920x1080',
	'1080p'           : 'Preset1920x1080',
	'full-hd'         : 'Preset1920x1080',
	'3840x2160'       : 'Preset3840x2160',
	'4k'              : 'Preset3840x2160',
	'applem4v-480p'   : 'PresetAppleM4V480pSD',
	'applem4v-720p'   : 'PresetAppleM4V720pHD',
	'apple-m4v-720p'  : 'PresetAppleM4V720pHD',
	'applem4v-1080p'  : 'PresetAppleM4V1080pHD',
	'apple-m4v-1080p' : 'PresetAppleM4V1080pHD',
	'm4v-720p'        : 'PresetAppleM4V720pHD',
	'm4v-1080p'       : 'PresetAppleM4V1080pHD',
	'quicktime'       : 'PresetQuickTime',
	'apple-m4a'       : 'PresetAppleM4A',
	'audio-only'      : 'PresetAppleM4A',
	'hevc-1080p'      : 'PresetHEVC1920x1080',
	'hevc-4k'         : 'PresetHEVC3840x2160',
	'hevc-highest'    : 'PresetHEVCHighestQuality',
}

export type VideoInfo = {
	path       : string
	duration   : number | null
	width      : number | null
	height     : number | null
	fps        : number | null
	codecs     : string[]
	videoCodec : string | null
	audioCodec : string | null
	hasVideo   : boolean
	hasAudio   : boolean
	bitrate    : number | null
}

export type ConvertResult = {
	input  : string
	output : string
	preset : string
}

export type TrimOptions = {
	start    : number
	duration : number
	preset?  : string
}

export type TrimResult = {
	input    : string
	output   : string
	preset   : string
	start    : number
	duration : number
}

export type ThumbnailResult = {
	input  : string
	output : string
	time   : number
	width  : number
	height : number
}

export type FrameInfo = {
	index  : number
	time   : number
	path   : string
	width  : number
	height : number
}

export type FramesOptions = {
	count?    : number
	interval? : number
}

export type FramesResult = {
	input     : string
	outputDir : string
	count     : number
	frames    : FrameInfo[]
}

export type GifOptions = {
	fps?   : number
	width? : number
}

export type GifResult = {
	input  : string
	output : string
	fps    : number
	width  : number
	frames : number
	size   : {
		width  : number
		height : number
	} | null
}

const VIDEO_INFO_SCRIPT = `
ObjC.import('Foundation')
ObjC.import('AVFoundation')
ObjC.import('CoreMedia')
function unwrap( value ) {
	if ( !value ) return null
	try { return ObjC.unwrap( value ) } catch ( error ) { return String( value ) }
}
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() )
}
function fourCC( value ) {
	var num = Number( value ) >>> 0
	return String.fromCharCode( ( num >>> 24 ) & 255, ( num >>> 16 ) & 255, ( num >>> 8 ) & 255, num & 255 )
}
function codecName( fourcc ) {
	var map = {
		avc1: 'h264', avc3: 'h264', hvc1: 'hevc', hev1: 'hevc', mp4v: 'mpeg4',
		jpeg: 'mjpeg', apch: 'prores', apcn: 'prores', apcs: 'prores', apco: 'prores', ap4h: 'prores',
		mp4a: 'aac', aacl: 'aac', 'ac-3': 'ac3', 'ec-3': 'eac3', alac: 'alac',
		lpcm: 'pcm', sowt: 'pcm', twos: 'pcm', opus: 'opus'
	}
	return map[fourcc] || fourcc
}
function run( argv ) {
	var input = argv[0]
	var url = $.NSURL.fileURLWithPath( input )
	var AssetClass = $.NSClassFromString( 'AVURLAsset' )
	var asset = AssetClass.alloc.initWithURLOptions( url, $() )
	var duration = null
	try {
		var seconds = Number( $.CMTimeGetSeconds( asset.duration ) )
		if ( isFinite( seconds ) && seconds >= 0 ) duration = seconds
	} catch ( error ) {}
	var tracks = asset.tracks
	var video = null
	var audio = null
	var codecs = []
	for ( var i = 0; i < Number( tracks.count ); i++ ) {
		var track = tracks.objectAtIndex( i )
		var type = unwrap( track.mediaType )
		var descs = track.formatDescriptions
		var trackCodecs = []
		for ( var j = 0; j < Number( descs.count ); j++ ) {
			var desc = descs.objectAtIndex( j )
			var fcc = null
			try { fcc = fourCC( $.CMFormatDescriptionGetMediaSubType( desc ) ) } catch ( error ) {}
			if ( fcc ) {
				var name = codecName( fcc )
				if ( codecs.indexOf( name ) === -1 ) codecs.push( name )
				if ( trackCodecs.indexOf( name ) === -1 ) trackCodecs.push( name )
			}
		}
		var width = null
		var height = null
		try {
			var size = track.naturalSize
			if ( size && size.width !== undefined ) width = Math.round( Number( size.width ) )
			if ( size && size.height !== undefined ) height = Math.round( Number( size.height ) )
		} catch ( error ) {}
		try {
			var transform = track.preferredTransform
			if ( transform && Math.abs( Number( transform.a ) ) < 0.5 && ( Math.abs( Number( transform.b ) ) > 0.5 || Math.abs( Number( transform.c ) ) > 0.5 ) ) {
				var swap = width
				width = height
				height = swap
			}
		} catch ( error ) {}
		var fps = null
		try {
			var nominal = Number( track.nominalFrameRate )
			if ( isFinite( nominal ) && nominal > 0 ) fps = nominal
		} catch ( error ) {}
		if ( type === 'vide' ) video = { width: width, height: height, fps: fps, codec: trackCodecs[0] || null, codecs: trackCodecs }
		else if ( type === 'soun' ) audio = { codec: trackCodecs[0] || null, codecs: trackCodecs }
	}
	return JSON.stringify( {
		duration: duration,
		width: video ? video.width : null,
		height: video ? video.height : null,
		fps: video ? video.fps : null,
		videoCodec: video ? video.codec : null,
		audioCodec: audio ? audio.codec : null,
		codecs: codecs,
		hasVideo: Boolean( video ),
		hasAudio: Boolean( audio )
	} )
}
`

const THUMBNAIL_SCRIPT = `
ObjC.import('Foundation')
ObjC.import('AVFoundation')
ObjC.import('CoreMedia')
ObjC.import('AppKit')
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() )
}
function run( argv ) {
	var input = argv[0]
	var output = argv[1]
	var seconds = Number( argv[2] || '0' )
	if ( !isFinite( seconds ) || seconds < 0 ) throw new Error( 'Invalid thumbnail time: ' + argv[2] )
	var url = $.NSURL.fileURLWithPath( input )
	var AssetClass = $.NSClassFromString( 'AVURLAsset' )
	var GeneratorClass = $.NSClassFromString( 'AVAssetImageGenerator' )
	var asset = AssetClass.alloc.initWithURLOptions( url, $() )
	var generator = GeneratorClass.alloc.initWithAsset( asset )
	generator.appliesPreferredTrackTransform = true
	var time = $.CMTimeMakeWithSeconds( seconds, 600 )
	var actual = Ref()
	var error = Ref()
	var image = generator.copyCGImageAtTimeActualTimeError( time, actual, error )
	if ( isNil( image ) ) {
		var message = 'Could not generate thumbnail.'
		if ( error[0] ) {
			try { message = ObjC.unwrap( error[0].localizedDescription ) || message } catch ( e ) {}
		}
		throw new Error( message )
	}
	var rep = $.NSBitmapImageRep.alloc.initWithCGImage( image )
	if ( isNil( rep ) ) throw new Error( 'Could not create bitmap image.' )
	var ext = ( output.split( '.' ).pop() || 'jpg' ).toLowerCase()
	var data
	if ( ext === 'png' ) {
		data = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypePNG, $() )
	}
	else if ( ext === 'jpg' || ext === 'jpeg' ) {
		var props = $.NSDictionary.dictionaryWithObjectForKey( $.NSNumber.numberWithFloat( 0.9 ), $.NSImageCompressionFactor )
		data = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypeJPEG, props )
	}
	else throw new Error( 'Unsupported thumbnail format: ' + ext + '. Use .jpg, .jpeg or .png.' )
	if ( isNil( data ) ) throw new Error( 'Could not encode thumbnail.' )
	if ( !data.writeToFileAtomically( output, true ) ) throw new Error( 'Could not write thumbnail to ' + output )
	var actualTime = seconds
	try {
		var actualSeconds = Number( $.CMTimeGetSeconds( actual[0] ) )
		if ( isFinite( actualSeconds ) && actualSeconds >= 0 ) actualTime = actualSeconds
	} catch ( error ) {}
	return JSON.stringify( {
		input: input,
		output: output,
		time: actualTime,
		width: Number( rep.pixelsWide ),
		height: Number( rep.pixelsHigh )
	} )
}
`

const FRAMES_SCRIPT = `
ObjC.import('Foundation')
ObjC.import('AVFoundation')
ObjC.import('CoreMedia')
ObjC.import('AppKit')
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() )
}
function run( argv ) {
	var input = argv[0]
	var outputDir = argv[1]
	var options = JSON.parse( argv[2] || '{}' )
	var url = $.NSURL.fileURLWithPath( input )
	var AssetClass = $.NSClassFromString( 'AVURLAsset' )
	var GeneratorClass = $.NSClassFromString( 'AVAssetImageGenerator' )
	var asset = AssetClass.alloc.initWithURLOptions( url, $() )
	var duration = null
	try {
		var seconds = Number( $.CMTimeGetSeconds( asset.duration ) )
		if ( isFinite( seconds ) && seconds >= 0 ) duration = seconds
	} catch ( error ) {}
	if ( duration === null || !isFinite( duration ) || duration <= 0 ) throw new Error( 'Could not read video duration for ' + input )
	var times = []
	var interval = options.interval !== undefined && options.interval !== null ? Number( options.interval ) : null
	var count = options.count !== undefined && options.count !== null ? Number( options.count ) : null
	if ( interval !== null ) {
		if ( !isFinite( interval ) || interval <= 0 ) throw new Error( 'Interval must be a positive number of seconds.' )
		for ( var t = 0; t < duration; t += interval ) times.push( t )
		if ( !times.length ) times.push( 0 )
	}
	else {
		if ( count === null || !isFinite( count ) || count < 1 ) count = 10
		count = Math.floor( count )
		var step = duration / count
		for ( var i = 0; i < count; i++ ) times.push( Math.min( Math.max( 0, duration - 0.001 ), i * step ) )
	}
	var fm = $.NSFileManager.defaultManager
	if ( !fm.fileExistsAtPath( outputDir ) ) {
		var dirError = Ref()
		if ( !fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError( outputDir, true, $(), dirError ) ) {
			var dirMessage = 'Could not create output directory: ' + outputDir
			if ( dirError[0] ) {
				try { dirMessage = ObjC.unwrap( dirError[0].localizedDescription ) || dirMessage } catch ( e ) {}
			}
			throw new Error( dirMessage )
		}
	}
	var generator = GeneratorClass.alloc.initWithAsset( asset )
	generator.appliesPreferredTrackTransform = true
	var frames = []
	for ( var index = 0; index < times.length; index++ ) {
		var time = $.CMTimeMakeWithSeconds( times[index], 600 )
		var actual = Ref()
		var error = Ref()
		var image = generator.copyCGImageAtTimeActualTimeError( time, actual, error )
		if ( isNil( image ) ) {
			var message = 'Could not extract frame at ' + times[index] + 's.'
			if ( error[0] ) {
				try { message = ObjC.unwrap( error[0].localizedDescription ) || message } catch ( e ) {}
			}
			throw new Error( message )
		}
		var rep = $.NSBitmapImageRep.alloc.initWithCGImage( image )
		if ( isNil( rep ) ) throw new Error( 'Could not create bitmap for frame ' + ( index + 1 ) + '.' )
		var props = $.NSDictionary.dictionaryWithObjectForKey( $.NSNumber.numberWithFloat( 0.9 ), $.NSImageCompressionFactor )
		var data = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypeJPEG, props )
		if ( isNil( data ) ) throw new Error( 'Could not encode frame ' + ( index + 1 ) + '.' )
		var padded = String( index + 1 )
		while ( padded.length < 4 ) padded = '0' + padded
		var file = outputDir + '/frame-' + padded + '.jpg'
		if ( !data.writeToFileAtomically( file, true ) ) throw new Error( 'Could not write frame: ' + file )
		var actualTime = times[index]
		try {
			var actualSeconds = Number( $.CMTimeGetSeconds( actual[0] ) )
			if ( isFinite( actualSeconds ) && actualSeconds >= 0 ) actualTime = actualSeconds
		} catch ( e ) {}
		frames.push( {
			index: index + 1,
			time: actualTime,
			path: file,
			width: Number( rep.pixelsWide ),
			height: Number( rep.pixelsHigh )
		} )
	}
	return JSON.stringify( {
		input: input,
		outputDir: outputDir,
		count: frames.length,
		frames: frames
	} )
}
`

const GIF_SCRIPT = `
ObjC.import('Foundation')
ObjC.import('AVFoundation')
ObjC.import('CoreMedia')
ObjC.import('AppKit')
ObjC.import('ImageIO')
ObjC.import('CoreServices')
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() )
}
function cleanup( fm, directory ) {
	try { fm.removeItemAtPathError( directory, $() ) } catch ( error ) {}
}
function run( argv ) {
	var input = argv[0]
	var output = argv[1]
	var options = JSON.parse( argv[2] || '{}' )
	var fps = Number( options.fps ) || 10
	var width = Number( options.width ) || 480
	if ( !isFinite( fps ) || fps <= 0 ) fps = 10
	var url = $.NSURL.fileURLWithPath( input )
	var AssetClass = $.NSClassFromString( 'AVURLAsset' )
	var GeneratorClass = $.NSClassFromString( 'AVAssetImageGenerator' )
	var asset = AssetClass.alloc.initWithURLOptions( url, $() )
	var duration = null
	try {
		var seconds = Number( $.CMTimeGetSeconds( asset.duration ) )
		if ( isFinite( seconds ) && seconds >= 0 ) duration = seconds
	} catch ( error ) {}
	if ( duration === null || !isFinite( duration ) || duration <= 0 ) throw new Error( 'Could not read video duration for ' + input )
	var total = Math.max( 1, Math.round( duration * fps ) )
	if ( total > 600 ) total = 600
	var fm = $.NSFileManager.defaultManager
	var tmp = ObjC.unwrap( $.NSTemporaryDirectory() ) + 'umac-video-' + Date.now() + '-' + Math.floor( Math.random() * 100000 )
	var dirError = Ref()
	if ( !fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError( tmp, true, $(), dirError ) ) throw new Error( 'Could not create temporary directory for GIF frames.' )
	var generator = GeneratorClass.alloc.initWithAsset( asset )
	generator.appliesPreferredTrackTransform = true
	if ( width > 0 ) {
		try { generator.maximumSize = $.CGSizeMake( width, 0 ) } catch ( error ) {}
	}
	var framePaths = []
	var step = duration / total
	for ( var i = 0; i < total; i++ ) {
		var t = Math.min( duration > 0.001 ? duration - 0.001 : 0, i * step )
		var time = $.CMTimeMakeWithSeconds( t, 600 )
		var actual = Ref()
		var error = Ref()
		var image = generator.copyCGImageAtTimeActualTimeError( time, actual, error )
		if ( isNil( image ) ) {
			cleanup( fm, tmp )
			var message = 'Could not extract frame at ' + t + 's.'
			if ( error[0] ) {
				try { message = ObjC.unwrap( error[0].localizedDescription ) || message } catch ( e ) {}
			}
			throw new Error( message )
		}
		var rep = $.NSBitmapImageRep.alloc.initWithCGImage( image )
		if ( isNil( rep ) ) {
			cleanup( fm, tmp )
			throw new Error( 'Could not create bitmap for GIF frame ' + ( i + 1 ) + '.' )
		}
		var props = $.NSDictionary.dictionaryWithObjectForKey( $.NSNumber.numberWithFloat( 0.9 ), $.NSImageCompressionFactor )
		var data = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypeJPEG, props )
		if ( isNil( data ) ) {
			cleanup( fm, tmp )
			throw new Error( 'Could not encode GIF frame ' + ( i + 1 ) + '.' )
		}
		var framePath = tmp + '/frame-' + i + '.jpg'
		if ( !data.writeToFileAtomically( framePath, true ) ) {
			cleanup( fm, tmp )
			throw new Error( 'Could not write temporary frame: ' + framePath )
		}
		framePaths.push( framePath )
	}
	var destUrl = $.NSURL.fileURLWithPath( output )
	var gifType = 'com.compuserve.gif'
	try { if ( $.kUTTypeGIF ) gifType = $.kUTTypeGIF } catch ( error ) {}
	var dest = $.CGImageDestinationCreateWithURL( destUrl, gifType, framePaths.length, $() )
	if ( isNil( dest ) ) {
		cleanup( fm, tmp )
		throw new Error( 'Could not create GIF destination: ' + output )
	}
	for ( var j = 0; j < framePaths.length; j++ ) {
		var frameUrl = $.NSURL.fileURLWithPath( framePaths[j] )
		var source = $.CGImageSourceCreateWithURL( frameUrl, $() )
		if ( isNil( source ) ) continue
		var cg = $.CGImageSourceCreateImageAtIndex( source, 0, $() )
		if ( isNil( cg ) ) continue
		var frameProps = $.NSMutableDictionary.dictionary
		var gifProps = $.NSMutableDictionary.dictionary
		gifProps.setObjectForKey( $.NSNumber.numberWithDouble( 1 / fps ), 'DelayTime' )
		gifProps.setObjectForKey( $.NSNumber.numberWithInt( 0 ), 'LoopCount' )
		frameProps.setObjectForKey( gifProps, 'GIF' )
		$.CGImageDestinationAddImage( dest, cg, frameProps )
	}
	var finalized = $.CGImageDestinationFinalize( dest )
	cleanup( fm, tmp )
	if ( !finalized ) throw new Error( 'Could not finalize GIF: ' + output )
	var size = null
	try {
		var outSource = $.CGImageSourceCreateWithURL( destUrl, $() )
		var first = $.CGImageSourceCreateImageAtIndex( outSource, 0, $() )
		if ( !isNil( first ) ) size = {
			width: Number( $.CGImageGetWidth( first ) ),
			height: Number( $.CGImageGetHeight( first ) )
		}
	} catch ( error ) {}
	return JSON.stringify( {
		input: input,
		output: output,
		fps: fps,
		width: width,
		frames: framePaths.length,
		size: size
	} )
}
`

const parseJxaError = ( stderr: string ): string => {

	const trimmed = stderr.trim()
	const match   = trimmed.match( /execution error:\s*(?:Error:\s*)+([\s\S]*?)(?:\s+\(-?\d+\))?$/ )
	return match?.[1]?.trim() || trimmed

}

const isRecord = ( value: unknown ): value is Record<string, unknown> => Boolean( value ) && typeof value === 'object' && !Array.isArray( value )

const toNumber = ( value: unknown ): number | null => {

	if ( typeof value === 'number' ) return Number.isFinite( value ) ? value : null
	if ( typeof value === 'string' ) {

		const trimmed = value.trim()
		if ( !trimmed || trimmed === '(null)' ) return null
		const num = Number( trimmed )
		return Number.isFinite( num ) ? num : null

	}

	return null

}

const toStringArray = ( value: unknown ): string[] => {

	if ( Array.isArray( value ) ) return value.filter( ( item ): item is string => typeof item === 'string' && item.trim().length > 0 )
	if ( typeof value === 'string' && value.trim() ) return [ value.trim() ]
	return []

}

const normalizeCodec = ( codec: string ): string => {

	const lower                       = codec.trim().toLowerCase()
	const map: Record<string, string> = {
		'avc1'         : 'h264',
		'h.264'        : 'h264',
		'h264'         : 'h264',
		'hvc1'         : 'hevc',
		'hev1'         : 'hevc',
		'h.265'        : 'hevc',
		'hevc'         : 'hevc',
		'mp4v'         : 'mpeg4',
		'aac'          : 'aac',
		'mp4a'         : 'aac',
		'apple prores' : 'prores',
		'prores'       : 'prores',
		'alac'         : 'alac',
		'linear pcm'   : 'pcm',
	}
	return map[lower] || lower

}

/**
 * Resolves a preset name or alias to a valid `avconvert` preset.
 *
 * @param   {string} value - Preset name or alias.
 * @returns {string}       - Resolved `Preset...` name.
 */
export const resolvePreset = ( value: string ): string => {

	const normalized = value.trim().toLowerCase()
	if ( normalized in PRESET_ALIASES ) return PRESET_ALIASES[normalized]

	const stripped = normalized.startsWith( 'avassetexport' )
		? normalized.slice( 'avassetexport'.length )
		: normalized.startsWith( 'preset' )
			? normalized
			: `preset${normalized}`

	const direct = VIDEO_PRESETS.find( preset => preset.toLowerCase() === stripped )
		|| VIDEO_PRESETS.find( preset => preset.toLowerCase() === `preset${normalized}` )
		|| VIDEO_PRESETS.find( preset => preset.toLowerCase() === normalized )

	if ( direct ) return direct

	throw new Error( `Unknown video preset: ${value}. Valid presets: ${VIDEO_PRESETS.join( ', ' )}` )

}

const withSuffix = ( input: string, suffix: string, extension?: string ): string => {

	const ext  = path.extname( input )
	const base = path.basename( input, ext )
	return path.resolve( path.dirname( input ), `${base}${suffix}${extension ?? ( ext || '.mov' )}` )

}

const ensureInput = ( input?: string ): string => {

	const trimmed = input?.trim()
	if ( !trimmed ) throw new Error( 'An input video file is required.' )
	return path.resolve( trimmed )

}

const validateTime = ( value: number, label: string, allowZero = true ): number => {

	if ( typeof value !== 'number' || !Number.isFinite( value ) || value < 0 || ( !allowZero && value === 0 ) )
		throw new Error( `${label} must be a ${allowZero ? 'non-negative' : 'positive'} number of seconds.` )

	return value

}

const throwCommandError = ( result: { code : number
	stderr                                    : string
	stdout                                    : string }, context: string ): never => {

	if ( result.code === 127 )
		throw new Error( `${context}: required macOS tool was not found.` )

	const detail = ( result.stderr || result.stdout ).trim()
	throw new Error( detail || `${context} failed with exit code ${result.code}.` )

}

export class Video {

	async #jxa<T>( script: string, args: string[] ): Promise<T> {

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
			throw new Error( message || `Video JXA script failed (exit ${result.code}).` )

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
	 * Reads video metadata (duration, dimensions, fps and codecs) using
	 * `mdls` and AVFoundation via JXA.
	 *
	 * @param   {string}             input - Path to the video file.
	 * @returns {Promise<VideoInfo>}       Video metadata.
	 */
	async info( input: string ): Promise<VideoInfo> {

		const file = ensureInput( input )

		let mdlsData: Record<string, unknown> | null = null,
			mdlsError                                = '',
			jxaData: Record<string, unknown> | null  = null,
			jxaError                                 = ''
		const mdlsResult                             = await run( 'mdls', [
			'-json',
			'-name',
			'kMDItemDurationSeconds',
			'-name',
			'kMDItemPixelWidth',
			'-name',
			'kMDItemPixelHeight',
			'-name',
			'kMDItemCodecs',
			'-name',
			'kMDItemVideoBitRate',
			'-name',
			'kMDItemAudioBitRate',
			'-name',
			'kMDItemTotalBitRate',
			file,
		] )

		if ( mdlsResult.failed ) mdlsError = ( mdlsResult.stderr || mdlsResult.stdout ).trim()
		else {

			try {

				const parsed = JSON.parse( mdlsResult.stdout ) as unknown
				if ( isRecord( parsed ) ) mdlsData = parsed

			}
			catch {

				mdlsError = 'Could not parse mdls output.'

			}

		}

		try {

			const parsed = await this.#jxa<unknown>( VIDEO_INFO_SCRIPT, [ file ] )
			if ( isRecord( parsed ) ) jxaData = parsed

		}
		catch ( error ) {

			jxaError = error instanceof Error ? error.message : String( error )

		}

		if ( !mdlsData && !jxaData ) {

			const detail = [ mdlsError, jxaError ].filter( Boolean ).join( ' ' )
			throw new Error( `Could not read video information for ${file}.${detail ? ` ${detail}` : ''}` )

		}

		const mdlsDuration = mdlsData ? toNumber( mdlsData.kMDItemDurationSeconds ) : null
		const mdlsWidth    = mdlsData ? toNumber( mdlsData.kMDItemPixelWidth ) : null
		const mdlsHeight   = mdlsData ? toNumber( mdlsData.kMDItemPixelHeight ) : null

		const jxaCodecs  = jxaData ? toStringArray( jxaData.codecs ).map( normalizeCodec ) : []
		const mdlsCodecs = mdlsData ? toStringArray( mdlsData.kMDItemCodecs ).map( normalizeCodec ) : []
		const codecs     = jxaCodecs.length ? jxaCodecs : mdlsCodecs

		const videoCodec = jxaData && typeof jxaData.videoCodec === 'string' ? jxaData.videoCodec : codecs[0] ?? null
		const audioCodec = jxaData && typeof jxaData.audioCodec === 'string' ? jxaData.audioCodec : null

		const bitrate = mdlsData
			? toNumber( mdlsData.kMDItemVideoBitRate )
			?? toNumber( mdlsData.kMDItemTotalBitRate )
			?? toNumber( mdlsData.kMDItemAudioBitRate )
			: null

		const jxaWidth    = jxaData ? toNumber( jxaData.width ) : null
		const jxaHeight   = jxaData ? toNumber( jxaData.height ) : null
		const jxaDuration = jxaData ? toNumber( jxaData.duration ) : null

		return {
			path       : file,
			duration   : jxaDuration ?? mdlsDuration,
			width      : jxaWidth ?? mdlsWidth,
			height     : jxaHeight ?? mdlsHeight,
			fps        : jxaData ? toNumber( jxaData.fps ) : null,
			codecs,
			videoCodec : videoCodec ? normalizeCodec( videoCodec ) : null,
			audioCodec : audioCodec ? normalizeCodec( audioCodec ) : null,
			hasVideo   : jxaData ? Boolean( jxaData.hasVideo ) : ( jxaWidth !== null || mdlsWidth !== null ),
			hasAudio   : jxaData ? Boolean( jxaData.hasAudio ) : Boolean( audioCodec ),
			bitrate,
		}

	}

	/**
	 * Converts a video using `avconvert`.
	 *
	 * @param   {string}                 input    - Input video path.
	 * @param   {string}                 [output] - Output path.
	 * @param   {string}                 [preset] - Preset name or alias.
	 * @returns {Promise<ConvertResult>}          Conversion result.
	 */
	async convert( input: string, output?: string, preset = 'PresetHighestQuality' ): Promise<ConvertResult> {

		const source         = ensureInput( input )
		const destination    = output?.trim() ? path.resolve( output ) : withSuffix( source, '.converted' )
		const resolvedPreset = resolvePreset( preset )

		const result = await run( 'avconvert', [
			'--source',
			source,
			'--output',
			destination,
			'--preset',
			resolvedPreset,
			'--replace',
		] )

		if ( result.failed ) throwCommandError( result, 'Video conversion failed' )

		return {
			input  : source,
			output : destination,
			preset : resolvedPreset,
		}

	}

	/**
	 * Trims a video using `avconvert`'s `--start` and `--duration` options.
	 *
	 * @param   {string}              input   - Input video path.
	 * @param   {string | undefined}  output  - Output path.
	 * @param   {TrimOptions}         options - Start time, duration and preset.
	 * @returns {Promise<TrimResult>}         Trim result.
	 */
	async trim( input: string, output: string | undefined, options: TrimOptions ): Promise<TrimResult> {

		const source         = ensureInput( input )
		const destination    = output?.trim() ? path.resolve( output ) : withSuffix( source, '.trimmed' )
		const start          = validateTime( options.start, 'Start time' )
		const duration       = validateTime( options.duration, 'Duration', false )
		const resolvedPreset = resolvePreset( options.preset ?? 'PresetHighestQuality' )

		const result = await run( 'avconvert', [
			'--source',
			source,
			'--output',
			destination,
			'--preset',
			resolvedPreset,
			'--start',
			String( start ),
			'--duration',
			String( duration ),
			'--replace',
		] )

		if ( result.failed ) throwCommandError( result, 'Video trim failed' )

		return {
			input  : source,
			output : destination,
			preset : resolvedPreset,
			start,
			duration,
		}

	}

	/**
	 * Extracts a single thumbnail image with AVFoundation via JXA.
	 *
	 * @param   {string}                   input    - Input video path.
	 * @param   {string}                   [output] - Output image path (.jpg, .jpeg or .png).
	 * @param   {number}                   [time]   - Timestamp in seconds.
	 * @returns {Promise<ThumbnailResult>}          Thumbnail result.
	 */
	async thumbnail( input: string, output?: string, time = 0 ): Promise<ThumbnailResult> {

		const source      = ensureInput( input )
		const seconds     = validateTime( time, 'Thumbnail time' )
		const destination = output?.trim()
			? path.resolve( output )
			: path.resolve( path.dirname( source ), `${path.basename( source, path.extname( source ) )}-thumbnail.jpg` )
		const ext         = path.extname( destination ).toLowerCase()
		if ( ![
			'.jpg',
			'.jpeg',
			'.png',
		].includes( ext ) )
			throw new Error( 'Thumbnail output must end with .jpg, .jpeg or .png.' )

		return await this.#jxa<ThumbnailResult>( THUMBNAIL_SCRIPT, [
			source,
			destination,
			String( seconds ),
		] )

	}

	/**
	 * Extracts frames from a video into a directory using AVFoundation via JXA.
	 *
	 * @param   {string}                input     - Input video path.
	 * @param   {string}                outputDir - Directory for extracted JPEG frames.
	 * @param   {FramesOptions}         [options] - Number of frames or interval in seconds.
	 * @returns {Promise<FramesResult>}           Extracted frames.
	 */
	async frames( input: string, outputDir: string, options: FramesOptions = {} ): Promise<FramesResult> {

		const source = ensureInput( input )
		const dir    = outputDir?.trim()
		if ( !dir ) throw new Error( 'An output directory is required.' )

		if ( options.count !== undefined && options.interval !== undefined )
			throw new Error( 'Specify only one of count or interval.' )

		const payload: Record<string, number> = {}

		if ( options.interval !== undefined ) {

			if ( !Number.isFinite( options.interval ) || options.interval <= 0 )
				throw new Error( 'Interval must be a positive number of seconds.' )
			payload.interval = options.interval

		}
		else {

			const count = options.count ?? 10
			if ( !Number.isInteger( count ) || count < 1 )
				throw new Error( 'Frame count must be a positive integer.' )
			if ( count > 10000 ) throw new Error( 'Frame count is too large (maximum 10000).' )
			payload.count = count

		}

		return await this.#jxa<FramesResult>( FRAMES_SCRIPT, [
			source,
			path.resolve( dir ),
			JSON.stringify( payload ),
		] )

	}

	/**
	 * Creates an animated GIF from a video using AVFoundation and ImageIO via JXA.
	 *
	 * @param   {string}             input     - Input video path.
	 * @param   {string}             [output]  - Output GIF path.
	 * @param   {GifOptions}         [options] - Frames per second and maximum width.
	 * @returns {Promise<GifResult>}           GIF result.
	 */
	async gif( input: string, output?: string, options: GifOptions = {} ): Promise<GifResult> {

		const source = ensureInput( input )
		const fps    = options.fps ?? 10
		const width  = options.width ?? 480

		if ( !Number.isFinite( fps ) || fps <= 0 ) throw new Error( 'FPS must be a positive number.' )
		if ( fps > 120 ) throw new Error( 'FPS must be 120 or lower.' )
		if ( !Number.isInteger( width ) || width < 1 ) throw new Error( 'Width must be a positive integer.' )

		const destination = output?.trim()
			? path.resolve( output )
			: path.resolve( path.dirname( source ), `${path.basename( source, path.extname( source ) )}.gif` )

		return await this.#jxa<GifResult>( GIF_SCRIPT, [
			source,
			destination,
			JSON.stringify( {
				fps,
				width,
			} ),
		] )

	}

}
