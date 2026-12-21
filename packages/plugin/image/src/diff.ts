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

export type ImageDiff = {
	output         : string
	width          : number
	height         : number
	meanDifference : number
	identical      : boolean
}

const DIFF_SCRIPT = `ObjC.import('Foundation');
ObjC.import('CoreImage');
ObjC.import('AppKit');
function isNil( value ) { return !value || ( typeof value.isNil === 'function' && value.isNil() ); }
function load( path ) {
	var image = $.CIImage.imageWithContentsOfURL( $.NSURL.fileURLWithPath( path ) );
	if ( isNil( image ) ) throw new Error( 'Could not load image: ' + path );
	return image;
}
function run( argv ) {
	var a = load( argv[0] );
	var b = load( argv[1] );
	var output = argv[2];
	var aw = Number( a.extent.size.width );
	var ah = Number( a.extent.size.height );
	var bw = Number( b.extent.size.width );
	var bh = Number( b.extent.size.height );
	if ( Math.round( aw ) !== Math.round( bw ) || Math.round( ah ) !== Math.round( bh ) ) {
		var scaleX = aw / bw;
		var scaleY = ah / bh;
		var scale = Math.min( scaleX, scaleY );
		var lanczos = $.CIFilter.filterWithName( 'CILanczosScaleTransform' );
		lanczos.setValueForKey( b, 'inputImage' );
		lanczos.setValueForKey( scale, 'inputScale' );
		lanczos.setValueForKey( scaleX / scaleY, 'inputAspectRatio' );
		b = lanczos.outputImage;
	}
	var diff = $.CIFilter.filterWithName( 'CIDifferenceBlendMode' );
	diff.setValueForKey( a, 'inputImage' );
	diff.setValueForKey( b, 'inputBackgroundImage' );
	var diffImage = diff.outputImage;
	var invert = $.CIFilter.filterWithName( 'CIColorInvert' );
	invert.setValueForKey( diffImage, 'inputImage' );
	var visual = invert.outputImage;
	var context = $.CIContext.context;
	var cg = context.createCGImageFromRect( visual, visual.extent );
	if ( isNil( cg ) ) throw new Error( 'Could not render diff image' );
	var rep = $.NSBitmapImageRep.alloc.initWithCGImage( cg );
	var data = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypePNG, $({}) );
	if ( isNil( data ) ) throw new Error( 'Could not encode diff image' );
	if ( !data.writeToURLAtomically( $.NSURL.fileURLWithPath( output ), true ) ) throw new Error( 'Could not write diff image: ' + output );
	var avgFilter = $.CIFilter.filterWithName( 'CIAreaAverage' );
	avgFilter.setValueForKey( diffImage, 'inputImage' );
	avgFilter.setValueForKey( $.CIVector.vectorWithCGRect( a.extent ), 'inputExtent' );
	var avgImage = avgFilter.outputImage;
	var mean = 0;
	try {
		var avgCG = context.createCGImageFromRect( avgImage, $.CGRectMake( 0, 0, 1, 1 ) );
		var avgRep = $.NSBitmapImageRep.alloc.initWithCGImage( avgCG );
		var color = avgRep.colorAtX( 0, 0 );
		if ( !isNil( color ) ) {
			var srgb = color.colorUsingColorSpace( $.NSColorSpace.sRGBColorSpace );
			if ( !isNil( srgb ) ) mean = ( Number( srgb.redComponent ) + Number( srgb.greenComponent ) + Number( srgb.blueComponent ) ) / 3 * 100;
		}
	}
	catch ( error ) {}
	return JSON.stringify( {
		width: Math.round( aw ),
		height: Math.round( ah ),
		meanDifference: Math.round( mean * 100 ) / 100
	} );
}
`

export const diffImages = async (
	inputA: string,
	inputB: string,
	output?: string,
): Promise<ImageDiff> => {

	const a = await resolveImageInput( inputA )
	const b = await resolveImageInput( inputB )
	if ( !output ) throw new Error( 'Specify an output path for the diff image.' )
	let outputPath = validateHomeDir( output )
	if ( !getExtName( outputPath ) ) outputPath = `${outputPath}.png`
	await ensureDir( getDirName( outputPath ) )

	const result = await runJxa<{
		width          : number
		height         : number
		meanDifference : number
	}>( DIFF_SCRIPT, [
		a,
		b,
		outputPath,
	] ).catch( error => {

		const message = error instanceof Error ? parseJxaError( error.message ) : String( error )
		throw new Error( message || 'Could not render image diff.' )

	} )

	if ( !( await existsFile( outputPath ) ) ) throw new Error( `Diff image was not written: ${outputPath}` )

	return {
		output         : outputPath,
		width          : result.width,
		height         : result.height,
		meanDifference : result.meanDifference,
		identical      : ( result.meanDifference ?? 0 ) === 0,
	}

}
