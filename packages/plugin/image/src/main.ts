import {
	Argv,
	bold,
	GLOBAL_BOOLEAN_FLAGS,
	getExtName,
	resolveInput,
	UmacCommand,
	validateHomeDir,
	writeOutput,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Image,
	MIN_MACOS_VERSION,
	OUTPUT_SUFFIX,
} from './core'
import {
	formatCompare,
	formatDetect,
	formatInfo,
	formatOcr,
	formatOcrBoxes,
	formatOcrLayout,
	formatOcrTables,
} from './format'
import { DETECT_TYPES } from './types'

import type {
	AnnotateOptions,
	Annotation,
	ConvertCrop,
	ConvertOptions,
	DetectOptions,
	DetectType,
	InfoOptions,
	OcrOptions,
} from './types'

export const CMD = {
	REMOVE_BG  : 'remove-bg',
	INFO       : 'info',
	OCR        : 'ocr',
	DETECT     : 'detect',
	COMPARE    : 'compare',
	CONVERT    : 'convert',
	BLUR_FACES : 'blur-faces',
	QR         : 'qr',
	ICON       : 'icon',
	ENHANCE    : 'enhance',
	ANNOTATE   : 'annotate',
} as const

const IMAGE_BOOLEAN_FLAGS = [
	'palette',
	'describe',
	'labels',
	'ocr',
	'faces',
	'humans',
	'animals',
	'barcodes',
	'saliency',
	'aesthetics',
	'all',
	'landmarks',
	'fast',
	'auto-language',
	'list-languages',
	'strip-metadata',
	'boxes',
	'layout',
	'tables',
]

const isValueToken = ( token: string | undefined ): token is string =>
	token !== undefined && token !== '--' && ( !token.startsWith( '-' ) || /^-\d/.test( token ) )

/**
 * Normalizes single-value flags to `--flag=value` so a value flag placed before
 * positional arguments does not greedily consume them.
 *
 * @param   {string[]} rawArgs  - Raw arguments.
 * @param   {string[]} booleans - Boolean flag names.
 * @returns {string[]}          Normalized arguments.
 */
const normalizeArgs = ( rawArgs: string[], booleans: string[] ): string[] => {

	const booleanSet           = new Set( booleans )
	const normalized: string[] = []

	for ( let i = 0; i < rawArgs.length; i++ ) {

		const token = rawArgs[i]

		if ( token === '--' ) {

			normalized.push( ...rawArgs.slice( i ) )
			break

		}

		if ( !token.startsWith( '-' ) || token === '-' || /^-\d/.test( token ) ) {

			normalized.push( token )
			continue

		}

		if ( token.startsWith( '--' ) ) {

			if ( token.includes( '=' ) || token.startsWith( '--no-' ) || booleanSet.has( token.slice( 2 ) ) ) {

				normalized.push( token )
				continue

			}

			const next = rawArgs[i + 1]
			if ( isValueToken( next ) ) {

				normalized.push( `${token}=${next}` )
				i++
				continue

			}

			normalized.push( token )
			continue

		}

		const body = token.slice( 1 )

		if ( body.includes( '=' ) ) {

			normalized.push( token )
			continue

		}

		if ( body.length === 1 ) {

			if ( booleanSet.has( body ) ) {

				normalized.push( token )
				continue

			}

			const next = rawArgs[i + 1]
			if ( isValueToken( next ) ) {

				normalized.push( `${token}=${next}` )
				i++
				continue

			}

		}

		normalized.push( token )

	}

	return normalized

}

/**
 * Re-parses arguments with the image plugin boolean flags.
 *
 * `--quality` is a boolean flag for `info`/`detect` (face quality) and a value
 * flag for `convert`.
 *
 * @param   {Argv} argv - Original parsed arguments.
 * @returns {Argv}      Arguments parsed with image boolean flags.
 */
const parseArgs = ( argv: Argv ): Argv => {

	const command  = Object.values( CMD ).find( value => argv.args.includes( value ) )
	const extras   = command === CMD.INFO || command === CMD.DETECT ? [ 'quality' ] : []
	const booleans = [
		...GLOBAL_BOOLEAN_FLAGS,
		...IMAGE_BOOLEAN_FLAGS,
		...extras,
	]

	return new Argv( normalizeArgs( argv.args, booleans ), booleans )

}

const getFlag = ( args: Argv, ...keys: string[] ): string | undefined => {

	for ( const key of keys ) {

		const value = args.value( key )
		if ( value !== undefined ) return value

	}
	return undefined

}

