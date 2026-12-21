/** Normalized bounding box (0-1), origin at the top-left corner. */
export type BoundingBox = {
	x      : number
	y      : number
	width  : number
	height : number
}

/** Bounding box in image pixels, origin at the top-left corner. */
export type PixelBox = {
	x      : number
	y      : number
	width  : number
	height : number
}

export type Detection = {
	confidence : number
	box        : BoundingBox
	pixelBox   : PixelBox
}

export type ImageLabel = {
	label      : string
	confidence : number
}

export type TextLine = Detection & {
	text : string
}

export type FaceLandmarks = {
	confidence : number
	/** Number of points per landmark region. */
	regions    : Record<string, number>
}

export type FaceDetection = Detection & {
	landmarks? : FaceLandmarks
	quality?   : number
	roll?      : number
	yaw?       : number
	pitch?     : number
}

export type HumanDetection = Detection

export type AnimalDetection = Detection & {
	labels : ImageLabel[]
}

export type BarcodeDetection = Detection & {
	symbology : string | null
	payload   : string | null
}

export type DocumentDetection = Detection & {
	corners : {
		topLeft     : { x : number
			y                : number }
		topRight    : { x : number
			y                : number }
		bottomRight : { x : number
			y                : number }
		bottomLeft  : { x : number
			y                : number }
	}
}

export type PoseJoint = {
	x          : number
	y          : number
	confidence : number
}

export type PoseObservation = {
	joints : Record<string, PoseJoint>
}

export type PoseResult = {
	body  : PoseObservation[]
	hands : PoseObservation[]
}

export type AestheticsScore = {
	score     : number
	isUtility : boolean
}

export type PaletteColor = {
	hex    : string
	rgb    : [ number, number, number ]
	/** Proportion of the sampled image (0-1). */
	weight : number
}

export type OcrTable = {
	rows     : string[][]
	columns  : number
	rowCount : number
	box       : {
		x      : number
		y      : number
		width  : number
		height : number
	}
}

export type OcrLayout = {
	lines : {
		row      : number
		column   : number
		text     : string
		pixelBox : PixelBox
	}[]
	rows    : number
	columns : number
}

export type OcrOptions = {
	/** Recognition language identifiers, e.g. `[ 'es-ES', 'en-US' ]`. */
	lang?         : string[]
	/** Prefer speed over accuracy. */
	fast?         : boolean
	/** Enable language correction (default `true`). */
	correction?   : boolean
	/** Extra words that may appear in the image. */
	customWords?  : string[]
	/** Minimum text height relative to the image height (0-1). */
	minHeight?    : number
	/** Automatic language detection (macOS 13+). */
	autoLanguage? : boolean
	/** Include row/column layout information. */
	layout?       : boolean
	/** Include extracted tables. */
	tables?       : boolean
}

export type OcrResult = {
	input   : string
	width   : number
	height  : number
	text    : string
	lines   : TextLine[]
	layout? : OcrLayout
	tables? : OcrTable[]
}

export type EnhanceResult = {
	input  : string
	output : string
	width  : number
	height : number
	scale  : number
}

export const DETECT_TYPES = [
	'faces',
	'humans',
	'animals',
	'barcodes',
	'saliency',
	'document',
	'pose',
] as const

export type DetectType = typeof DETECT_TYPES[number]

export type DetectOptions = {
	/** Include facial landmark regions (point counts per region). */
	landmarks? : boolean
	/** Include face capture quality scores. */
	quality?   : boolean
}

export type DetectResult = {
	input      : string
	width      : number
	height     : number
	faces?     : FaceDetection[]
	humans?    : HumanDetection[]
	animals?   : AnimalDetection[]
	barcodes?  : BarcodeDetection[]
	saliency?  : Detection[]
	documents? : DocumentDetection[]
	poses?     : PoseResult
}

export type ImageMetadata = {
	input          : string
	fileSize       : number
	width          : number
	height         : number
	format         : string
	typeIdentifier : string
	colorModel     : string | null
	depth          : number | null
	hasAlpha       : boolean | null
	dpi            : { x : number
		y                   : number } | null
	orientation : number | null
	profile     : string | null
	exif        : Record<string, unknown>
	gps         : Record<string, unknown>
	tiff        : Record<string, unknown>
}

export type LabelOptions = {
	top?           : number
	minConfidence? : number
}

export type DescribeOptions = {
	topLabels?     : number
	minConfidence? : number
	colors?        : number
	ocr?           : OcrOptions
	faces?         : DetectOptions
}

export type ImageDescription = {
	input    : string
	metadata : ImageMetadata
	labels   : ImageLabel[]
	palette  : PaletteColor[]
	ocr        : {
		text  : string
		lines : TextLine[]
	}
	faces       : FaceDetection[]
	humans      : HumanDetection[]
	animals     : AnimalDetection[]
	barcodes    : BarcodeDetection[]
	saliency    : Detection[]
	aesthetics? : AestheticsScore
	summary     : string
}

export type InfoOptions = {
	palette?    : boolean | { colors?: number }
	describe?   : boolean | DescribeOptions
	labels?     : boolean | LabelOptions
	ocr?        : boolean | OcrOptions
	faces?      : boolean | DetectOptions
	humans?     : boolean
	animals?    : boolean
	barcodes?   : boolean
	saliency?   : boolean
	aesthetics? : boolean
	all?        : boolean
}

export type ImageInfoResult = ImageMetadata & {
	palette?     : PaletteColor[]
	labels?      : ImageLabel[]
	ocr?         : OcrResult
	faces?       : FaceDetection[]
	humans?      : HumanDetection[]
	animals?     : AnimalDetection[]
	barcodes?    : BarcodeDetection[]
	saliency?    : Detection[]
	aesthetics?  : AestheticsScore
	description? : ImageDescription
}

export type ComparePair = {
	a          : string
	b          : string
	distance   : number
	similarity : number
}

export type CompareDiff = {
	output         : string
	width          : number
	height         : number
	meanDifference : number
	identical      : boolean
}

export type CompareResult = {
	images      : string[]
	comparisons : ComparePair[]
	diff?       : CompareDiff
}

export type ConvertCrop = {
	width  : number
	height : number
	x?     : number
	y?     : number
}

export type ConvertOptions = {
	format?  : string
	quality? : number
	width?   : number
	height?  : number
	max?     : number
	fit?     : 'contain' | 'cover' | 'stretch'
	crop?    : ConvertCrop
	rotate?  : number
	flip?    : 'horizontal' | 'vertical'
	pad?           : { width : number
		height                  : number }
	background?    : string
	stripMetadata? : boolean
}

export type ConvertResult = {
	input  : string
	output : string
	width  : number
	height : number
	format : string
}

export type BlurFacesOptions = {
	style?    : 'pixelate' | 'blur'
	strength? : number
	margin?   : number
}

export type BlurFacesResult = {
	input  : string
	output : string
	faces  : number
}

export type QrOptions = {
	size?            : number
	margin?          : number
	errorCorrection? : 'L' | 'M' | 'Q' | 'H'
}

export type QrResult = {
	text            : string
	output          : string
	size            : number
	errorCorrection : string
}

export type IconResult = {
	input  : string
	output : string
	sizes  : number[]
}

export type AnnotateResult = {
	input  : string
	output : string
	width  : number
	height : number
	count  : number
}

export type RemoveBackgroundResult = {
	/** Resolved absolute input image path. */
	input  : string
	/** Resolved absolute output PNG path. */
	output : string
}
