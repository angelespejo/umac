import {
	Argv,
	bold,
	ensureDir,
	GLOBAL_BOOLEAN_FLAGS,
	getDirName,
	getExtName,
	resolveInput,
	UmacCommand,
	validateHomeDir,
	writeFile,
} from '@umac-js/utils'
import { rmSync }  from 'node:fs'
import { dirname } from 'node:path'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Pdf } from './core'
import {
	formatExtract,
	formatInfo,
	formatMetadata,
	formatOptimize,
	formatOutline,
	formatSearch,
	formatSplit,
	formatText,
} from './format'

import type {
	PdfEncryptOptions,
	PdfFromImagesOptions,
	PdfMetadataFields,
	PdfOptimizeOptions,
	PdfSearchOptions,
	PdfSplitOptions,
	PdfTextOptions,
	PdfWatermarkOptions,
	PdfWatermarkPosition,
} from './types'

export const CMD = {
	INFO        : 'info',
	TEXT        : 'text',
	SEARCH      : 'search',
	OUTLINE     : 'outline',
	METADATA    : 'metadata',
	MERGE       : 'merge',
	SPLIT       : 'split',
	EXTRACT     : 'extract',
	ROTATE      : 'rotate',
	FROM_IMAGES : 'from-images',
	OPTIMIZE    : 'optimize',
	WATERMARK   : 'watermark',
	ENCRYPT     : 'encrypt',
	DECRYPT     : 'decrypt',
} as const

const PDF_BOOLEAN_FLAGS = [
	'ocr',
	'ocr-all',
	'each',
	'screen',
	'jpeg',
	'burn-annotations',
	'tile',
	'case-sensitive',
	'allow-print',
	'allow-copy',
	'allow-modify',
	'allow-annotate',
	'allow-form-fill',
]

const isValueToken = ( token: string | undefined ): token is string =>
	token !== undefined && token !== '--' && ( !token.startsWith( '-' ) || /^-\d/.test( token ) )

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

const parseArgs = ( argv: Argv ): Argv => {

	const booleans = [ ...GLOBAL_BOOLEAN_FLAGS, ...PDF_BOOLEAN_FLAGS ]

	return new Argv( normalizeArgs( argv.args, booleans ), booleans )

}

const getFlag = ( args: Argv, ...keys: string[] ): string | undefined => {

	for ( const key of keys ) {

		const value = args.value( key )
		if ( value !== undefined ) return value

	}

	return undefined

}

