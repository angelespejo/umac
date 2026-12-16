import {
	ensureMacOSVersion,
	getMajorVersion,
	resolveImageInput,
} from './jxa'
import { getImageMetadata } from './metadata'
import {
	extractPalette,
	getImagePalette,
	sampleImagePixels,
} from './palette'
import {
	runAnalysis,
	validateOcrOptions,
} from './vision'

import type {
	DescribeOptions,
	ImageDescription,
	ImageInfoResult,
	InfoOptions,
	LabelOptions,
	OcrOptions,
	PaletteColor,
} from './types'

const MAX_PALETTE_COLORS = 20

const countLabel = (
	count: number,
	singular: string,
	plural: string,
): string => `${count} ${count === 1 ? singular : plural}`

const truncate = ( value: string, max: number ): string =>
	value.length > max ? `${value.slice( 0, max - 1 )}…` : value

const validatePaletteCount = ( count: number ): void => {

	if ( !Number.isInteger( count ) || count < 1 )
		throw new Error( 'Palette color count must be a positive integer.' )
	if ( count > MAX_PALETTE_COLORS )
		throw new Error( `Palette color count must be ${MAX_PALETTE_COLORS} or less.` )

}

export const validateLabelOptions = ( options: LabelOptions = {} ): void => {

	if ( options.top !== undefined && ( !Number.isInteger( options.top ) || options.top < 1 ) )
		throw new Error( 'Label count must be a positive integer.' )
	if ( options.minConfidence !== undefined && (
		!Number.isFinite( options.minConfidence ) || options.minConfidence < 0 || options.minConfidence > 1
	) )
		throw new Error( 'Minimum confidence must be a number between 0 and 1.' )

}

const getLabelOptions = ( value?: boolean | LabelOptions ): LabelOptions =>
	typeof value === 'object' ? value : {}

const getOcrOptions = ( value?: boolean | OcrOptions ): OcrOptions =>
	typeof value === 'object' ? value : {}

const getFaceOptions = ( value?: boolean | DescribeOptions['faces'] ) => {

	if ( typeof value === 'object' ) return value

	return {}

}

const getPaletteColors = ( value?: boolean | { colors?: number } ): number => {

	if ( typeof value === 'object' && value.colors !== undefined ) return value.colors

	return 5

}

/**
 * Builds a human-readable summary from structured image description data.
 *
 * @param   {ImageDescription} description - Image description.
 * @returns {string}                       Summary paragraph.
 */
export const buildDescriptionSummary = ( description: ImageDescription ): string => {

	const sentences: string[] = []
	const { metadata }        = description
	const labels              = description.labels.slice( 0, 3 )
	const labelText           = labels.length
		? ` classified as ${labels.map( label => `${label.label} (${Math.round( label.confidence * 100 )}%)` ).join( ', ' )}`
		: ''

	sentences.push( `${metadata.width}x${metadata.height} ${metadata.format.toUpperCase()} image${labelText}.` )

	const findings: string[] = []

	if ( description.ocr.text ) {

		const firstLine = description.ocr.text.split( '\n' )[0] ?? ''
		findings.push( `${countLabel( description.ocr.lines.length, 'text line', 'text lines' )} ("${truncate( firstLine, 60 )}")` )

	}

	if ( description.faces.length )
		findings.push( countLabel( description.faces.length, 'face', 'faces' ) )
	if ( description.humans.length )
		findings.push( countLabel( description.humans.length, 'person', 'people' ) )
	if ( description.animals.length )
		findings.push( countLabel( description.animals.length, 'animal', 'animals' ) )
	if ( description.barcodes.length )
		findings.push( countLabel( description.barcodes.length, 'barcode', 'barcodes' ) )
	if ( description.saliency.length )
		findings.push( countLabel( description.saliency.length, 'salient region', 'salient regions' ) )

	if ( findings.length ) sentences.push( `Contains ${findings.join( ', ' )}.` )

	if ( description.palette.length ) {

		sentences.push( `Dominant colors: ${description.palette.slice( 0, 5 ).map( color => color.hex ).join( ', ' )}.` )

	}

	if ( description.aesthetics ) {

		const suffix = description.aesthetics.isUtility ? ' (utility image)' : ''
		sentences.push( `Aesthetics score: ${description.aesthetics.score.toFixed( 2 )}${suffix}.` )

	}

	return sentences.join( ' ' )

}

