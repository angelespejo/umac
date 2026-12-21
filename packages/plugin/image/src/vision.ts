import {
	ensureMacOSVersion,
	getMajorVersion,
	resolveImageInput,
	runJxa,
} from './jxa'
import {
	buildLayout,
	extractTables,
} from './layout'
import {
	ANALYZE_SCRIPT,
	OCR_LANGUAGES_SCRIPT,
} from './scripts'
import {
	DETECT_TYPES,
	type AestheticsScore,
	type AnimalDetection,
	type BarcodeDetection,
	type BoundingBox,
	type DetectOptions,
	type DetectResult,
	type DetectType,
	type Detection,
	type DocumentDetection,
	type FaceDetection,
	type HumanDetection,
	type ImageLabel,
	type LabelOptions,
	type OcrOptions,
	type OcrResult,
	type PixelBox,
	type PoseResult,
	type TextLine,
} from './types'

export type AnalysisOptions = {
	ocr?        : boolean | OcrOptions
	classify?   : boolean | LabelOptions
	faces?      : boolean | DetectOptions
	humans?     : boolean
	animals?    : boolean
	barcodes?   : boolean
	saliency?   : boolean
	document?   : boolean
	pose?       : boolean
	aesthetics? : boolean
}

export type AnalysisResult = {
	width       : number
	height      : number
	ocr?        : OcrResult
	labels?     : ImageLabel[]
	faces?      : FaceDetection[]
	humans?     : HumanDetection[]
	animals?    : AnimalDetection[]
	barcodes?   : BarcodeDetection[]
	saliency?   : Detection[]
	documents?  : DocumentDetection[]
	poses?      : PoseResult
	aesthetics? : AestheticsScore
}

type RawBox = {
	x      : number
	y      : number
	width  : number
	height : number
}

type RawDetection = {
	box        : RawBox
	confidence : number
}

type RawFace = RawDetection & {
	landmarks? : {
		confidence : number
		regions    : Record<string, number>
	}
	quality? : number
	roll?    : number
	yaw?     : number
	pitch?   : number
}

type RawAnimal = RawDetection & { labels: ImageLabel[] }
type RawBarcode = RawDetection & {
	symbology : string | null
	payload   : string | null
}
type RawDocument = RawDetection & {
	corners : DocumentDetection['corners']
}
type RawPoseJoint = {
	x          : number
	y          : number
	confidence : number
}
type RawPose = {
	joints : Record<string, RawPoseJoint>
}

type RawAnalysis = {
	width  : number
	height : number
	ocr?: {
		text  : string
		lines : ( RawDetection & { text: string } )[]
	}
	labels?    : ImageLabel[]
	faces?     : RawFace[]
	humans?    : RawDetection[]
	animals?   : RawAnimal[]
	barcodes?  : RawBarcode[]
	saliency?  : RawDetection[]
	documents? : RawDocument[]
	poses?: {
		body  : RawPose[]
		hands : RawPose[]
	}
	aesthetics? : AestheticsScore | null
}

const round = ( value: number, decimals: number ): number => {

	const factor = 10 ** decimals
	return Math.round( value * factor ) / factor

}

const normalizeConfidence = ( value: number ): number =>
	round( Math.max( 0, Math.min( 1, Number.isFinite( value ) ? value : 0 ) ), 4 )

const normalizeBox = ( raw: RawBox ): BoundingBox => ( {
	x      : round( raw.x, 6 ),
	y      : round( raw.y, 6 ),
	width  : round( raw.width, 6 ),
	height : round( raw.height, 6 ),
} )

const toPixelBox = ( box: BoundingBox, width: number, height: number ): PixelBox => ( {
	x      : Math.round( box.x * width ),
	y      : Math.round( box.y * height ),
	width  : Math.round( box.width * width ),
	height : Math.round( box.height * height ),
} )

const toDetection = (
	raw: RawDetection,
	width: number,
	height: number,
): Detection => {

	const box = normalizeBox( raw.box )

	return {
		confidence : normalizeConfidence( raw.confidence ),
		box,
		pixelBox   : toPixelBox( box, width, height ),
	}

}

const normalizeLabels = ( labels: ImageLabel[] ): ImageLabel[] =>
	labels.map( label => ( {
		label      : String( label.label ),
		confidence : normalizeConfidence( label.confidence ),
	} ) )