const getBooleanFlag = (
	args: Argv,
	key: string,
	defaultValue: boolean,
): boolean => {

	if ( !args.existsFlag( key ) ) return defaultValue
	return args.value( key ) !== 'false'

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

const parsePositiveInteger = (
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

const parseOptionalString = (
	args: Argv,
	key: string,
): string | null | undefined => {

	if ( !args.existsFlag( key ) ) return undefined
	const value = args.value( key )
	if ( value === undefined ) throw new Error( `--${key} requires a value.` )
	const trimmed = value.trim()
	return trimmed.length ? trimmed : null

}

const parseOptionalKeywords = ( args: Argv ): string[] | null | undefined => {

	if ( !args.existsFlag( 'keywords' ) ) return undefined
	const value = args.value( 'keywords' )
	if ( value === undefined ) throw new Error( '--keywords requires a value.' )
	const trimmed = value.trim()
	if ( !trimmed ) return null
	return trimmed.split( ',' ).map( item => item.trim() ).filter( Boolean )

}

const buildPermissions = ( args: Argv ): number | undefined => {

	const flags   = [
		'allow-print',
		'allow-copy',
		'allow-modify',
		'allow-annotate',
		'allow-form-fill',
	]
	const present = flags.filter( key => args.existsFlag( key ) )
	if ( !present.length ) return undefined

	let permissions = 0
	const enabled   = ( key: string ) => args.existsFlag( key ) && args.value( key ) !== 'false'

	if ( enabled( 'allow-print' ) ) permissions |= ( 1 << 0 ) | ( 1 << 1 )
	if ( enabled( 'allow-copy' ) ) permissions |= 1 << 4
	if ( enabled( 'allow-modify' ) ) permissions |= 1 << 2
	if ( enabled( 'allow-annotate' ) ) permissions |= 1 << 6
	if ( enabled( 'allow-form-fill' ) ) permissions |= 1 << 7

	return permissions

}

const requireInput = ( input: string | undefined, command: string ): string => {

	if ( !input )
		throw new Error( `Please specify an input PDF. Example: umac pdf ${command} document.pdf` )
	return input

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
				posicional : 'input',
				desc       : 'Show PDF metadata, page sizes, encryption state and permissions',
				flags      : [
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 info document.pdf',
						desc  : 'Show PDF information and metadata',
					},
					{
						value : '$0 info document.pdf --json',
						desc  : 'Show PDF information as JSON',
					},
				],
			},
			{
				value      : CMD.TEXT,
				posicional : 'input',
				desc       : 'Extract text from a PDF, optionally using Vision OCR for scanned pages',
				flags      : [
					{
						value : '--pages <pages>',
						desc  : 'Page selection, 1-based ranges like 1-3,5',
					},
					{
						value : '--ocr',
						desc  : 'Run Vision OCR on pages without selectable text',
					},
					{
						value : '--ocr-all',
						desc  : 'Force Vision OCR on all selected pages',
					},
					{
						value : '-l, --lang <codes>',
						desc  : 'OCR languages, comma-separated (e.g. en-US,es-ES)',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Write extracted text to a .txt or .json file',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 text document.pdf',
						desc  : 'Print all selectable text',
					},
					{
						value : '$0 text scan.pdf --ocr --lang en-US',
						desc  : 'Extract text from a scanned PDF using OCR',
					},
					{
						value : '$0 text document.pdf --pages 1-2 --json',
						desc  : 'Extract pages 1-2 as JSON',
					},
				],
			},
			{
				value      : CMD.SEARCH,
				posicional : 'input query',
				desc       : 'Search for text in a PDF and report match bounds',
				flags      : [
					{
						value : '--pages <pages>',
						desc  : 'Limit search to a page selection, 1-based ranges like 1-3,5',
					},
					{
						value : '--case-sensitive',
						desc  : 'Use case-sensitive search',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 search document.pdf "invoice"',
						desc  : 'Find a word in a PDF',
					},
					{
						value : '$0 search document.pdf "total" --pages 2-4 --json',
						desc  : 'Search selected pages and output JSON',
					},
				],
			},
			{
				value      : CMD.OUTLINE,
				posicional : 'input',
				desc       : 'Show the PDF outline or bookmarks',
				flags      : [
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 outline book.pdf',
						desc  : 'Show PDF bookmarks',
					},
					{
						value : '$0 outline book.pdf --json',
						desc  : 'Show bookmarks as JSON',
					},
				],
			},
			{
				value      : CMD.METADATA,
				posicional : 'input',
				desc       : 'Read or update PDF metadata (title, author, subject, keywords, creator, producer)',
				flags      : [
					{
						value : '--title <text>',
						desc  : 'Set document title (empty string removes it)',
					},
					{
						value : '--author <text>',
						desc  : 'Set document author',
					},
					{
						value : '--subject <text>',
						desc  : 'Set document subject',
					},
					{
						value : '--keywords <list>',
						desc  : 'Set comma-separated keywords',
					},
					{
						value : '--creator <text>',
						desc  : 'Set creator application name',
					},
					{
						value : '--producer <text>',
						desc  : 'Set producer name',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <name>-metadata.pdf',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 metadata document.pdf',
						desc  : 'Show current metadata',
					},
					{
						value : '$0 metadata document.pdf --title "Report" --author "Angelo"',
						desc  : 'Update metadata and save as document-metadata.pdf',
					},
					{
						value : '$0 metadata document.pdf --keywords "pdf,report" -o report.pdf',
						desc  : 'Update keywords and save to a custom path',
					},
				],
			},
			{
				value      : CMD.MERGE,
				posicional : 'inputs...',
				desc       : 'Merge multiple PDF files into one',
				flags      : [
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <first-name>-merged.pdf',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted input PDFs',
					},
				],
				examples : [
					{
						value : '$0 merge a.pdf b.pdf c.pdf',
						desc  : 'Merge PDFs into a-merged.pdf',
					},
					{
						value : '$0 merge a.pdf b.pdf -o combined.pdf',
						desc  : 'Merge PDFs into a custom path',
					},
				],
			},
			{
				value      : CMD.SPLIT,
				posicional : 'input',
				desc       : 'Split a PDF into pages or extract selected pages',
				flags      : [
					{
						value : '--pages <pages>',
						desc  : 'Page selection, 1-based ranges like 1-3,5',
					},
					{
						value : '--each',
						desc  : 'Write one PDF per selected page',
					},
					{
						value : '--chunk <pages>',
						desc  : 'Write PDFs with groups of N pages',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF (single file) or output directory',
					},
					{
						value : '--output-dir <dir>',
						desc  : 'Alias for --output when splitting into multiple files',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 split document.pdf',
						desc  : 'Split into one PDF per page in document-split/',
					},
					{
						value : '$0 split document.pdf --pages 1-3 -o excerpt.pdf',
						desc  : 'Extract pages 1-3 into one PDF',
					},
					{
						value : '$0 split document.pdf --chunk 2 --output-dir parts',
						desc  : 'Split into PDFs with two pages each',
					},
				],
			},
			{
				value      : CMD.EXTRACT,
				posicional : 'input [output]',
				desc       : 'Render PDF pages to PNG or JPEG images',
				flags      : [
					{
						value : '-f, --format <png|jpeg>',
						desc  : 'Image format (default png)',
					},
					{
						value : '--dpi <n>',
						desc  : 'Render resolution in DPI (default 150)',
					},
					{
						value : '--quality <1-100>',
						desc  : 'JPEG quality (default 90)',
					},
					{
						value : '--background <hex>',
						desc  : 'Background color for composited images (e.g. #ffffff)',
					},
					{
						value : '--pages <pages>',
						desc  : 'Page selection, 1-based ranges like 1-3,5',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output image file or directory',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 extract document.pdf',
						desc  : 'Render all pages to PNG next to the PDF',
					},
					{
						value : '$0 extract document.pdf --pages 1-2 --format jpeg --dpi 200',
						desc  : 'Render pages 1-2 as JPEG at 200 DPI',
					},
					{
						value : '$0 extract document.pdf -o cover.png --pages 1',
						desc  : 'Render page 1 to a specific file',
					},
				],
			},
			{
				value      : CMD.ROTATE,
				posicional : 'input [degrees]',
				desc       : 'Rotate PDF pages by a multiple of 90 degrees',
				flags      : [
					{
						value : '--degrees <deg>',
						desc  : 'Rotation in degrees, multiple of 90 (clockwise)',
					},
					{
						value : '--pages <pages>',
						desc  : 'Page selection, 1-based ranges like 1-3,5',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <name>-rotated.pdf',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 rotate document.pdf 90',
						desc  : 'Rotate all pages 90 degrees clockwise',
					},
					{
						value : '$0 rotate document.pdf --degrees 180 --pages 2 -o fixed.pdf',
						desc  : 'Rotate page 2 by 180 degrees',
					},
				],
			},
			{
				value      : CMD.FROM_IMAGES,
				posicional : 'images...',
				desc       : 'Create a PDF from one or more images',
				flags      : [
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <first-name>-images.pdf',
					},
					{
						value : '--page-size <fit|a4|letter>',
						desc  : 'Page size mode (default fit)',
					},
					{
						value : '--margin <pt>',
						desc  : 'Page margin in points (default 0)',
					},
					{
						value : '--background <hex>',
						desc  : 'Page background color (default #ffffff)',
					},
				],
				examples : [
					{
						value : '$0 from-images page1.png page2.png',
						desc  : 'Create a PDF from images',
					},
					{
						value : '$0 from-images scan.jpg --page-size a4 --margin 36 -o scan.pdf',
						desc  : 'Fit an image on an A4 page with margins',
					},
				],
			},
			{
				value      : CMD.OPTIMIZE,
				posicional : 'input',
				desc       : 'Optimize a PDF with PDFKit image options (macOS 13.4+)',
				flags      : [
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <name>-optimized.pdf',
					},
					{
						value : '--screen',
						desc  : 'Optimize images for screen resolution (default on)',
					},
					{
						value : '--no-screen',
						desc  : 'Disable screen image optimization',
					},
					{
						value : '--jpeg',
						desc  : 'Save images as JPEG (default on)',
					},
					{
						value : '--no-jpeg',
						desc  : 'Disable JPEG image encoding',
					},
					{
						value : '--burn-annotations',
						desc  : 'Render annotations into page content (macOS 13+)',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 optimize document.pdf',
						desc  : 'Optimize images and save as document-optimized.pdf',
					},
					{
						value : '$0 optimize document.pdf --burn-annotations --json',
						desc  : 'Burn annotations into the page and output JSON sizes',
					},
				],
			},
			{
				value      : CMD.WATERMARK,
				posicional : 'input [text]',
				desc       : 'Add a text or image watermark to PDF pages',
				flags      : [
					{
						value : '--text <text>',
						desc  : 'Watermark text (or pass as second positional argument)',
					},
					{
						value : '--image <path>',
						desc  : 'Use an image as the watermark instead of text',
					},
					{
						value : '--opacity <0-1>',
						desc  : 'Watermark opacity (default 0.2 text, 0.3 image)',
					},
					{
						value : '--position <position>',
						desc  : 'center, top-left, top-right, bottom-left, bottom-right or tile',
					},
					{
						value : '--rotation <deg>',
						desc  : 'Watermark rotation in degrees clockwise',
					},
					{
						value : '--font-size <pt>',
						desc  : 'Text watermark font size (default 48)',
					},
					{
						value : '--color <hex>',
						desc  : 'Text watermark color (default #000000)',
					},
					{
						value : '--tile',
						desc  : 'Repeat the watermark across the page',
					},
					{
						value : '--pages <pages>',
						desc  : 'Page selection, 1-based ranges like 1-3,5',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <name>-watermarked.pdf',
					},
					{
						value : '--password <password>',
						desc  : 'Password for encrypted PDFs',
					},
				],
				examples : [
					{
						value : '$0 watermark document.pdf "CONFIDENTIAL"',
						desc  : 'Add a centered text watermark',
					},
					{
						value : '$0 watermark document.pdf "DRAFT" --rotation 45 --opacity 0.3',
						desc  : 'Add a rotated translucent watermark',
					},
					{
						value : '$0 watermark document.pdf --image logo.png --position tile',
						desc  : 'Tile an image watermark across pages',
					},
				],
			},
			{
				value      : CMD.ENCRYPT,
				posicional : 'input',
				desc       : 'Encrypt a PDF with passwords and optional permissions',
				flags      : [
					{
						value : '--user-password <password>',
						desc  : 'Password required to open the PDF',
					},
					{
						value : '--owner-password <password>',
						desc  : 'Owner password with full permissions (defaults to user password)',
					},
					{
						value : '--allow-print',
						desc  : 'Allow printing',
					},
					{
						value : '--allow-copy',
						desc  : 'Allow copying text and images',
					},
					{
						value : '--allow-modify',
						desc  : 'Allow modifying document contents',
					},
					{
						value : '--allow-annotate',
						desc  : 'Allow adding annotations and comments',
					},
					{
						value : '--allow-form-fill',
						desc  : 'Allow filling form fields',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <name>-encrypted.pdf',
					},
					{
						value : '--password <password>',
						desc  : 'Password for an already encrypted input PDF',
					},
				],
				examples : [
					{
						value : '$0 encrypt document.pdf --user-password secret --owner-password owner',
						desc  : 'Encrypt with user and owner passwords',
					},
					{
						value : '$0 encrypt document.pdf --user-password secret --allow-print --allow-copy',
						desc  : 'Encrypt and allow only printing and copying',
					},
				],
			},
			{
				value      : CMD.DECRYPT,
				posicional : 'input',
				desc       : 'Remove password encryption from a PDF',
				flags      : [
					{
						value : '--password <password>',
						desc  : 'Password to unlock the input PDF',
					},
					{
						value : '-o, --output <path>',
						desc  : 'Output PDF path. Defaults to <name>-decrypted.pdf',
					},
				],
				examples : [
					{
						value : '$0 decrypt protected.pdf --password secret',
						desc  : 'Remove encryption and save as protected-decrypted.pdf',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const args = parseArgs( argv )
		const pdf  = new Pdf()

		if ( args.positionals.includes( '-' ) ) {

			const resolved   = await resolveInput( '-', {
				ext  : 'pdf',
				name : 'stdin',
			} )
			args.positionals = args.positionals.map( item => item === '-' ? resolved.path : item )
			process.once( 'exit', () => {

				rmSync( dirname( resolved.path ), {
					recursive : true,
					force     : true,
				} )

			} )

		}

		if ( args.existsCmd( CMD.INFO ) ) {

			const values = args.getCmdValues( CMD.INFO ) || []
			const input  = requireInput( values[0], CMD.INFO )
			const result = await pdf.info( input, { password: getFlag( args, 'password' ) } )

			if ( io.json ) io.data( result )
			else io.out( formatInfo( result ) )
			return

		}

		if ( args.existsCmd( CMD.TEXT ) ) {

			const values                  = args.getCmdValues( CMD.TEXT ) || []
			const input                   = requireInput( values[0], CMD.TEXT )
			const output                  = getFlag( args, 'output', 'o' ) || values[1]
			const options: PdfTextOptions = {
				pages    : getFlag( args, 'pages' ),
				ocr      : args.existsFlag( 'ocr' ),
				ocrAll   : args.existsFlag( 'ocr-all' ),
				lang     : parseList( getFlag( args, 'lang', 'l' ) ),
				password : getFlag( args, 'password' ),
			}
			const result                  = await pdf.text( input, options )

			if ( output ) {

				let filePath = validateHomeDir( output ),
					ext      = getExtName( filePath ).toLowerCase()

				if ( !ext ) {

					filePath = `${filePath}.txt`
					ext      = '.txt'

				}

				if ( ext !== '.txt' && ext !== '.json' )
					throw new Error( `Text output file must have a .txt or .json extension: ${output}` )

				await ensureDir( getDirName( filePath ) )
				await writeFile(
					filePath,
					ext === '.json' ? JSON.stringify( result, null, 2 ) : result.text,
					'utf-8',
				)
				if ( io.json ) io.data( result )
				else io.success( `Text written: ${bold( filePath )}` )
				return

			}

			if ( io.json ) io.data( result )
			else io.out( formatText( result ) )
			return

		}

		if ( args.existsCmd( CMD.SEARCH ) ) {

			const values = args.getCmdValues( CMD.SEARCH ) || []
			const input  = requireInput( values[0], CMD.SEARCH )
			const query  = values.slice( 1 ).join( ' ' )

			if ( !query.trim() )
				throw new Error( `Please specify a search query. Example: umac pdf ${CMD.SEARCH} document.pdf invoice` )

			const options: PdfSearchOptions = {
				pages         : getFlag( args, 'pages' ),
				caseSensitive : args.existsFlag( 'case-sensitive' ),
				password      : getFlag( args, 'password' ),
			}
			const result                    = await pdf.search( input, query, options )

			if ( io.json ) io.data( result )
			else io.out( formatSearch( result ) )
			return

		}

		if ( args.existsCmd( CMD.OUTLINE ) ) {

			const values = args.getCmdValues( CMD.OUTLINE ) || []
			const input  = requireInput( values[0], CMD.OUTLINE )
			const result = await pdf.outline( input, { password: getFlag( args, 'password' ) } )

			if ( io.json ) io.data( result )
			else io.out( formatOutline( result ) )
			return

		}

		if ( args.existsCmd( CMD.METADATA ) ) {

			const values                    = args.getCmdValues( CMD.METADATA ) || []
			const input                     = requireInput( values[0], CMD.METADATA )
			const fields: PdfMetadataFields = {}
			const title                     = parseOptionalString( args, 'title' )
			const author                    = parseOptionalString( args, 'author' )
			const subject                   = parseOptionalString( args, 'subject' )
			const creator                   = parseOptionalString( args, 'creator' )
			const producer                  = parseOptionalString( args, 'producer' )
			const keywords                  = parseOptionalKeywords( args )

			if ( title !== undefined ) fields.title = title
			if ( author !== undefined ) fields.author = author
			if ( subject !== undefined ) fields.subject = subject
			if ( creator !== undefined ) fields.creator = creator
			if ( producer !== undefined ) fields.producer = producer
			if ( keywords !== undefined ) fields.keywords = keywords

			const hasFields = Object.keys( fields ).length > 0
			const password  = getFlag( args, 'password' )

			if ( !hasFields ) {

				const metadata = await pdf.metadata( input, { password } )
				if ( io.json ) io.data( metadata )
				else io.out( formatMetadata( metadata ) )
				return

			}

			const output = getFlag( args, 'output', 'o' ) || values[1]
			const result = await pdf.metadata( input, output, fields, { password } )

			if ( io.json ) io.data( result )
			else {

				io.success( `Metadata updated: ${bold( result.output )}` )
				io.out( formatMetadata( result.metadata ) )

			}

			return

		}

		if ( args.existsCmd( CMD.MERGE ) ) {

			const values = args.getCmdValues( CMD.MERGE ) || []
			if ( values.length < 2 )
				throw new Error( `Please specify at least two PDFs to merge. Example: umac pdf ${CMD.MERGE} a.pdf b.pdf` )

			const output = getFlag( args, 'output', 'o' )
			const result = await pdf.merge( values, output, { password: getFlag( args, 'password' ) } )

			if ( io.json ) io.data( result )
			else io.success( `Merged ${result.inputs.length} PDFs into ${bold( result.output )} (${result.pages} pages)` )
			return

		}

		if ( args.existsCmd( CMD.SPLIT ) ) {

			const values                   = args.getCmdValues( CMD.SPLIT ) || []
			const input                    = requireInput( values[0], CMD.SPLIT )
			const output                   = getFlag( args, 'output', 'o', 'output-dir' ) || values[1]
			const options: PdfSplitOptions = {
				pages    : getFlag( args, 'pages' ),
				each     : args.existsFlag( 'each' ),
				chunk    : parsePositiveInteger( args.value( 'chunk' ), '--chunk' ),
				password : getFlag( args, 'password' ),
			}
			const result                   = await pdf.split( input, output, options )

			if ( io.json ) io.data( result )
			else io.out( formatSplit( result ) )
			return

		}

		if ( args.existsCmd( CMD.EXTRACT ) ) {

			const values = args.getCmdValues( CMD.EXTRACT ) || []
			const input  = requireInput( values[0], CMD.EXTRACT )
			const output = getFlag( args, 'output', 'o' ) || values[1]
			const result = await pdf.toImages( input, output, {
				pages      : getFlag( args, 'pages' ),
				format     : getFlag( args, 'format', 'f' ) as 'png' | 'jpeg' | 'jpg' | undefined,
				dpi        : parseNumber( args.value( 'dpi' ), '--dpi' ),
				quality    : parseNumber( args.value( 'quality' ), '--quality' ),
				background : args.value( 'background' ),
				password   : getFlag( args, 'password' ),
			} )

			if ( io.json ) io.data( result )
			else io.out( formatExtract( result ) )
			return

		}

		if ( args.existsCmd( CMD.ROTATE ) ) {

			const values     = args.getCmdValues( CMD.ROTATE ) || []
			const input      = requireInput( values[0], CMD.ROTATE )
			const degreesRaw = getFlag( args, 'degrees' ) ?? values[1]
			const degrees    = parseNumber( degreesRaw, '--degrees' )

			if ( degrees === undefined )
				throw new Error( `Please specify rotation degrees. Example: umac pdf ${CMD.ROTATE} document.pdf 90` )

			const output = getFlag( args, 'output', 'o' ) || values[2]
			const result = await pdf.rotate( input, degrees, output, {
				pages    : getFlag( args, 'pages' ),
				password : getFlag( args, 'password' ),
			} )

			if ( io.json ) io.data( result )
			else io.success( `Rotated ${result.pages.length} page(s) by ${result.degrees}°: ${bold( result.output )}` )
			return

		}

		if ( args.existsCmd( CMD.FROM_IMAGES ) ) {

			const images = args.getCmdValues( CMD.FROM_IMAGES ) || []
			if ( !images.length )
				throw new Error( `Please specify at least one image. Example: umac pdf ${CMD.FROM_IMAGES} page.png` )

			const output                        = getFlag( args, 'output', 'o' )
			const options: PdfFromImagesOptions = {
				pageSize   : args.value( 'page-size' ) as PdfFromImagesOptions['pageSize'],
				margin     : parseNumber( args.value( 'margin' ), '--margin' ),
				background : args.value( 'background' ),
			}
			const result                        = await pdf.fromImages( images, output, options )

			if ( io.json ) io.data( result )
			else io.success( `PDF created: ${bold( result.output )} (${result.pageCount} page(s))` )
			return

		}

		if ( args.existsCmd( CMD.OPTIMIZE ) ) {

			const values                      = args.getCmdValues( CMD.OPTIMIZE ) || []
			const input                       = requireInput( values[0], CMD.OPTIMIZE )
			const output                      = getFlag( args, 'output', 'o' ) || values[1]
			const options: PdfOptimizeOptions = {
				screen          : getBooleanFlag( args, 'screen', true ),
				jpeg            : getBooleanFlag( args, 'jpeg', true ),
				burnAnnotations : args.existsFlag( 'burn-annotations' ),
				password        : getFlag( args, 'password' ),
			}
			const result                      = await pdf.optimize( input, output, options )

			if ( io.json ) io.data( result )
			else io.out( formatOptimize( result ) )
			return

		}

		if ( args.existsCmd( CMD.WATERMARK ) ) {

			const values                       = args.getCmdValues( CMD.WATERMARK ) || []
			const input                        = requireInput( values[0], CMD.WATERMARK )
			const text                         = getFlag( args, 'text' ) ?? values[1]
			const image                        = args.value( 'image' )
			const output                       = getFlag( args, 'output', 'o' ) || values[2]
			const options: PdfWatermarkOptions = {
				text     : text,
				image,
				opacity  : parseNumber( args.value( 'opacity' ), '--opacity' ),
				position : args.value( 'position' ) as PdfWatermarkPosition | undefined,
				rotation : parseNumber( args.value( 'rotation' ), '--rotation' ),
				fontSize : parseNumber( args.value( 'font-size' ), '--font-size' ),
				color    : args.value( 'color' ),
				pages    : getFlag( args, 'pages' ),
				tile     : args.existsFlag( 'tile' ),
				password : getFlag( args, 'password' ),
			}
			const result                       = await pdf.watermark( input, output, options )

			if ( io.json ) io.data( result )
			else io.success( `Watermark added: ${bold( result.output )} (${result.pages.length} page(s), ${result.type})` )
			return

		}

		if ( args.existsCmd( CMD.ENCRYPT ) ) {

			const values                     = args.getCmdValues( CMD.ENCRYPT ) || []
			const input                      = requireInput( values[0], CMD.ENCRYPT )
			const output                     = getFlag( args, 'output', 'o' ) || values[1]
			const options: PdfEncryptOptions = {
				userPassword  : args.value( 'user-password' ),
				ownerPassword : args.value( 'owner-password' ),
				permissions   : buildPermissions( args ),
				password      : getFlag( args, 'password' ),
			}
			const result                     = await pdf.encrypt( input, output, options )

			if ( io.json ) io.data( result )
			else io.success( `Encrypted PDF: ${bold( result.output )}` )
			return

		}

		if ( args.existsCmd( CMD.DECRYPT ) ) {

			const values = args.getCmdValues( CMD.DECRYPT ) || []
			const input  = requireInput( values[0], CMD.DECRYPT )
			const output = getFlag( args, 'output', 'o' ) || values[1]
			const result = await pdf.decrypt( input, output, { password: getFlag( args, 'password' ) } )

			if ( io.json ) io.data( result )
			else io.success( `Decrypted PDF: ${bold( result.output )}` )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	cli,
	Pdf,
}

export type * from './types'