const parseNumber = (
	value: string | undefined,
	name: string,
): number | undefined => {

	if ( value === undefined ) return undefined
	const parsed = Number( value )

	if ( !Number.isFinite( parsed ) )
		throw new Error( `Invalid value for ${name}: ${value}` )

	return parsed

}

const parseInteger = (
	value: string | undefined,
	name: string,
): number | undefined => {

	if ( value === undefined ) return undefined
	const parsed = Number( value )

	if ( !Number.isInteger( parsed ) || parsed < 1 )
		throw new Error( `Invalid value for ${name}: ${value}. Expected a positive integer.` )

	return parsed

}

const parseList = ( value: string | undefined ): string[] | undefined => {

	if ( value === undefined ) return undefined
	const values = value.split( ',' ).map( item => item.trim() ).filter( Boolean )

	return values.length ? values : undefined

}

const parsePair = (
	value: string,
	name: string,
): {
	width  : number
	height : number
} => {

	const match  = value.match( /^(\d+)[xX](\d+)$/ )
	const width  = match ? Number( match[1] ) : NaN
	const height = match ? Number( match[2] ) : NaN

	if ( !Number.isInteger( width ) || !Number.isInteger( height ) || width < 1 || height < 1 )
		throw new Error( `Invalid value for ${name}: ${value}. Expected <width>x<height>.` )

	return {
		width,
		height,
	}

}

const parseOffset = ( value: string ): {
	x : number
	y : number
} => {

	const match = value.match( /^(-?\d+),(-?\d+)$/ )
	const x     = match ? Number( match[1] ) : NaN
	const y     = match ? Number( match[2] ) : NaN

	if ( !Number.isInteger( x ) || !Number.isInteger( y ) )
		throw new Error( `Invalid crop offset: ${value}. Expected <x>,<y>.` )

	return {
		x,
		y,
	}

}

const buildOcrOptions = ( args: Argv ): OcrOptions => {

	const options: OcrOptions = {}
	const lang                = parseList( getFlag( args, 'lang', 'l' ) )
	const customWords         = parseList( args.value( 'custom-words' ) )
	const minHeight           = parseNumber( args.value( 'min-height' ), '--min-height' )

	if ( lang ) options.lang = lang
	if ( args.existsFlag( 'fast' ) ) options.fast = true
	if ( args.existsFlag( 'correction' ) && args.value( 'correction' ) === 'false' ) options.correction = false
	if ( customWords ) options.customWords = customWords
	if ( minHeight !== undefined ) options.minHeight = minHeight
	if ( args.existsFlag( 'auto-language' ) ) options.autoLanguage = true
	if ( args.existsFlag( 'layout' ) ) options.layout = true
	if ( args.existsFlag( 'tables' ) ) options.tables = true

	return options

}

const buildFaceOptions = ( args: Argv ): DetectOptions => {

	const options: DetectOptions = {}
	if ( args.existsFlag( 'landmarks' ) ) options.landmarks = true
	if ( args.existsFlag( 'quality' ) ) options.quality = true

	return options

}

const withPipedInputs = async <T>(
	inputs: string[],
	fn: ( paths: string[] ) => Promise<T>,
): Promise<T> => {

	const resolved = await Promise.all( inputs.map( ( input, index ) => resolveInput( input, {
		ext  : 'png',
		name : `stdin-image-${index}`,
	} ) ) )
	try {

		return await fn( resolved.map( item => item.path ) )

	}
	finally {

		await Promise.all( resolved.map( item => item.cleanup() ) )

	}

}

