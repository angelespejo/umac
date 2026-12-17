import {
	ensureDir,
	existsFile,
	getBaseName,
	getDirName,
	getExtName,
	joinPath,
	run,
	validateHomeDir,
} from '@umac-js/utils'
import { stat } from 'node:fs/promises'

import {
	parseJxaError,
	runPdfJxa,
} from './jxa'
import { PDF_SCRIPT } from './scripts'

import type {
	PageSpec,
	PdfDecryptOptions,
	PdfEncryptOptions,
	PdfExtractOptions,
	PdfExtractResult,
	PdfFromImagesOptions,
	PdfFromImagesResult,
	PdfImageFormat,
	PdfInfo,
	PdfMergeResult,
	PdfMetadata,
	PdfMetadataFields,
	PdfMetadataWriteResult,
	PdfOptimizeOptions,
	PdfOptimizeResult,
	PdfOutlineResult,
	PdfPasswordOptions,
	PdfRotateOptions,
	PdfSearchOptions,
	PdfSearchResult,
	PdfSplitOptions,
	PdfSplitResult,
	PdfTextOptions,
	PdfTextResult,
	PdfWatermarkOptions,
	PdfWatermarkPosition,
	PdfWatermarkResult,
} from './types'

export {
	parseJxaError,
}

export type {
	PageSpec,
	PdfDecryptOptions,
	PdfEncryptOptions,
	PdfExtractOptions,
	PdfExtractResult,
	PdfFromImagesOptions,
	PdfFromImagesResult,
	PdfImageFormat,
	PdfInfo,
	PdfMergeResult,
	PdfMetadata,
	PdfMetadataFields,
	PdfMetadataWriteResult,
	PdfOptimizeOptions,
	PdfOptimizeResult,
	PdfOutlineResult,
	PdfPasswordOptions,
	PdfRotateOptions,
	PdfSearchOptions,
	PdfSearchResult,
	PdfSplitOptions,
	PdfSplitResult,
	PdfTextOptions,
	PdfTextResult,
	PdfWatermarkOptions,
	PdfWatermarkPosition,
	PdfWatermarkResult,
} from './types'

type MacOSVersion = {
	major : number
	minor : number
}

type MetadataActionRaw = {
	output   : string
	metadata : PdfMetadata
}

type RotateActionRaw = {
	output  : string
	pages   : number[]
	degrees : number
}

type OptimizeActionRaw = {
	output  : string
	options : PdfOptimizeResult['options']
}

const getMacOSVersion = async (): Promise<MacOSVersion> => {

	const result = await run( 'sw_vers', [ '-productVersion' ] )
	if ( result.failed ) return {
		major : 0,
		minor : 0,
	}

	const parts = result.stdout.trim().split( '.' ).map( Number )
	return {
		major : Number.isFinite( parts[0] ) ? parts[0] : 0,
		minor : Number.isFinite( parts[1] ) ? parts[1] : 0,
	}

}

const ensureMacOSVersion = async (
	feature: string,
	major: number,
	minor: number,
): Promise<void> => {

	const version = await getMacOSVersion()
	if ( version.major === 0 ) return
	if ( version.major > major || ( version.major === major && version.minor >= minor ) ) return

	throw new Error( `${feature} requires macOS ${major}.${minor} or later (detected macOS ${version.major}.${version.minor}).` )

}

const WATERMARK_POSITIONS: PdfWatermarkPosition[] = [
	'center',
	'top-left',
	'top-right',
	'bottom-left',
	'bottom-right',
	'tile',
]

