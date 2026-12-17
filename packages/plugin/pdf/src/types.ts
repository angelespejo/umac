export type PageSpec = string | number[]

export type PdfPermissions = {
	printing             : boolean
	copying              : boolean
	documentChanges      : boolean
	documentAssembly     : boolean
	contentAccessibility : boolean
	commenting           : boolean
	formFieldEntry       : boolean
}

export type PdfMetadata = {
	title            : string | null
	author           : string | null
	subject          : string | null
	keywords         : string[]
	creator          : string | null
	producer         : string | null
	creationDate     : string | null
	modificationDate : string | null
}

export type PdfMetadataFields = {
	title?    : string | null
	author?   : string | null
	subject?  : string | null
	keywords? : string[] | null
	creator?  : string | null
	producer? : string | null
}

export type PdfPageInfo = {
	index    : number
	width    : number
	height   : number
	rotation : number
	label    : string | null
}

export type PdfInfo = {
	input        : string
	fileSize     : number
	pageCount    : number
	encrypted    : boolean
	locked       : boolean
	majorVersion : number | null
	minorVersion : number | null
	permissions  : PdfPermissions | null
	metadata     : PdfMetadata
	pages        : PdfPageInfo[]
}

export type PdfTextPage = {
	page : number
	text : string
	ocr  : boolean
}

export type PdfTextResult = {
	input     : string
	pageCount : number
	pages     : PdfTextPage[]
	text      : string
}

export type PdfSearchMatch = {
	page   : number
	text   : string
	bounds : {
		x      : number
		y      : number
		width  : number
		height : number
	}
}

export type PdfSearchResult = {
	input   : string
	query   : string
	count   : number
	matches : PdfSearchMatch[]
}

export type PdfOutlineItem = {
	title    : string
	page     : number | null
	children : PdfOutlineItem[]
}

export type PdfOutlineResult = {
	input : string
	items : PdfOutlineItem[]
}

export type PdfMetadataWriteResult = {
	input    : string
	output   : string
	metadata : PdfMetadata
}

export type PdfMergeResult = {
	output : string
	pages  : number
	inputs : string[]
}

export type PdfSplitFile = {
	output : string
	pages  : number[]
}

export type PdfSplitResult = {
	input     : string
	pageCount : number
	files     : PdfSplitFile[]
}

export type PdfImageFormat = 'png' | 'jpeg'

export type PdfExtractFile = {
	page   : number
	output : string
	width  : number
	height : number
}

export type PdfExtractResult = {
	input  : string
	format : PdfImageFormat
	files  : PdfExtractFile[]
}

export type PdfFromImagesResult = {
	output    : string
	pageCount : number
	images    : number
}

export type PdfOptimizeOptions = {
	screen?          : boolean
	jpeg?            : boolean
	burnAnnotations? : boolean
	password?        : string
}

export type PdfOptimizeResult = {
	input        : string
	output       : string
	sizeBefore   : number
	sizeAfter    : number
	savedBytes   : number
	savedPercent : number
	options      : {
		screen          : boolean
		jpeg            : boolean
		burnAnnotations : boolean
	}
}

export type PdfEncryptOptions = {
	userPassword?  : string
	ownerPassword? : string
	permissions?   : number
	password?      : string
}

export type PdfDecryptOptions = {
	password? : string
}

export type PdfWatermarkPosition = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'tile'

export type PdfWatermarkOptions = {
	text?     : string
	image?    : string
	opacity?  : number
	position? : PdfWatermarkPosition
	rotation? : number
	fontSize? : number
	color?    : string
	pages?    : PageSpec
	tile?     : boolean
	password? : string
}

export type PdfWatermarkResult = {
	input  : string
	output : string
	pages  : number[]
	type   : 'text' | 'image'
}

export type PdfPasswordOptions = {
	password? : string
}

export type PdfTextOptions = PdfPasswordOptions & {
	pages?  : PageSpec
	ocr?    : boolean
	ocrAll? : boolean
	lang?   : string[]
}

export type PdfSearchOptions = PdfPasswordOptions & {
	pages?         : PageSpec
	caseSensitive? : boolean
}

export type PdfSplitOptions = PdfPasswordOptions & {
	pages? : PageSpec
	each?  : boolean
	chunk? : number
}

export type PdfExtractOptions = PdfPasswordOptions & {
	pages?      : PageSpec
	format?     : PdfImageFormat | 'jpg'
	dpi?        : number
	quality?    : number
	background? : string
}

export type PdfRotateOptions = PdfPasswordOptions & {
	pages? : PageSpec
}

export type PdfFromImagesOptions = {
	pageSize?   : 'fit' | 'a4' | 'letter'
	margin?     : number
	background? : string
}
