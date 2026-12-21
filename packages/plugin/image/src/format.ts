import { formatBytes } from '@umac-js/utils'

import type {
	AnimalDetection,
	AestheticsScore,
	BarcodeDetection,
	CompareResult,
	DetectResult,
	Detection,
	DocumentDetection,
	FaceDetection,
	HumanDetection,
	ImageDescription,
	ImageInfoResult,
	ImageLabel,
	ImageMetadata,
	OcrResult,
	PaletteColor,
	PoseResult,
	TextLine,
} from './types'

const formatPercent = ( value: number ): string => `${( value * 100 ).toFixed( 1 )}%`

const formatBox = ( box: {
	x      : number
	y      : number
	width  : number
	height : number
} ): string => `[${box.x},${box.y} ${box.width}x${box.height}]`

const formatRecord = ( record: Record<string, unknown> ): string =>
	Object.entries( record )
		.map( ( [ key, value ] ) => {

			const formatted = value && typeof value === 'object' ? JSON.stringify( value ) : String( value )
			return `${key}=${formatted}`

		} )
		.join( ', ' )

export const formatMetadataLines = ( metadata: ImageMetadata ): string[] => {

	const lines = [
		`Input: ${metadata.input}`,
		`Dimensions: ${metadata.width}x${metadata.height}`,
		`Format: ${metadata.format}${metadata.typeIdentifier ? ` (${metadata.typeIdentifier})` : ''}`,
		`File size: ${formatBytes( metadata.fileSize )}`,
	]

	const colorParts: string[] = []
	if ( metadata.colorModel ) colorParts.push( metadata.colorModel )
	if ( metadata.depth !== null ) colorParts.push( `${metadata.depth}-bit` )
	if ( metadata.hasAlpha !== null ) colorParts.push( `alpha: ${metadata.hasAlpha ? 'yes' : 'no'}` )
	if ( colorParts.length ) lines.push( `Color: ${colorParts.join( ', ' )}` )
	if ( metadata.dpi ) lines.push( `DPI: ${metadata.dpi.x} x ${metadata.dpi.y}` )
	if ( metadata.profile ) lines.push( `Profile: ${metadata.profile}` )
	if ( metadata.orientation !== null ) lines.push( `Orientation: ${metadata.orientation}` )
	if ( Object.keys( metadata.exif ).length ) lines.push( `EXIF: ${formatRecord( metadata.exif )}` )
	if ( Object.keys( metadata.gps ).length ) lines.push( `GPS: ${formatRecord( metadata.gps )}` )
	if ( Object.keys( metadata.tiff ).length ) lines.push( `TIFF: ${formatRecord( metadata.tiff )}` )

	return lines

}

export const formatPaletteLines = (
	palette: PaletteColor[],
	empty = false,
): string[] => {

	if ( !palette.length ) return empty ? [ 'Palette: none' ] : []

	return [ 'Palette:', ...palette.map( color => `  - ${color.hex} (${formatPercent( color.weight )})` ) ]

}

export const formatLabelLines = (
	labels: ImageLabel[],
	empty = false,
): string[] => {

	if ( !labels.length ) return empty ? [ 'Labels: none' ] : []

	return [ 'Labels:', ...labels.map( label => `  - ${label.label} (${formatPercent( label.confidence )})` ) ]

}

export const formatOcrLines = (
	ocr: {
		text  : string
		lines : TextLine[]
	},
	empty = false,
): string[] => {

	if ( !ocr.lines.length ) return empty ? [ 'Text: none' ] : []

	return [ `Text (${ocr.lines.length} line(s)):`, ...ocr.lines.map( line => `  - ${line.text} (${formatPercent( line.confidence )}) ${formatBox( line.pixelBox )}` ) ]

}

export const formatFaceLines = (
	faces: FaceDetection[],
	empty = false,
): string[] => {

	if ( !faces.length ) return empty ? [ 'Faces: none' ] : []

	const lines = [ `Faces (${faces.length}):` ]

	for ( const face of faces ) {

		const details: string[] = []
		if ( typeof face.quality === 'number' ) details.push( `quality ${formatPercent( face.quality )}` )
		if ( face.landmarks ) details.push( `landmarks ${Object.keys( face.landmarks.regions ).length} regions` )
		const suffix = details.length ? ` (${details.join( ', ' )})` : ''
		lines.push( `  - ${formatBox( face.pixelBox )} confidence ${formatPercent( face.confidence )}${suffix}` )

	}

	return lines

}

export const formatHumanLines = (
	humans: HumanDetection[],
	empty = false,
): string[] => {

	if ( !humans.length ) return empty ? [ 'Humans: none' ] : []

	return [ `Humans (${humans.length}):`, ...humans.map( human => `  - ${formatBox( human.pixelBox )} confidence ${formatPercent( human.confidence )}` ) ]

}

export const formatAnimalLines = (
	animals: AnimalDetection[],
	empty = false,
): string[] => {

	if ( !animals.length ) return empty ? [ 'Animals: none' ] : []

	return [
		`Animals (${animals.length}):`,
		...animals.map( animal => {

			const labels = animal.labels
				.map( label => `${label.label} (${formatPercent( label.confidence )})` )
				.join( ', ' )
			return `  - ${formatBox( animal.pixelBox )}${labels ? ` ${labels}` : ''}`

		} ),
	]

}

export const formatBarcodeLines = (
	barcodes: BarcodeDetection[],
	empty = false,
): string[] => {

	if ( !barcodes.length ) return empty ? [ 'Barcodes: none' ] : []

	return [
		`Barcodes (${barcodes.length}):`,
		...barcodes.map( barcode => {

			const payload = barcode.payload ?? '(no payload)'
			const type    = barcode.symbology ? ` [${barcode.symbology}]` : ''
			return `  - ${payload}${type} ${formatBox( barcode.pixelBox )}`

		} ),
	]

}