/**
 * Creates a structured image description using only native macOS frameworks.
 *
 * @param   {string}                       inputPath - Resolved image path.
 * @param   {ImageDescription['metadata']} metadata  - Image metadata.
 * @param   {string}                       version   - Installed macOS version.
 * @param   {DescribeOptions}              [options] - Description options.
 * @returns {Promise<ImageDescription>}              Description result.
 */
export const buildDescription = async (
	inputPath: string,
	metadata: ImageDescription['metadata'],
	version: string,
	options: DescribeOptions = {},
): Promise<ImageDescription> => {

	const topLabels     = options.topLabels ?? 8
	const minConfidence = options.minConfidence ?? 0.01
	const colors        = options.colors ?? 5
	const ocrOptions    = options.ocr ?? {}
	const faceOptions   = options.faces ?? {}

	validateOcrOptions( ocrOptions )
	validateLabelOptions( {
		top : topLabels,
		minConfidence,
	} )
	validatePaletteCount( colors )

	const major = getMajorVersion( version )

	const [ analysis, pixels ] = await Promise.all( [
		runAnalysis( inputPath, {
			ocr      : ocrOptions,
			classify : {
				top : topLabels,
				minConfidence,
			},
			faces      : faceOptions,
			humans     : true,
			animals    : true,
			barcodes   : true,
			saliency   : true,
			aesthetics : major >= 15,
		} ),
		sampleImagePixels( inputPath ),
	] )

	const palette: PaletteColor[] = extractPalette( pixels, colors )

	const description: ImageDescription = {
		input  : inputPath,
		metadata,
		labels : analysis.labels ?? [],
		palette,
		ocr    : {
			text  : analysis.ocr?.text ?? '',
			lines : analysis.ocr?.lines ?? [],
		},
		faces      : analysis.faces ?? [],
		humans     : analysis.humans ?? [],
		animals    : analysis.animals ?? [],
		barcodes   : analysis.barcodes ?? [],
		saliency   : analysis.saliency ?? [],
		aesthetics : analysis.aesthetics,
		summary    : '',
	}

	description.summary = buildDescriptionSummary( description )

	return description

}

/**
 * Describes an image with native Vision classifiers, OCR, detectors and metadata.
 *
 * @param   {string}                    input     - Input image path.
 * @param   {DescribeOptions}           [options] - Description options.
 * @returns {Promise<ImageDescription>}           Description result.
 */
export const describeImage = async (
	input: string,
	options: DescribeOptions = {},
): Promise<ImageDescription> => {

	const inputPath = await resolveImageInput( input )
	const version   = await ensureMacOSVersion( 'Image description', 12 )
	const metadata  = await getImageMetadata( inputPath )

	return buildDescription( inputPath, metadata, version, options )

}

/**
 * Returns image metadata and optional analysis sections.
 *
 * @param   {string}                   input     - Input image path.
 * @param   {InfoOptions}              [options] - Sections to include.
 * @returns {Promise<ImageInfoResult>}           Info result.
 */
