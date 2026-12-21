import {
	ensureDir,
	existsFile,
	getDirName,
	getExtName,
	validateHomeDir,
} from '@umac-js/utils'

import {
	parseJxaError,
	resolveImageInput,
	runJxa,
} from './jxa'

export type Annotation
	= | {
		type    : 'rect'
		x       : number
		y       : number
		width   : number
		height  : number
		color?  : string
		fill?   : boolean
		stroke? : number
	}
	| {
		type      : 'text'
		text      : string
		x         : number
		y         : number
		color?    : string
		fontSize? : number
	}
	| {
		type    : 'arrow'
		x1      : number
		y1      : number
		x2      : number
		y2      : number
		color?  : string
		stroke? : number
	}

export type AnnotateOptions = {
	color?       : string
	fontSize?    : number
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	annotations? : any[]
}

export type AnnotateResult = {
	input  : string
	output : string
	width  : number
	height : number
	count  : number
}

const ANNOTATE_SCRIPT = `ObjC.import('AppKit');
ObjC.import('Foundation');
function isNil( value ) { return !value || ( typeof value.isNil === 'function' && value.isNil() ); }
function parseColor( hex, fallback ) {
	var raw = String( hex || fallback || '#ff3b30' ).replace( '#', '' );
	if ( raw.length === 3 ) raw = raw.split( '' ).map( function( c ) { return c + c; } ).join( '' );
	if ( raw.length !== 6 ) raw = 'ff3b30';
	var r = parseInt( raw.slice( 0, 2 ), 16 ) / 255;
	var g = parseInt( raw.slice( 2, 4 ), 16 ) / 255;
	var b = parseInt( raw.slice( 4, 6 ), 16 ) / 255;
	return $.NSColor.colorWithSRGBRedGreenBlueAlpha( r, g, b, 1 );
}
function run( argv ) {
	var input = argv[0];
	var output = argv[1];
	var options = JSON.parse( argv[2] || '{}' );
	var image = $.NSImage.alloc.initWithContentsOfFile( input );
	if ( isNil( image ) ) throw new Error( 'Could not load input image: ' + input );
	var size = image.size;
	var width = Math.round( Number( size.width ) );
	var height = Math.round( Number( size.height ) );
	if ( width < 1 || height < 1 ) throw new Error( 'Invalid image dimensions' );
	var rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel( null, width, height, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0 );
	var context = $.NSGraphicsContext.graphicsContextWithBitmapImageRep( rep );
	$.NSGraphicsContext.setCurrentContext( context );
	image.drawInRectFromRectOperationFraction( $.NSMakeRect( 0, 0, width, height ), $.NSZeroRect, 2, 1.0 );
	var annotations = options.annotations || [];
	var defaultColor = options.color || '#ff3b30';
	var defaultFontSize = options.fontSize || Math.max( 14, Math.round( height / 30 ) );
	for ( var i = 0; i < annotations.length; i++ ) {
		var item = annotations[i];
		var color = parseColor( item.color, defaultColor );
		if ( item.type === 'rect' ) {
			var rx = Number( item.x );
			var ry = height - Number( item.y ) - Number( item.height );
			var rect = $.NSMakeRect( rx, ry, Number( item.width ), Number( item.height ) );
			var path = $.NSBezierPath.bezierPathWithRect( rect );
			path.setLineWidth( Number( item.stroke || 3 ) );
			if ( item.fill ) {
				color.setFill;
				path.fill;
			}
			else {
				color.setStroke;
				path.stroke;
			}
		}
		else if ( item.type === 'text' ) {
			var fontSize = Number( item.fontSize || defaultFontSize );
			var font = $.NSFont.boldSystemFontOfSize( fontSize );
			var attrs = $.NSMutableDictionary.alloc.init;
			attrs.setObjectForKey( font, $.NSFontAttributeName );
			attrs.setObjectForKey( color, $.NSForegroundColorAttributeName );
			var px = Number( item.x );
			var py = height - Number( item.y ) - fontSize;
			$( String( item.text ) ).drawAtPointWithAttributes( $.NSMakePoint( px, py ), attrs );
		}
		else if ( item.type === 'arrow' ) {
			var x1 = Number( item.x1 );
			var y1 = height - Number( item.y1 );
			var x2 = Number( item.x2 );
			var y2 = height - Number( item.y2 );
			color.setStroke;
			var line = $.NSBezierPath.bezierPath;
			line.setLineWidth( Number( item.stroke || 3 ) );
			line.moveToPoint( $.NSMakePoint( x1, y1 ) );
			line.lineToPoint( $.NSMakePoint( x2, y2 ) );
			line.stroke;
			var angle = Math.atan2( y2 - y1, x2 - x1 );
			var head = Math.max( 10, Number( item.stroke || 3 ) * 4 );
			var headPath = $.NSBezierPath.bezierPath;
			headPath.moveToPoint( $.NSMakePoint( x2, y2 ) );
			headPath.lineToPoint( $.NSMakePoint( x2 - head * Math.cos( angle - 0.5 ), y2 - head * Math.sin( angle - 0.5 ) ) );
			headPath.moveToPoint( $.NSMakePoint( x2, y2 ) );
			headPath.lineToPoint( $.NSMakePoint( x2 - head * Math.cos( angle + 0.5 ), y2 - head * Math.sin( angle + 0.5 ) ) );
			headPath.setLineWidth( Number( item.stroke || 3 ) );
			headPath.stroke;
		}
	}
	var ext = output.toLowerCase();
	var type = $.NSBitmapImageFileTypePNG;
	if ( ext.endsWith( '.jpg' ) || ext.endsWith( '.jpeg' ) ) type = $.NSBitmapImageFileTypeJPEG;
	var data = rep.representationUsingTypeProperties( type, $( { NSImageCompressionFactor: 0.92 } ) );
	if ( isNil( data ) ) throw new Error( 'Could not encode output image' );
	if ( !data.writeToURLAtomically( $.NSURL.fileURLWithPath( output ), true ) ) throw new Error( 'Could not write output file: ' + output );
	return JSON.stringify( { width: width, height: height, count: annotations.length } );
}
`

export const annotateImage = async (
	input: string,
	output?: string,
	options: AnnotateOptions = {},
): Promise<AnnotateResult> => {

	const inputPath   = await resolveImageInput( input )
	const annotations = ( options.annotations ?? [] ) as Annotation[]
	if ( !annotations.length ) throw new Error( 'Specify at least one annotation (--rect, --text or --arrow).' )

	let outputPath = output ? validateHomeDir( output ) : inputPath.replace( /(\.[^.]+)?$/, '-annotated.png' )
	if ( !getExtName( outputPath ) ) outputPath = `${outputPath}.png`
	await ensureDir( getDirName( outputPath ) )

	const result = await runJxa<{
		width  : number
		height : number
		count  : number
	}>( ANNOTATE_SCRIPT, [
		inputPath,
		outputPath,
		JSON.stringify( {
			color    : options.color,
			fontSize : options.fontSize,
			annotations,
		} ),
	] ).catch( error => {

		const message = error instanceof Error ? parseJxaError( error.message ) : String( error )
		throw new Error( message || 'Could not annotate image.' )

	} )

	if ( !( await existsFile( outputPath ) ) ) throw new Error( `Annotated image was not written: ${outputPath}` )

	return {
		input  : inputPath,
		output : outputPath,
		width  : result.width,
		height : result.height,
		count  : result.count,
	}

}