export const formatSaliencyLines = (
	saliency: Detection[],
	empty = false,
): string[] => {

	if ( !saliency.length ) return empty ? [ 'Salient regions: none' ] : []

	return [ `Salient regions (${saliency.length}):`, ...saliency.map( region => `  - ${formatBox( region.pixelBox )} confidence ${formatPercent( region.confidence )}` ) ]

}

export const formatDocumentLines = (
	documents: DocumentDetection[],
	empty = false,
): string[] => {

	if ( !documents.length ) return empty ? [ 'Documents: none' ] : []

	return [ `Documents (${documents.length}):`, ...documents.map( document => `  - ${formatBox( document.pixelBox )} confidence ${formatPercent( document.confidence )}` ) ]

}

export const formatPoseLines = (
	poses: PoseResult,
	empty = false,
): string[] => {

	const total = poses.body.length + poses.hands.length
	if ( !total ) return empty ? [ 'Poses: none' ] : []

	return [ `Poses: body ${poses.body.length}, hands ${poses.hands.length}` ]

}

export const formatAestheticsLines = ( aesthetics: AestheticsScore ): string[] => [ `Aesthetics: score ${aesthetics.score.toFixed( 2 )}${aesthetics.isUtility ? ' (utility image)' : ''}` ]

const formatDescriptionLines = ( description: ImageDescription ): string[] => {

	const lines: string[] = [
		'',
		`Description: ${description.summary}`,
		'',
		...formatLabelLines( description.labels, true ),
		'',
		...formatPaletteLines( description.palette, true ),
		'',
		...formatOcrLines( description.ocr, true ),
	]

	const sections = [
		formatFaceLines( description.faces ),
		formatHumanLines( description.humans ),
		formatAnimalLines( description.animals ),
		formatBarcodeLines( description.barcodes ),
		formatSaliencyLines( description.saliency ),
	]

	for ( const section of sections ) {

		if ( !section.length ) continue
		lines.push( '', ...section )

	}

	if ( description.aesthetics ) lines.push( '', ...formatAestheticsLines( description.aesthetics ) )

	return lines

}

export const formatInfo = ( info: ImageInfoResult ): string => {

	const lines = formatMetadataLines( info )

	if ( info.description ) return [ ...lines, ...formatDescriptionLines( info.description ) ].join( '\n' )

	const sections: string[][] = []

	if ( info.labels ) sections.push( formatLabelLines( info.labels, true ) )
	if ( info.palette ) sections.push( formatPaletteLines( info.palette, true ) )
	if ( info.ocr ) sections.push( formatOcrLines( info.ocr, true ) )
	if ( info.faces ) sections.push( formatFaceLines( info.faces, true ) )
	if ( info.humans ) sections.push( formatHumanLines( info.humans, true ) )
	if ( info.animals ) sections.push( formatAnimalLines( info.animals, true ) )
	if ( info.barcodes ) sections.push( formatBarcodeLines( info.barcodes, true ) )
	if ( info.saliency ) sections.push( formatSaliencyLines( info.saliency, true ) )
	if ( info.aesthetics ) sections.push( formatAestheticsLines( info.aesthetics ) )

	for ( const section of sections ) lines.push( '', ...section )

	return lines.join( '\n' )

}

export const formatOcr = ( ocr: OcrResult ): string => ocr.text

export const formatOcrBoxes = ( ocr: OcrResult ): string =>
	ocr.lines
		.map( line => `${formatBox( line.pixelBox )} ${formatPercent( line.confidence )} ${line.text}` )
		.join( '\n' )

export const formatOcrLayout = ( ocr: OcrResult ): string => {

	if ( !ocr.layout ) return ocr.text
	const rows: string[][] = Array.from( { length: ocr.layout.rows }, () => Array.from( { length: ocr.layout.columns }, () => '' ) )
	for ( const line of ocr.layout.lines ) rows[line.row][line.column] = line.text
	return rows.map( row => row.join( '\t' ) ).join( '\n' )

}

export const formatOcrTables = ( ocr: OcrResult ): string => {

	if ( !ocr.tables?.length ) return ''
	return ocr.tables.map( table => table.rows.map( row => row.join( '\t' ) ).join( '\n' ) ).join( '\n\n' )

}

export const formatDetect = ( result: DetectResult ): string => {

	const lines: string[]      = []
	const sections: string[][] = []

	if ( result.faces ) sections.push( formatFaceLines( result.faces, true ) )
	if ( result.humans ) sections.push( formatHumanLines( result.humans, true ) )
	if ( result.animals ) sections.push( formatAnimalLines( result.animals, true ) )
	if ( result.barcodes ) sections.push( formatBarcodeLines( result.barcodes, true ) )
	if ( result.saliency ) sections.push( formatSaliencyLines( result.saliency, true ) )
	if ( result.documents ) sections.push( formatDocumentLines( result.documents, true ) )
	if ( result.poses ) sections.push( formatPoseLines( result.poses, true ) )

	for ( const section of sections ) {

		if ( lines.length ) lines.push( '' )
		lines.push( ...section )

	}

	return lines.join( '\n' )

}

export const formatCompare = ( result: CompareResult ): string => {

	const lines = result.comparisons
		.map( comparison =>
			`${comparison.a} ↔ ${comparison.b}: distance ${comparison.distance.toFixed( 4 )}, similarity ${formatPercent( comparison.similarity )}`,
		)
	if ( result.diff ) lines.push( `diff: ${result.diff.output} (mean difference ${result.diff.meanDifference}%)${result.diff.identical ? ' — identical' : ''}` )
	return lines.join( '\n' )

}