const normalizeOcr = (
	raw: NonNullable<RawAnalysis['ocr']>,
	inputPath: string,
	width: number,
	height: number,
): OcrResult => {

	const lines: TextLine[] = ( raw.lines ?? [] )
		.map( line => ( {
			...toDetection( line, width, height ),
			text : String( line.text ?? '' ),
		} ) )
		.sort( ( a, b ) => a.box.y - b.box.y || a.box.x - b.box.x || a.text.localeCompare( b.text ) )

	return {
		input : inputPath,
		width,
		height,
		text  : lines.map( line => line.text ).join( '\n' ),
		lines,
	}

}

const normalizeFaces = (
	faces: RawFace[],
	width: number,
	height: number,
): FaceDetection[] =>
	faces.map( face => {

		const detection: FaceDetection = toDetection( face, width, height )
		if ( face.landmarks ) detection.landmarks = face.landmarks
		if ( typeof face.quality === 'number' ) detection.quality = round( face.quality, 4 )
		if ( typeof face.roll === 'number' ) detection.roll = face.roll
		if ( typeof face.yaw === 'number' ) detection.yaw = face.yaw
		if ( typeof face.pitch === 'number' ) detection.pitch = face.pitch
		return detection

	} )

const normalizePoses = ( raw: RawPose[] | undefined ): RawPose[] =>
	( raw ?? [] ).map( observation => {

		const joints: Record<string, RawPoseJoint> = {}
		for ( const [ name, joint ] of Object.entries( observation.joints ?? {} ) ) {

			joints[name] = {
				x          : round( joint.x, 6 ),
				y          : round( joint.y, 6 ),
				confidence : normalizeConfidence( joint.confidence ),
			}

		}
		return { joints }

	} )

export const validateOcrOptions = ( options: OcrOptions = {} ): void => {

	if ( options.minHeight !== undefined ) {

		if ( !Number.isFinite( options.minHeight ) || options.minHeight < 0 || options.minHeight > 1 )
			throw new Error( 'OCR minimum text height must be a number between 0 and 1.' )

	}

	if ( options.lang && options.lang.some( lang => !lang.trim() ) )
		throw new Error( 'OCR language identifiers cannot be empty.' )

}

/**
 * Runs the Vision analysis script and normalizes its output.
 *
 * @param   {string}                  inputPath - Resolved image path.
 * @param   {AnalysisOptions}         options   - Analyses to run.
 * @returns {Promise<AnalysisResult>}           Normalized analysis result.
 */
export const runAnalysis = async (
	inputPath: string,
	options: AnalysisOptions,
): Promise<AnalysisResult> => {

	const raw                    = await runJxa<RawAnalysis>( ANALYZE_SCRIPT, [ inputPath, JSON.stringify( options ) ] )
	const result: AnalysisResult = {
		width  : raw.width,
		height : raw.height,
	}

	if ( raw.ocr ) result.ocr = normalizeOcr( raw.ocr, inputPath, raw.width, raw.height )
	if ( options.ocr && typeof options.ocr === 'object' && result.ocr ) {

		if ( options.ocr.layout ) result.ocr.layout = buildLayout( result.ocr.lines )
		if ( options.ocr.tables ) result.ocr.tables = extractTables( result.ocr.lines )

	}

	if ( raw.labels ) result.labels = normalizeLabels( raw.labels )

	if ( raw.faces ) {

		result.faces = normalizeFaces( raw.faces, raw.width, raw.height )

	}

	if ( raw.humans ) {

		result.humans = raw.humans.map( human => toDetection( human, raw.width, raw.height ) )

	}

	if ( raw.animals ) {

		result.animals = raw.animals.map( animal => ( {
			...toDetection( animal, raw.width, raw.height ),
			labels : normalizeLabels( animal.labels ?? [] ),
		} ) )

	}

	if ( raw.barcodes ) {

		result.barcodes = raw.barcodes.map( barcode => ( {
			...toDetection( barcode, raw.width, raw.height ),
			symbology : barcode.symbology ?? null,
			payload   : barcode.payload ?? null,
		} ) )

	}

	if ( raw.saliency ) {

		result.saliency = raw.saliency.map( saliency => toDetection( saliency, raw.width, raw.height ) )

	}

	if ( raw.documents ) {

		result.documents = raw.documents
			.filter( document => document.confidence > 0 )
			.map( document => ( {
				...toDetection( document, raw.width, raw.height ),
				corners : document.corners,
			} ) )

	}

	if ( raw.poses ) {

		result.poses = {
			body  : normalizePoses( raw.poses.body ),
			hands : normalizePoses( raw.poses.hands ),
		}

	}

	if ( raw.aesthetics ) result.aesthetics = {
		score     : round( raw.aesthetics.score, 4 ),
		isUtility : Boolean( raw.aesthetics.isUtility ),
	}

	return result

}