const parseAnnotations = ( args: Argv ): Annotation[] => {

	const annotations: Annotation[] = []
	const color                     = args.value( 'color' )
	const rects                     = args.values( 'rect' ) ?? []
	for ( const rect of rects ) {

		const parts = rect.split( ',' ).map( Number )
		if ( parts.length !== 4 || parts.some( value => !Number.isFinite( value ) ) )
			throw new Error( `Invalid --rect value "${rect}". Use x,y,width,height.` )
		annotations.push( {
			type   : 'rect',
			x      : parts[0],
			y      : parts[1],
			width  : parts[2],
			height : parts[3],
			...( color ? { color } : {} ),
		} )

	}
	const texts = args.values( 'text' ) ?? []
	for ( const raw of texts ) {

		const match = raw.match( /^(-?\d+),(-?\d+):(.*)$/ )
		if ( !match ) throw new Error( `Invalid --text value "${raw}". Use x,y:text.` )
		annotations.push( {
			type : 'text',
			x    : Number( match[1] ),
			y    : Number( match[2] ),
			text : match[3],
			...( color ? { color } : {} ),
		} )

	}
	const arrows = args.values( 'arrow' ) ?? []
	for ( const raw of arrows ) {

		const parts = raw.split( ',' ).map( Number )
		if ( parts.length !== 4 || parts.some( value => !Number.isFinite( value ) ) )
			throw new Error( `Invalid --arrow value "${raw}". Use x1,y1,x2,y2.` )
		annotations.push( {
			type : 'arrow',
			x1   : parts[0],
			y1   : parts[1],
			x2   : parts[2],
			y2   : parts[3],
			...( color ? { color } : {} ),
		} )

	}
	return annotations

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.REMOVE_BG,
				posicional : 'input [output]',
				desc       : `Remove the background of an image and save it as a transparent PNG (macOS ${MIN_MACOS_VERSION}+)`,
				flags      : [
					{
						value : '-o, --output <path>',
						desc  : `Output PNG path. Defaults to <name>${OUTPUT_SUFFIX}.png next to the input image`,
					},
				],
				examples : [
					{
						value : '$0 remove-bg image.jpg',
						desc  : `Save as image${OUTPUT_SUFFIX}.png next to the original`,
					},
					{
						value : '$0 remove-bg image.jpg result.png',
						desc  : 'Save to a custom path',
					},
					{
						value : '$0 remove-bg image.jpg -o result.png',
						desc  : 'Save to a custom path using the output flag',
					},
				],
			},
			{
				value      : CMD.INFO,
				posicional : 'input',
				desc       : 'Show image metadata and optional native analysis sections',
				flags      : [
					{
						value : '--describe',
						desc  : 'Include a native description summary (labels, text, detections, colors, aesthetics)',
					},
					{
						value : '--palette',
						desc  : 'Include dominant colors',
					},
					{
						value : '-n, --colors <count>',
						desc  : 'Number of palette colors (default 5)',
					},
					{
						value : '--labels',
						desc  : 'Include image classification labels',
					},
					{
						value : '--top <count>',
						desc  : 'Maximum number of labels (default 10)',
					},
					{
						value : '--min-confidence <0-1>',
						desc  : 'Minimum confidence for labels (default 0.01)',
					},
					{
						value : '--ocr',
						desc  : 'Include extracted text',
					},
					{
						value : '-l, --lang <codes>',
						desc  : 'OCR languages, comma-separated (e.g. es-ES,en-US)',
					},
					{
						value : '--fast',
						desc  : 'Use fast OCR',
					},
					{
						value : '--no-correction',
						desc  : 'Disable OCR language correction',
					},
					{
						value : '--custom-words <words>',
						desc  : 'OCR custom words, comma-separated',
					},
					{
						value : '--min-height <0-1>',
						desc  : 'Minimum OCR text height relative to image height',
					},
					{
						value : '--auto-language',
						desc  : 'Automatic OCR language detection (macOS 13+)',
					},
					{
						value : '--faces',
						desc  : 'Include face detections',
					},
					{
						value : '--landmarks',
						desc  : 'Include facial landmark regions (with --faces)',
					},
					{
						value : '--quality',
						desc  : 'Include face capture quality (with --faces)',
					},
					{
						value : '--humans',
						desc  : 'Include human detections',
					},
					{
						value : '--animals',
						desc  : 'Include animal detections',
					},
					{
						value : '--barcodes',
						desc  : 'Include barcode and QR detections',
					},
					{
						value : '--saliency',
						desc  : 'Include salient regions',
					},
					{
						value : '--aesthetics',
						desc  : 'Include aesthetics score (macOS 15+)',
					},
					{
						value : '--all',
						desc  : 'Include all available analysis sections',
					},
				],
				examples : [
					{
						value : '$0 info image.jpg',
						desc  : 'Show image metadata',
					},
					{
						value : '$0 info image.jpg --describe',
						desc  : 'Describe the image using native macOS frameworks',
					},
					{
						value : '$0 info image.jpg --palette --colors 6',
						desc  : 'Show the six dominant colors',
					},
					{
						value : '$0 info screenshot.png --ocr --labels --json',
						desc  : 'Extract text and labels as JSON',
					},
					{
						value : '$0 info image.jpg --all',
						desc  : 'Show all available analysis sections',
					},
				],
			},
			{
				value      : CMD.OCR,
				posicional : 'input [output]',
				desc       : 'Extract all readable text from an image using Vision OCR',
				flags      : [
					{
						value : '-l, --lang <codes>',
						desc  : 'Recognition languages, comma-separated (e.g. es-ES,en-US)',
					},
					{
						value : '--fast',
						desc  : 'Prefer speed over accuracy',
					},
					{
						value : '--no-correction',
						desc  : 'Disable language correction',
					},
					{
						value : '--custom-words <words>',
						desc  : 'Custom words, comma-separated',
					},
					{
						value : '--min-height <0-1>',
						desc  : 'Minimum text height relative to the image height',
					},
					{
						value : '--auto-language',
						desc  : 'Automatic language detection (macOS 13+)',
					},
					{
						value : '--list-languages',
						desc  : 'List supported OCR languages and exit',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Write result to a .txt or .json file (use - for stdout)',
					},
					{
						value : '--boxes',
						desc  : 'Include bounding boxes in text output',
					},
					{
						value : '--layout',
						desc  : 'Group OCR lines by rows and columns',
					},
					{
						value : '--tables',
						desc  : 'Extract tables from OCR layout',
					},
				],
				examples : [
					{
						value : '$0 ocr screenshot.png',
						desc  : 'Print extracted text',
					},
					{
						value : '$0 ocr document.png --lang es-ES,en-US --json',
						desc  : 'Extract Spanish and English text as JSON',
					},
					{
						value : '$0 ocr image.jpg result.txt',
						desc  : 'Write extracted text to a file',
					},
					{
						value : '$0 ocr --list-languages',
						desc  : 'List supported recognition languages',
					},
				],
			},
			{
				value      : CMD.DETECT,
				posicional : 'type input',
				desc       : 'Run native Vision detectors (faces, humans, animals, barcodes, saliency, document, pose)',
				flags      : [
					{
						value : '--landmarks',
						desc  : 'Include facial landmark regions (for faces)',
					},
					{
						value : '--quality',
						desc  : 'Include face capture quality (for faces)',
					},
				],
				examples : [
					{
						value : '$0 detect faces photo.jpg',
						desc  : 'Detect faces',
					},
					{
						value : `$0 detect ${DETECT_TYPES.slice( 0, 3 ).join( ',' )} photo.jpg --json`,
						desc  : 'Run several detectors and output JSON',
					},
					{
						value : '$0 detect barcodes qr.png',
						desc  : 'Decode QR codes and barcodes',
					},
					{
						value : '$0 detect all image.png',
						desc  : 'Run all available detectors',
					},
				],
			},
			{
				value      : CMD.COMPARE,
				posicional : 'imageA imageB [more...]',
				desc       : 'Compare images using Vision feature prints',
				flags      : [
					{
						value : '--diff <path>',
						desc  : 'Write a visual diff image for the first two images',
					},
				],
				examples : [
					{
						value : '$0 compare photo1.jpg photo2.jpg',
						desc  : 'Compare two images',
					},
					{
						value : '$0 compare a.png b.png --diff diff.png',
						desc  : 'Compare and save a visual diff image',
					},
				],
			},
			{
				value      : CMD.CONVERT,
				posicional : 'input [output]',
				desc       : 'Convert and transform an image (format, resize, crop, rotate, flip, pad, strip metadata)',
				flags      : [
					{
						value : '-f, --format <format>',
						desc  : 'Output format (png, jpeg, heic, tiff, gif, bmp, avif, jp2)',
					},
					{
						value : '--quality <1-100>',
						desc  : 'Quality for lossy formats',
					},
					{
						value : '-w, --width <px>',
						desc  : 'Output width in pixels',
					},
					{
						value : '--height <px>',
						desc  : 'Output height in pixels',
					},
					{
						value : '--max <px>',
						desc  : 'Maximum longest side in pixels',
					},
					{
						value : '--fit <mode>',
						desc  : 'Resize fit mode with width and height: contain (default), cover, stretch',
					},
					{
						value : '-c, --crop <WxH>',
						desc  : 'Crop size in pixels, centered by default',
					},
					{
						value : '--crop-offset <X,Y>',
						desc  : 'Crop offset from the top-left corner',
					},
					{
						value : '-r, --rotate <deg>',
						desc  : 'Rotate clockwise in degrees',
					},
					{
						value : '--flip <direction>',
						desc  : 'Flip horizontally or vertically',
					},
					{
						value : '--pad <WxH>',
						desc  : 'Pad canvas to a width and height',
					},
					{
						value : '--background <hex>',
						desc  : 'Padding background color (default #ffffff)',
					},
					{
						value : '--strip-metadata',
						desc  : 'Remove EXIF, GPS and other metadata',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output image path',
					},
				],
				examples : [
					{
						value : '$0 convert image.png result.jpg --format jpeg --quality 85',
						desc  : 'Convert PNG to JPEG',
					},
					{
						value : '$0 convert image.jpg --width 800',
						desc  : 'Resize preserving aspect ratio',
					},
					{
						value : '$0 convert image.jpg --width 800 --height 600 --fit cover',
						desc  : 'Fill an 800x600 frame cropping overflow',
					},
					{
						value : '$0 convert image.jpg --crop 400x300 --crop-offset 20,40',
						desc  : 'Crop a region from the top-left offset',
					},
					{
						value : '$0 convert image.jpg --strip-metadata result.jpg',
						desc  : 'Convert and strip metadata',
					},
				],
			},
			{
				value      : CMD.BLUR_FACES,
				posicional : 'input [output]',
				desc       : 'Detect faces and pixelate or blur them for privacy',
				flags      : [
					{
						value : '--style <style>',
						desc  : 'pixelate (default) or blur',
					},
					{
						value : '--strength <n>',
						desc  : 'Pixel size for pixelate (default 16) or blur radius (default 24)',
					},
					{
						value : '--margin <0-1>',
						desc  : 'Extra margin around each face (default 0.15)',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output image path. Defaults to <name>-blurred.<ext>',
					},
				],
				examples : [
					{
						value : '$0 blur-faces photo.jpg',
						desc  : 'Pixelate faces and save as photo-blurred.jpg',
					},
					{
						value : '$0 blur-faces photo.jpg result.png --style blur --strength 30',
						desc  : 'Blur faces into a PNG',
					},
				],
			},
			{
				value      : CMD.QR,
				posicional : 'text [output]',
				desc       : 'Generate a QR code image using CoreImage',
				flags      : [
					{
						value : '--size <px>',
						desc  : 'Output size in pixels (default 512)',
					},
					{
						value : '--margin <modules>',
						desc  : 'Quiet zone margin in modules (default 4)',
					},
					{
						value : '--error-correction <L|M|Q|H>',
						desc  : 'Error correction level (default M)',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output image path. Defaults to qr.png',
					},
				],
				examples : [
					{
						value : '$0 qr "https://example.com"',
						desc  : 'Generate qr.png in the current directory',
					},
					{
						value : '$0 qr "hello" code.png --size 1024 --error-correction H',
						desc  : 'Generate a large high-correction QR code',
					},
				],
			},
			{
				value      : CMD.ICON,
				posicional : 'input [output]',
				desc       : 'Create a macOS .icns icon from an image',
				flags      : [
					{
						value : '-o, --output <path>',
						desc  : 'Output .icns path. Defaults to <name>.icns',
					},
				],
				examples : [
					{
						value : '$0 icon artwork.png',
						desc  : 'Create artwork.icns next to the image',
					},
					{
						value : '$0 icon artwork.png AppIcon.icns',
						desc  : 'Create an icon at a custom path',
					},
				],
			},
			{
				value      : CMD.ENHANCE,
				posicional : 'input [output]',
				desc       : 'Upscale, denoise and sharpen an image with CoreImage',
				flags      : [
					{
						value : '--scale <factor>',
						desc  : 'Upscale factor (default 2, max 8)',
					},
					{
						value : '--denoise <0-1>',
						desc  : 'Noise reduction strength (0 disables)',
					},
					{
						value : '--sharpen <0-5>',
						desc  : 'Unsharp mask radius (0 disables)',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output image path',
					},
				],
				examples : [
					{
						value : '$0 enhance photo.jpg --scale 2 --denoise 0.02',
						desc  : 'Upscale and denoise an image',
					},
				],
			},
			{
				value      : CMD.ANNOTATE,
				posicional : 'input [output]',
				desc       : 'Draw rectangles, arrows and text on an image',
				flags      : [
					{
						value : '--rect <x,y,w,h>',
						desc  : 'Draw a rectangle (repeatable)',
					},
					{
						value : '--text <x,y:text>',
						desc  : 'Draw text at a position (repeatable)',
					},
					{
						value : '--arrow <x1,y1,x2,y2>',
						desc  : 'Draw an arrow (repeatable)',
					},
					{
						value : '--color <hex>',
						desc  : 'Default annotation color (default #ff3b30)',
					},
					{
						value : '--font-size <px>',
						desc  : 'Default text font size',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output image path',
					},
				],
				examples : [
					{
						value : '$0 annotate photo.jpg --rect 10,10,200,120 --text "10,150:Hello"',
						desc  : 'Draw a rectangle and text label',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io,
	} ) => {

		const args  = parseArgs( argv )
		const image = new Image()

		// 1. REMOVE-BG
		if ( args.existsCmd( CMD.REMOVE_BG ) ) {

			const values = args.getCmdValues( CMD.REMOVE_BG ) || []
			const input  = values[0]

			if ( !input )
				throw new Error( `Please specify an input image. Example: umac image ${CMD.REMOVE_BG} image.jpg` )

			const output = getFlag( args, 'output', 'o' ) || values[1]
			const result = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.removeBackground( inputPath, output ),
			)

			if ( io.json ) io.data( result )
			else io.success( `Background removed: ${bold( result.output )}` )

			return

		}

		// 2. INFO
		if ( args.existsCmd( CMD.INFO ) ) {

			const values = args.getCmdValues( CMD.INFO ) || []
			const input  = values[0]

			if ( !input )
				throw new Error( `Please specify an input image. Example: umac image ${CMD.INFO} image.jpg` )

			const colorCount    = parseInteger( getFlag( args, 'colors', 'n' ), '--colors' )
			const top           = parseInteger( args.value( 'top' ), '--top' )
			const minConfidence = parseNumber( args.value( 'min-confidence' ), '--min-confidence' )
			const ocrOptions    = buildOcrOptions( args )
			const faceOptions   = buildFaceOptions( args )
			const all           = args.existsFlag( 'all' )
			const hasPalette    = args.existsFlag( 'palette' )
			const hasLabels     = args.existsFlag( 'labels' )
			const hasOcr        = args.existsFlag( 'ocr' )
			const hasFaces      = args.existsFlag( 'faces' )

			const options: InfoOptions = {}

			if ( hasPalette || ( all && colorCount !== undefined ) )
				options.palette = colorCount !== undefined ? { colors: colorCount } : true
			if ( hasLabels || ( all && ( top !== undefined || minConfidence !== undefined ) ) )
				options.labels = {
					top,
					minConfidence,
				}
			if ( hasOcr || ( all && Object.keys( ocrOptions ).length ) ) options.ocr = ocrOptions
			if ( hasFaces || ( all && Object.keys( faceOptions ).length ) ) options.faces = faceOptions

			if ( args.existsFlag( 'describe' ) ) options.describe = {
				topLabels : top,
				minConfidence,
				colors    : colorCount,
				ocr       : ocrOptions,
				faces     : faceOptions,
			}
			if ( args.existsFlag( 'humans' ) ) options.humans = true
			if ( args.existsFlag( 'animals' ) ) options.animals = true
			if ( args.existsFlag( 'barcodes' ) ) options.barcodes = true
			if ( args.existsFlag( 'saliency' ) ) options.saliency = true
			if ( args.existsFlag( 'aesthetics' ) ) options.aesthetics = true
			if ( all ) options.all = true

			const result = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.info( inputPath, options ),
			)

			if ( io.json ) io.data( result )
			else io.out( formatInfo( result ) )

			return

		}

		// 3. OCR
		if ( args.existsCmd( CMD.OCR ) ) {

			if ( args.existsFlag( 'list-languages' ) ) {

				const languages = await image.listOcrLanguages( args.existsFlag( 'fast' ) )
				if ( io.json ) io.data( languages )
				else io.out( languages.join( '\n' ) )
				return

			}

			const values = args.getCmdValues( CMD.OCR ) || []
			const input  = values[0]

			if ( !input )
				throw new Error( `Please specify an input image. Example: umac image ${CMD.OCR} image.jpg` )

			const output = getFlag( args, 'output', 'o' ) || values[1]
			const result = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.ocr( inputPath, buildOcrOptions( args ) ),
			)

			if ( args.existsFlag( 'boxes' ) || args.existsFlag( 'layout' ) || args.existsFlag( 'tables' ) ) {

				const text = args.existsFlag( 'tables' ) && result.tables?.length
					? formatOcrTables( result )
					: args.existsFlag( 'layout' )
						? formatOcrLayout( result )
						: formatOcrBoxes( result )
				if ( output ) await writeOutput( output, text )
				else if ( io.json ) io.data( result )
				else io.out( text )
				return

			}

			if ( output ) {

				const resolved = output === '-' ? '-' : validateHomeDir( output )
				const ext      = output === '-' ? '.txt' : getExtName( resolved ).toLowerCase()

				if ( ext && ext !== '.txt' && ext !== '.json' )
					throw new Error( `OCR output file must have a .txt or .json extension: ${output}` )

				if ( !ext ) {

					const filePath = `${resolved}.txt`
					await writeOutput( filePath, result.text )
					if ( io.json ) io.data( result )
					else io.success( `Text written: ${bold( filePath )}` )
					return

				}

				const content = ext === '.json' ? JSON.stringify( result, null, 2 ) : result.text
				await writeOutput( resolved, content )
				if ( io.json ) io.data( result )
				else if ( output !== '-' ) io.success( `Text written: ${bold( resolved )}` )
				return

			}

			if ( io.json ) io.data( result )
			else io.out( formatOcr( result ) )

			return

		}

		// 4. DETECT
		if ( args.existsCmd( CMD.DETECT ) ) {

			const values   = args.getCmdValues( CMD.DETECT ) || []
			const typeSpec = values[0]
			const input    = values[1]

			if ( !typeSpec || !input )
				throw new Error( `Please specify a detection type and input image. Example: umac image ${CMD.DETECT} faces image.jpg` )

			const types  = typeSpec === 'all'
				? 'all' as const
				: typeSpec.split( ',' ).map( value => value.trim() ).filter( Boolean ) as DetectType[]
			const result = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.detect( inputPath, types, buildFaceOptions( args ) ),
			)

			if ( io.json ) io.data( result )
			else io.out( formatDetect( result ) )

			return

		}

		// 5. COMPARE
		if ( args.existsCmd( CMD.COMPARE ) ) {

			const values = args.getCmdValues( CMD.COMPARE ) || []

			if ( values.length < 2 )
				throw new Error( `Please specify at least two images. Example: umac image ${CMD.COMPARE} a.jpg b.jpg` )

			const diff   = args.value( 'diff' )
			const result = await withPipedInputs( values, async paths =>
				await image.compare( paths, diff ? { diff } : {} ),
			)

			if ( io.json ) io.data( result )
			else io.out( formatCompare( result ) )

			return

		}

		// 6. CONVERT
		if ( args.existsCmd( CMD.CONVERT ) ) {

			const values = args.getCmdValues( CMD.CONVERT ) || []
			const input  = values[0]

			if ( !input )
				throw new Error( `Please specify an input image. Example: umac image ${CMD.CONVERT} image.jpg` )

			const output                  = getFlag( args, 'output', 'o' ) || values[1]
			const options: ConvertOptions = {}
			const format                  = getFlag( args, 'format', 'f' )
			const quality                 = parseNumber( args.value( 'quality' ), '--quality' )
			const width                   = parseInteger( getFlag( args, 'width', 'w' ), '--width' )
			const height                  = parseInteger( args.value( 'height' ), '--height' )
			const max                     = parseInteger( args.value( 'max' ), '--max' )
			const fit                     = args.value( 'fit' )
			const crop                    = getFlag( args, 'crop', 'c' )
			const cropOffset              = args.value( 'crop-offset' )
			const rotate                  = parseNumber( getFlag( args, 'rotate', 'r' ), '--rotate' )
			const flip                    = args.value( 'flip' )
			const pad                     = args.value( 'pad' )
			const background              = args.value( 'background' )

			if ( format ) options.format = format
			if ( quality !== undefined ) options.quality = quality
			if ( width !== undefined ) options.width = width
			if ( height !== undefined ) options.height = height
			if ( max !== undefined ) options.max = max
			if ( fit ) options.fit = fit as ConvertOptions['fit']
			if ( rotate !== undefined ) options.rotate = rotate
			if ( flip ) options.flip = flip as ConvertOptions['flip']
			if ( pad ) options.pad = parsePair( pad, '--pad' )
			if ( background ) options.background = background
			if ( args.existsFlag( 'strip-metadata' ) ) options.stripMetadata = true

			if ( crop ) {

				const parsed: ConvertCrop = parsePair( crop, '--crop' )
				if ( cropOffset ) {

					const offset = parseOffset( cropOffset )
					if ( offset.x < 0 || offset.y < 0 )
						throw new Error( 'Crop offset values must be non-negative.' )
					parsed.x = offset.x
					parsed.y = offset.y

				}
				options.crop = parsed

			}
			else if ( cropOffset ) {

				throw new Error( '--crop-offset requires --crop.' )

			}

			const result = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.convert( inputPath, output, options ),
			)

			if ( io.json ) io.data( result )
			else io.success( `Image converted: ${bold( result.output )} (${result.width}x${result.height} ${result.format})` )

			return

		}

		// 7. BLUR-FACES
		if ( args.existsCmd( CMD.BLUR_FACES ) ) {

			const values = args.getCmdValues( CMD.BLUR_FACES ) || []
			const input  = values[0]

			if ( !input )
				throw new Error( `Please specify an input image. Example: umac image ${CMD.BLUR_FACES} image.jpg` )

			const output   = getFlag( args, 'output', 'o' ) || values[1]
			const style    = args.value( 'style' )
			const strength = parseNumber( args.value( 'strength' ), '--strength' )
			const margin   = parseNumber( args.value( 'margin' ), '--margin' )
			const result   = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.blurFaces( inputPath, output, {
					style : style as 'pixelate' | 'blur' | undefined,
					strength,
					margin,
				} ),
			)

			if ( io.json ) io.data( result )
			else if ( result.faces === 0 ) io.success( `No faces detected. Image saved: ${bold( result.output )}` )
			else io.success( `Blurred ${result.faces} face(s): ${bold( result.output )}` )

			return

		}

		// 8. QR
		if ( args.existsCmd( CMD.QR ) ) {

			const values = args.getCmdValues( CMD.QR ) || []
			const text   = values[0]

			if ( !text )
				throw new Error( `Please specify the text or URL to encode. Example: umac image ${CMD.QR} "https://example.com"` )

			const output     = getFlag( args, 'output', 'o' ) || values[1]
			const size       = parseInteger( args.value( 'size' ), '--size' )
			const margin     = parseInteger( args.value( 'margin' ), '--margin' )
			const errorLevel = args.value( 'error-correction' )
			const result     = await image.qr( text, output, {
				size,
				margin,
				errorCorrection : errorLevel as 'L' | 'M' | 'Q' | 'H' | undefined,
			} )

			if ( io.json ) io.data( result )
			else io.success( `QR code saved: ${bold( result.output )} (${result.size}x${result.size}, ${result.errorCorrection})` )

			return

		}

		// 9. ICON
		if ( args.existsCmd( CMD.ICON ) ) {

			const values = args.getCmdValues( CMD.ICON ) || []
			const input  = values[0]

			if ( !input )
				throw new Error( `Please specify an input image. Example: umac image ${CMD.ICON} artwork.png` )

			const output = getFlag( args, 'output', 'o' ) || values[1]
			const result = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.icon( inputPath, output ),
			)

			if ( io.json ) io.data( result )
			else io.success( `Icon created: ${bold( result.output )}` )

			return

		}

		// 10. ENHANCE
		if ( args.existsCmd( CMD.ENHANCE ) ) {

			const values = args.getCmdValues( CMD.ENHANCE ) || []
			const input  = values[0]
			if ( !input ) throw new Error( 'Please specify an input image.' )
			const output  = getFlag( args, 'output', 'o' ) || values[1]
			const scale   = parseNumber( args.value( 'scale' ), '--scale' )
			const denoise = parseNumber( args.value( 'denoise' ), '--denoise' )
			const sharpen = parseNumber( args.value( 'sharpen' ), '--sharpen' )
			const result  = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.enhance( inputPath, output, {
					scale,
					denoise,
					sharpen,
				} ),
			)
			if ( io.json ) io.data( result )
			else io.success( `Enhanced image: ${bold( result.output )} (${result.width}x${result.height})` )
			return

		}

		// 11. ANNOTATE
		if ( args.existsCmd( CMD.ANNOTATE ) ) {

			const values = args.getCmdValues( CMD.ANNOTATE ) || []
			const input  = values[0]
			if ( !input ) throw new Error( 'Please specify an input image.' )
			const options: AnnotateOptions = {
				color       : args.value( 'color' ),
				fontSize    : parseNumber( args.value( 'font-size' ), '--font-size' ),
				annotations : parseAnnotations( args ),
			}
			const output                   = getFlag( args, 'output', 'o' ) || values[1]
			const result                   = await withPipedInputs( [ input ], async ( [ inputPath ] ) =>
				await image.annotate( inputPath, options, output ),
			)
			if ( io.json ) io.data( result )
			else io.success( `Annotated image: ${bold( result.output )} (${result.count} annotation(s))` )
			return

		}

	},
} )

export default cli

export {
	cli,
	Image,
	MIN_MACOS_VERSION,
	OUTPUT_SUFFIX,
}

export type * from './types'