const validateHexColor = ( value: string | undefined, name: string ): void => {

	if ( value === undefined ) return
	const color = value.trim().replace( /^#/, '' )
	if ( !/^[0-9a-fA-F]{3}$/.test( color ) && !/^[0-9a-fA-F]{6}$/.test( color ) )
		throw new Error( `Invalid ${name}: ${value}. Use a hex color like #ff0000.` )

}

const normalizePages = ( pages?: PageSpec ): string | undefined => {

	if ( pages === undefined ) return undefined
	if ( Array.isArray( pages ) ) {

		if ( !pages.length ) throw new Error( 'Page list cannot be empty.' )
		if ( pages.some( page => !Number.isInteger( page ) || page < 1 ) )
			throw new Error( 'Page numbers must be positive integers.' )
		return pages.join( ',' )

	}
	const value = pages.trim()
	if ( !value ) throw new Error( 'Page specification cannot be empty.' )
	return value

}

const normalizeImageFormat = ( format?: string ): PdfImageFormat | undefined => {

	if ( format === undefined ) return undefined
	const value = format.toLowerCase()
	if ( value === 'png' ) return 'png'
	if ( value === 'jpg' || value === 'jpeg' ) return 'jpeg'
	throw new Error( `Invalid image format: ${format}. Use png or jpeg.` )

}

const resolvePdfInput = async ( input: string ): Promise<string> => {

	const inputPath = validateHomeDir( input )
	if ( !( await existsFile( inputPath ) ) )
		throw new Error( `Input file does not exist or is not a file: ${input}` )
	return inputPath

}

const resolvePdfOutput = async (
	inputPath: string,
	output: string | undefined,
	suffix: string,
): Promise<string> => {

	let outputPath = output
		? validateHomeDir( output )
		: joinPath(
			getDirName( inputPath ),
			`${getBaseName( inputPath, getExtName( inputPath ) )}-${suffix}.pdf`,
		)
	const ext      = getExtName( outputPath )

	if ( !ext ) outputPath = `${outputPath}.pdf`
	else if ( ext.toLowerCase() !== '.pdf' )
		throw new Error( `Output file must have a .pdf extension: ${output}` )

	await ensureDir( getDirName( outputPath ) )

	return outputPath

}

const resolvePdfOutputDir = async (
	inputPath: string,
	output: string | undefined,
	suffix: string,
): Promise<string> => {

	let outputDir: string

	if ( output ) {

		outputDir = validateHomeDir( output )
		if ( getExtName( outputDir ).toLowerCase() === '.pdf' )
			throw new Error( 'Output must be a directory when splitting into multiple PDFs.' )

	}
	else {

		outputDir = joinPath(
			getDirName( inputPath ),
			`${getBaseName( inputPath, getExtName( inputPath ) )}-${suffix}`,
		)

	}

	await ensureDir( outputDir )

	return outputDir

}

const runAction = async <T>(
	action: string,
	input: string,
	options: Record<string, unknown>,
): Promise<T> => runPdfJxa<T>( PDF_SCRIPT, [
	action,
	input,
	JSON.stringify( options ),
] )

/**
 * Native macOS PDF toolkit built on PDFKit and Vision.
 */
export class Pdf {

	/**
	 * Returns PDF metadata, page information, encryption state and permissions.
	 *
	 * @param   {string}             input     - Input PDF path.
	 * @param   {PdfPasswordOptions} [options] - Optional password for encrypted PDFs.
	 * @returns {Promise<PdfInfo>}             PDF information.
	 */
	async info( input: string, options: PdfPasswordOptions = {} ): Promise<PdfInfo> {

		const inputPath = await resolvePdfInput( input )
		const file      = await stat( inputPath )
		const raw       = await runAction<Omit<PdfInfo, 'input' | 'fileSize'>>( 'info', inputPath, { password: options.password } )

		return {
			input    : inputPath,
			fileSize : file.size,
			...raw,
		}

	}

	/**
	 * Extracts text from selected pages, optionally using Vision OCR.
	 *
	 * @param   {string}                 input     - Input PDF path.
	 * @param   {PdfTextOptions}         [options] - Text extraction options.
	 * @returns {Promise<PdfTextResult>}           Extracted text per page.
	 */
	async text( input: string, options: PdfTextOptions = {} ): Promise<PdfTextResult> {

		const inputPath = await resolvePdfInput( input )
		const raw       = await runAction<Omit<PdfTextResult, 'input'>>( 'text', inputPath, {
			pages    : normalizePages( options.pages ),
			ocr      : Boolean( options.ocr ),
			ocrAll   : Boolean( options.ocrAll ),
			lang     : options.lang,
			password : options.password,
		} )

		return {
			input : inputPath,
			...raw,
		}

	}

	/**
	 * Searches for text in a PDF.
	 *
	 * @param   {string}                   input     - Input PDF path.
	 * @param   {string}                   query     - Text to search for.
	 * @param   {PdfSearchOptions}         [options] - Search options.
	 * @returns {Promise<PdfSearchResult>}           Matches.
	 */
	async search(
		input: string,
		query: string,
		options: PdfSearchOptions = {},
	): Promise<PdfSearchResult> {

		const inputPath = await resolvePdfInput( input )
		if ( !query.trim() ) throw new Error( 'Search query cannot be empty.' )
		const raw = await runAction<Omit<PdfSearchResult, 'input' | 'query'>>( 'search', inputPath, {
			query         : query,
			pages         : normalizePages( options.pages ),
			caseSensitive : Boolean( options.caseSensitive ),
			password      : options.password,
		} )

		return {
			input : inputPath,
			query,
			...raw,
		}

	}

	/**
	 * Extracts the outline/bookmarks of a PDF.
	 *
	 * @param   {string}                    input     - Input PDF path.
	 * @param   {PdfPasswordOptions}        [options] - Optional password.
	 * @returns {Promise<PdfOutlineResult>}           Outline items.
	 */
	async outline( input: string, options: PdfPasswordOptions = {} ): Promise<PdfOutlineResult> {

		const inputPath = await resolvePdfInput( input )
		const raw       = await runAction<Omit<PdfOutlineResult, 'input'>>( 'outline', inputPath, { password: options.password } )

		return {
			input : inputPath,
			...raw,
		}

	}

	/**
	 * Reads PDF metadata.
	 *
	 * @param   {string}               input     - Input PDF path.
	 * @param   {PdfPasswordOptions}   [options] - Optional password.
	 * @returns {Promise<PdfMetadata>}           Metadata.
	 */
	async metadata( input: string, options?: PdfPasswordOptions ): Promise<PdfMetadata>
	/**
	 * Writes updated PDF metadata to a new PDF.
	 *
	 * @param   {string}                          input     - Input PDF path.
	 * @param   {string}                          [output]  - Output PDF path.
	 * @param   {PdfMetadataFields}               fields    - Metadata fields to update.
	 * @param   {PdfPasswordOptions}              [options] - Optional password.
	 * @returns {Promise<PdfMetadataWriteResult>}           Written metadata and output path.
	 */
	async metadata(
		input: string,
		output: string | undefined,
		fields: PdfMetadataFields,
		options?: PdfPasswordOptions,
	): Promise<PdfMetadataWriteResult>
	async metadata(
		input: string,
		outputOrOptions?: string | PdfPasswordOptions,
		fields?: PdfMetadataFields,
		options?: PdfPasswordOptions,
	): Promise<PdfMetadata | PdfMetadataWriteResult> {

		const inputPath = await resolvePdfInput( input )
		const isWrite   = typeof outputOrOptions === 'string' || fields !== undefined

		if ( !isWrite ) {

			const password = ( outputOrOptions as PdfPasswordOptions | undefined )?.password
			const raw      = await runAction<{ metadata: PdfMetadata }>( 'metadata', inputPath, { password } )
			return raw.metadata

		}

		const fieldValues = fields ?? {}
		const keys        = Object.keys( fieldValues ).filter( key => fieldValues[key as keyof PdfMetadataFields] !== undefined )

		if ( !keys.length ) throw new Error( 'Specify at least one metadata field to update.' )

		const outputArg  = typeof outputOrOptions === 'string' ? outputOrOptions : undefined
		const outputPath = await resolvePdfOutput( inputPath, outputArg, 'metadata' )
		const raw        = await runAction<MetadataActionRaw>( 'metadata', inputPath, {
			...fieldValues,
			output   : outputPath,
			password : options?.password,
		} )

		return {
			input    : inputPath,
			output   : raw.output,
			metadata : raw.metadata,
		}

	}

	/**
	 * Merges multiple PDF files into one.
	 *
	 * @param   {string[]}                inputs    - Input PDF paths.
	 * @param   {string}                  [output]  - Output PDF path.
	 * @param   {PdfPasswordOptions}      [options] - Optional password.
	 * @returns {Promise<PdfMergeResult>}           Merge result.
	 */
	async merge(
		inputs: string[],
		output?: string,
		options: PdfPasswordOptions = {},
	): Promise<PdfMergeResult> {

		if ( !inputs.length ) throw new Error( 'Specify at least one PDF to merge.' )

		const resolvedInputs = await Promise.all( inputs.map( resolvePdfInput ) )
		const outputPath     = await resolvePdfOutput( resolvedInputs[0], output, 'merged' )
		const raw            = await runAction<Omit<PdfMergeResult, 'inputs'>>( 'merge', resolvedInputs[0], {
			inputs   : resolvedInputs,
			output   : outputPath,
			password : options.password,
		} )

		return {
			inputs : resolvedInputs,
			...raw,
		}

	}

	/**
	 * Splits or extracts pages from a PDF.
	 *
	 * With `pages`, extracts the selected pages into one PDF (or individual PDFs when `each` is set).
	 * Without `pages`, splits every page (or groups of `chunk` pages) into separate PDFs.
	 *
	 * @param   {string}                  input     - Input PDF path.
	 * @param   {string}                  [output]  - Output PDF path or directory.
	 * @param   {PdfSplitOptions}         [options] - Split options.
	 * @returns {Promise<PdfSplitResult>}           Generated files.
	 */
	async split(
		input: string,
		output?: string,
		options: PdfSplitOptions = {},
	): Promise<PdfSplitResult> {

		const inputPath = await resolvePdfInput( input )
		const pages     = normalizePages( options.pages )

		if ( options.each && options.chunk !== undefined )
			throw new Error( 'Use either --each or --chunk, not both.' )
		if ( options.chunk !== undefined && ( !Number.isInteger( options.chunk ) || options.chunk < 1 ) )
			throw new Error( 'Chunk size must be a positive integer.' )

		const single = pages !== undefined && !options.each && options.chunk === undefined
		const target = single
			? await resolvePdfOutput( inputPath, output, 'pages' )
			: await resolvePdfOutputDir( inputPath, output, 'split' )
		const raw    = await runAction<Omit<PdfSplitResult, 'input'>>( 'split', inputPath, {
			pages    : pages,
			each     : Boolean( options.each ),
			chunk    : options.chunk,
			output   : target,
			password : options.password,
		} )

		return {
			input : inputPath,
			...raw,
		}

	}

	/**
	 * Extracts specific pages from a PDF into a new PDF.
	 *
	 * @param   {string}                  input     - Input PDF path.
	 * @param   {PageSpec}                pages     - Page selection.
	 * @param   {string}                  [output]  - Output PDF path.
	 * @param   {PdfPasswordOptions}      [options] - Optional password.
	 * @returns {Promise<PdfSplitResult>}           Generated file.
	 */
	async extractPages(
		input: string,
		pages: PageSpec,
		output?: string,
		options: PdfPasswordOptions = {},
	): Promise<PdfSplitResult> {

		return this.split( input, output, {
			pages,
			password : options.password,
		} )

	}

	/**
	 * Rotates selected pages by a multiple of 90 degrees.
	 *
	 * @param   {string}                                                                       input     - Input PDF path.
	 * @param   {number}                                                                       degrees   - Rotation in degrees (multiple of 90).
	 * @param   {string}                                                                       [output]  - Output PDF path.
	 * @param   {PdfRotateOptions}                                                             [options] - Rotation options.
	 * @returns {Promise<{ input: string; output: string; pages: number[]; degrees: number }>}           Rotation result.
	 */
	async rotate(
		input: string,
		degrees: number,
		output?: string,
		options: PdfRotateOptions = {},
	): Promise<{
		input   : string
		output  : string
		pages   : number[]
		degrees : number
	}> {

		const inputPath = await resolvePdfInput( input )

		if ( !Number.isFinite( degrees ) || degrees % 90 !== 0 )
			throw new Error( 'Rotation must be a multiple of 90 degrees.' )

		const outputPath = await resolvePdfOutput( inputPath, output, 'rotated' )
		const raw        = await runAction<RotateActionRaw>( 'rotate', inputPath, {
			pages    : normalizePages( options.pages ),
			degrees,
			output   : outputPath,
			password : options.password,
		} )

		return {
			input : inputPath,
			...raw,
		}

	}

	/**
	 * Renders selected PDF pages to PNG or JPEG images.
	 *
	 * @param   {string}                    input     - Input PDF path.
	 * @param   {string}                    [output]  - Output file or directory.
	 * @param   {PdfExtractOptions}         [options] - Rendering options.
	 * @returns {Promise<PdfExtractResult>}           Written image files.
	 */
	async toImages(
		input: string,
		output?: string,
		options: PdfExtractOptions = {},
	): Promise<PdfExtractResult> {

		const inputPath = await resolvePdfInput( input )
		let format      = normalizeImageFormat( options.format )

		if ( output ) {

			const ext = getExtName( output ).toLowerCase().replace( /^\./, '' )
			if ( ext === 'png' || ext === 'jpg' || ext === 'jpeg' ) {

				const extFormat: PdfImageFormat = ext === 'png' ? 'png' : 'jpeg'
				if ( format && format !== extFormat )
					throw new Error( `Output extension ".${ext}" does not match format "${options.format}".` )
				format = extFormat

			}

		}

		format = format ?? 'png'

		if ( options.dpi !== undefined && ( !Number.isFinite( options.dpi ) || options.dpi <= 0 ) )
			throw new Error( 'DPI must be a positive number.' )
		if ( options.quality !== undefined && ( !Number.isFinite( options.quality ) || options.quality < 1 || options.quality > 100 ) )
			throw new Error( 'Quality must be a number between 1 and 100.' )
		validateHexColor( options.background, 'background color' )

		const outputPath = output ? validateHomeDir( output ) : undefined
		const raw        = await runAction<Omit<PdfExtractResult, 'input' | 'format'>>( 'extract', inputPath, {
			pages      : normalizePages( options.pages ),
			format,
			dpi        : options.dpi ?? 150,
			quality    : options.quality ?? 90,
			background : options.background,
			output     : outputPath,
			password   : options.password,
		} )

		return {
			input : inputPath,
			format,
			...raw,
		}

	}

	/**
	 * Creates a PDF from images.
	 *
	 * @param   {string[]}                     images    - Image paths.
	 * @param   {string}                       [output]  - Output PDF path.
	 * @param   {PdfFromImagesOptions}         [options] - Page options.
	 * @returns {Promise<PdfFromImagesResult>}           Created PDF info.
	 */
	async fromImages(
		images: string[],
		output?: string,
		options: PdfFromImagesOptions = {},
	): Promise<PdfFromImagesResult> {

		if ( !images.length ) throw new Error( 'Specify at least one image.' )

		const resolved   = await Promise.all( images.map( resolvePdfInput ) )
		const outputPath = await resolvePdfOutput( resolved[0], output, 'images' )
		const pageSize   = ( options.pageSize ?? 'fit' ).toLowerCase()

		if ( ![
			'fit',
			'a4',
			'letter',
		].includes( pageSize ) )
			throw new Error( `Invalid page size: ${options.pageSize}. Use fit, a4 or letter.` )

		const margin = options.margin ?? 0
		if ( !Number.isFinite( margin ) || margin < 0 ) throw new Error( 'Margin must be a non-negative number.' )
		validateHexColor( options.background, 'background color' )

		const raw = await runAction<Omit<PdfFromImagesResult, 'images'>>( 'from-images', resolved[0], {
			images     : resolved,
			output     : outputPath,
			pageSize,
			margin,
			background : options.background ?? '#ffffff',
		} )

		return {
			images : resolved.length,
			...raw,
		}

	}

	/**
	 * Optimizes a PDF using PDFKit image optimization write options.
	 *
	 * @param   {string}                     input     - Input PDF path.
	 * @param   {string}                     [output]  - Output PDF path.
	 * @param   {PdfOptimizeOptions}         [options] - Optimization options.
	 * @returns {Promise<PdfOptimizeResult>}           Optimized PDF info and sizes.
	 */
	async optimize(
		input: string,
		output?: string,
		options: PdfOptimizeOptions = {},
	): Promise<PdfOptimizeResult> {

		const inputPath  = await resolvePdfInput( input )
		const outputPath = await resolvePdfOutput( inputPath, output, 'optimized' )
		const screen     = options.screen !== false
		const jpeg       = options.jpeg !== false
		const burn       = Boolean( options.burnAnnotations )

		if ( screen || jpeg ) await ensureMacOSVersion( 'PDF image optimization', 13, 4 )
		if ( burn ) await ensureMacOSVersion( 'Burn-in annotations', 13, 0 )

		const before = await stat( inputPath )
		const raw    = await runAction<OptimizeActionRaw>( 'optimize', inputPath, {
			screen,
			jpeg,
			burnAnnotations : burn,
			output          : outputPath,
			password        : options.password,
		} )
		const after  = await stat( outputPath )
		const saved  = before.size - after.size

		return {
			input        : inputPath,
			output       : raw.output,
			sizeBefore   : before.size,
			sizeAfter    : after.size,
			savedBytes   : saved,
			savedPercent : before.size ? Math.round( ( saved / before.size ) * 10000 ) / 100 : 0,
			options      : raw.options,
		}

	}

	/**
	 * Encrypts a PDF with passwords and optional permissions.
	 *
	 * @param   {string}                                     input     - Input PDF path.
	 * @param   {string}                                     [output]  - Output PDF path.
	 * @param   {PdfEncryptOptions}                          [options] - Encryption options.
	 * @returns {Promise<{ input: string; output: string }>}           Encrypted file info.
	 */
	async encrypt(
		input: string,
		output?: string,
		options: PdfEncryptOptions = {},
	): Promise<{
		input  : string
		output : string
	}> {

		const inputPath = await resolvePdfInput( input )

		if ( !options.userPassword && !options.ownerPassword )
			throw new Error( 'Specify --user-password and/or --owner-password.' )
		if ( options.permissions !== undefined && (
			!Number.isInteger( options.permissions ) || options.permissions < 0 || options.permissions > 255
		) )
			throw new Error( 'Permissions must be an integer between 0 and 255.' )

		const outputPath = await resolvePdfOutput( inputPath, output, 'encrypted' )
		const raw        = await runAction<{ output: string }>( 'encrypt', inputPath, {
			userPassword  : options.userPassword,
			ownerPassword : options.ownerPassword,
			permissions   : options.permissions,
			output        : outputPath,
			password      : options.password,
		} )

		return {
			input  : inputPath,
			output : raw.output,
		}

	}

	/**
	 * Removes encryption from a PDF.
	 *
	 * @param   {string}                                     input     - Input PDF path.
	 * @param   {string}                                     [output]  - Output PDF path.
	 * @param   {PdfDecryptOptions}                          [options] - Decryption options.
	 * @returns {Promise<{ input: string; output: string }>}           Decrypted file info.
	 */
	async decrypt(
		input: string,
		output?: string,
		options: PdfDecryptOptions = {},
	): Promise<{
		input  : string
		output : string
	}> {

		const inputPath  = await resolvePdfInput( input )
		const outputPath = await resolvePdfOutput( inputPath, output, 'decrypted' )
		const raw        = await runAction<{ output: string }>( 'decrypt', inputPath, {
			output   : outputPath,
			password : options.password,
		} )

		return {
			input  : inputPath,
			output : raw.output,
		}

	}

	/**
	 * Adds a text or image watermark to selected PDF pages.
	 *
	 * @param   {string}                      input    - Input PDF path.
	 * @param   {string}                      [output] - Output PDF path.
	 * @param   {PdfWatermarkOptions}         options  - Watermark options.
	 * @returns {Promise<PdfWatermarkResult>}          Watermark result.
	 */
	async watermark(
		input: string,
		output?: string,
		options: PdfWatermarkOptions = {},
	): Promise<PdfWatermarkResult> {

		const inputPath = await resolvePdfInput( input )
		const hasText   = typeof options.text === 'string' && options.text.length > 0
		const hasImage  = typeof options.image === 'string' && options.image.length > 0

		if ( !hasText && !hasImage ) throw new Error( 'Specify a watermark text or --image.' )
		if ( hasText && hasImage ) throw new Error( 'Specify either text or image for the watermark, not both.' )

		const opacity = options.opacity ?? ( hasImage ? 0.3 : 0.2 )
		if ( !Number.isFinite( opacity ) || opacity < 0 || opacity > 1 )
			throw new Error( 'Opacity must be a number between 0 and 1.' )

		const fontSize = options.fontSize ?? 48
		if ( !Number.isFinite( fontSize ) || fontSize <= 0 )
			throw new Error( 'Font size must be a positive number.' )

		const rotation = options.rotation ?? 0
		if ( !Number.isFinite( rotation ) ) throw new Error( 'Rotation must be a number in degrees.' )

		const position = options.position ?? 'center'
		if ( !WATERMARK_POSITIONS.includes( position ) )
			throw new Error( `Invalid position: ${position}. Use ${WATERMARK_POSITIONS.join( ', ' )}.` )

		validateHexColor( options.color, 'color' )

		let imagePath: string | undefined
		if ( hasImage ) imagePath = await resolvePdfInput( options.image as string )

		const outputPath = await resolvePdfOutput( inputPath, output, 'watermarked' )
		const raw        = await runAction<Omit<PdfWatermarkResult, 'input' | 'output'>>( 'watermark', inputPath, {
			text     : hasText ? options.text : undefined,
			image    : imagePath,
			opacity,
			position,
			rotation,
			fontSize,
			color    : options.color,
			pages    : normalizePages( options.pages ),
			tile     : Boolean( options.tile ),
			output   : outputPath,
			password : options.password,
		} )

		return {
			input  : inputPath,
			output : raw.output,
			...raw,
		}

	}

}