/**
 * Extracts all readable text from an image using Apple's Vision OCR.
 *
 * @param   {string}             input     - Input image path.
 * @param   {OcrOptions}         [options] - OCR options.
 * @returns {Promise<OcrResult>}           Extracted text and line data.
 */
export const ocrImage = async (
	input: string,
	options: OcrOptions = {},
): Promise<OcrResult> => {

	validateOcrOptions( options )
	const inputPath = await resolveImageInput( input )
	const version   = await ensureMacOSVersion( 'OCR', 12 )

	if ( options.autoLanguage && getMajorVersion( version ) < 13 )
		throw new Error( `Automatic language detection requires macOS 13 or later (detected macOS ${version}).` )

	const analysis = await runAnalysis( inputPath, { ocr: options } )
	const result   = analysis.ocr ?? {
		input  : inputPath,
		width  : analysis.width,
		height : analysis.height,
		text   : '',
		lines  : [],
	}

	if ( options.layout ) result.layout = buildLayout( result.lines )
	if ( options.tables ) result.tables = extractTables( result.lines )

	return result

}

/**
 * Lists the languages supported by Apple's OCR.
 *
 * @param   {boolean}           [fast] - Use the fast recognition level.
 * @returns {Promise<string[]>}        Supported language identifiers.
 */
export const listOcrLanguages = async ( fast = false ): Promise<string[]> => {

	await ensureMacOSVersion( 'OCR', 12 )

	return runJxa<string[]>( OCR_LANGUAGES_SCRIPT, [ fast ? 'true' : 'false' ] )

}

export const normalizeDetectTypes = (
	types: DetectType | DetectType[] | 'all',
): DetectType[] => {

	const list   = types === 'all' ? [ ...DETECT_TYPES ] : Array.isArray( types ) ? types : [ types ]
	const unique = [ ...new Set( list ) ]

	if ( !unique.length ) throw new Error( `Please specify at least one detection type. Available: ${DETECT_TYPES.join( ', ' )}` )

	for ( const type of unique ) {

		if ( !( DETECT_TYPES as readonly string[] ).includes( type ) )
			throw new Error( `Unknown detection type: ${type}. Available: ${DETECT_TYPES.join( ', ' )}` )

	}

	return unique

}

/**
 * Detects faces, people, animals, barcodes, salient regions, documents or poses.
 *
 * @param   {string}                            input     - Input image path.
 * @param   {DetectType | DetectType[] | 'all'} types     - Detector(s) to run.
 * @param   {DetectOptions}                     [options] - Detector options.
 * @returns {Promise<DetectResult>}                       Detection results.
 */
export const detectImage = async (
	input: string,
	types: DetectType | DetectType[] | 'all',
	options: DetectOptions = {},
): Promise<DetectResult> => {

	const typeList  = normalizeDetectTypes( types )
	const inputPath = await resolveImageInput( input )
	await ensureMacOSVersion( 'Image detection', 12 )

	const has      = new Set( typeList )
	const analysis = await runAnalysis( inputPath, {
		faces    : has.has( 'faces' ) ? options : false,
		humans   : has.has( 'humans' ),
		animals  : has.has( 'animals' ),
		barcodes : has.has( 'barcodes' ),
		saliency : has.has( 'saliency' ),
		document : has.has( 'document' ),
		pose     : has.has( 'pose' ),
	} )

	const result: DetectResult = {
		input  : inputPath,
		width  : analysis.width,
		height : analysis.height,
	}

	if ( has.has( 'faces' ) ) result.faces = analysis.faces ?? []
	if ( has.has( 'humans' ) ) result.humans = analysis.humans ?? []
	if ( has.has( 'animals' ) ) result.animals = analysis.animals ?? []
	if ( has.has( 'barcodes' ) ) result.barcodes = analysis.barcodes ?? []
	if ( has.has( 'saliency' ) ) result.saliency = analysis.saliency ?? []
	if ( has.has( 'document' ) ) result.documents = analysis.documents ?? []
	if ( has.has( 'pose' ) ) result.poses = analysis.poses ?? {
		body  : [],
		hands : [],
	}

	return result

}