export const getImageInfo = async (
	input: string,
	options: InfoOptions = {},
): Promise<ImageInfoResult> => {

	const inputPath               = await resolveImageInput( input )
	const metadata                = await getImageMetadata( inputPath )
	const result: ImageInfoResult = { ...metadata }

	const all                 = options.all === true
	const describeRequested   = Boolean( options.describe )
	const paletteRequested    = all || Boolean( options.palette )
	const labelRequested      = all || Boolean( options.labels )
	const ocrRequested        = all || Boolean( options.ocr )
	const facesRequested      = all || Boolean( options.faces )
	const humansRequested     = all || Boolean( options.humans )
	const animalsRequested    = all || Boolean( options.animals )
	const barcodesRequested   = all || Boolean( options.barcodes )
	const saliencyRequested   = all || Boolean( options.saliency )
	const aestheticExplicit   = options.aesthetics === true
	const aestheticsRequested = aestheticExplicit || all
	const needsVision         = describeRequested || labelRequested || ocrRequested || facesRequested
		|| humansRequested || animalsRequested || barcodesRequested || saliencyRequested || aestheticsRequested

	if ( !needsVision && !paletteRequested ) return result

	const labelOptions  = getLabelOptions( options.labels )
	const ocrOptions    = getOcrOptions( options.ocr )
	const faceOptions   = getFaceOptions( options.faces )
	const paletteColors = getPaletteColors( options.palette )

	if ( ocrRequested ) validateOcrOptions( ocrOptions )
	if ( labelRequested ) validateLabelOptions( labelOptions )
	if ( paletteRequested ) validatePaletteCount( paletteColors )

	let version: string | undefined

	if ( needsVision ) {

		version = await ensureMacOSVersion( 'Image analysis', 12 )
		if ( aestheticExplicit && getMajorVersion( version ) < 15 )
			throw new Error( `Aesthetics scoring requires macOS 15 or later (detected macOS ${version}).` )

	}

	if ( describeRequested ) {

		const describeOptions = typeof options.describe === 'object' ? options.describe : {}
		const description     = await buildDescription( inputPath, metadata, version as string, {
			topLabels     : describeOptions.topLabels ?? labelOptions.top,
			minConfidence : describeOptions.minConfidence ?? labelOptions.minConfidence,
			colors        : describeOptions.colors ?? paletteColors,
			ocr           : describeOptions.ocr ?? ocrOptions,
			faces         : describeOptions.faces ?? faceOptions,
		} )

		result.description = description

		if ( paletteRequested ) result.palette = description.palette
		if ( labelRequested ) result.labels = description.labels
		if ( ocrRequested ) result.ocr = {
			input  : inputPath,
			width  : metadata.width,
			height : metadata.height,
			text   : description.ocr.text,
			lines  : description.ocr.lines,
		}
		if ( facesRequested ) result.faces = description.faces
		if ( humansRequested ) result.humans = description.humans
		if ( animalsRequested ) result.animals = description.animals
		if ( barcodesRequested ) result.barcodes = description.barcodes
		if ( saliencyRequested ) result.saliency = description.saliency
		if ( aestheticsRequested && description.aesthetics ) result.aesthetics = description.aesthetics

		return result

	}

	const major           = version ? getMajorVersion( version ) : 0
	const analysisPromise = needsVision
		? runAnalysis( inputPath, {
			ocr      : ocrRequested ? ocrOptions : false,
			classify : labelRequested
				? {
					top           : labelOptions.top ?? 10,
					minConfidence : labelOptions.minConfidence ?? 0.01,
				}
				: false,
			faces      : facesRequested ? faceOptions : false,
			humans     : humansRequested,
			animals    : animalsRequested,
			barcodes   : barcodesRequested,
			saliency   : saliencyRequested,
			aesthetics : aestheticsRequested && major >= 15,
		} )
		: Promise.resolve( undefined )
	const palettePromise  = paletteRequested
		? getImagePalette( inputPath, paletteColors )
		: Promise.resolve( undefined )

	const [ analysis, palette ] = await Promise.all( [ analysisPromise, palettePromise ] )

	if ( palette ) result.palette = palette

	if ( analysis ) {

		if ( labelRequested ) result.labels = analysis.labels ?? []
		if ( ocrRequested && analysis.ocr ) result.ocr = analysis.ocr
		if ( facesRequested ) result.faces = analysis.faces ?? []
		if ( humansRequested ) result.humans = analysis.humans ?? []
		if ( animalsRequested ) result.animals = analysis.animals ?? []
		if ( barcodesRequested ) result.barcodes = analysis.barcodes ?? []
		if ( saliencyRequested ) result.saliency = analysis.saliency ?? []
		if ( aestheticsRequested && analysis.aesthetics ) result.aesthetics = analysis.aesthetics

	}

	return result

}
