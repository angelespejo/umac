import {
	ensureDir,
	getDirName,
	getExtName,
	validateHomeDir,
} from '@umac-js/utils'
import { existsFile } from '@umac-js/utils'

import {
	parseJxaError,
	resolveImageInput,
	runJxa,
} from './jxa'

const ENHANCE_SCRIPT = `ObjC.import('Foundation');
ObjC.import('CoreImage');
ObjC.import('AppKit');
function isNil( value ) { return !value || ( typeof value.isNil === 'function' && value.isNil() ); }
function run( argv ) {
	var input = argv[0];
	var output = argv[1];
	var options = JSON.parse( argv[2] || '{}' );
	var url = $.NSURL.fileURLWithPath( input );
	var image = $.CIImage.imageWithContentsOfURL( url );
	if ( isNil( image ) ) throw new Error( 'Could not load input image: ' + input );
	var width = Math.round( Number( image.extent.size.width ) );
	var height = Math.round( Number( image.extent.size.height ) );
	var current = image;
	if ( options.denoise > 0 ) {
		var noise = $.CIFilter.filterWithName( 'CINoiseReduction' );
		noise.setValueForKey( current, 'inputImage' );
		noise.setValueForKey( options.denoise, 'inputNoiseLevel' );
		noise.setValueForKey( 0.4, 'inputSharpness' );
		current = noise.outputImage;
	}
	if ( options.sharpen > 0 ) {
		var sharpen = $.CIFilter.filterWithName( 'CIUnsharpMask' );
		sharpen.setValueForKey( current, 'inputImage' );
		sharpen.setValueForKey( options.sharpen, 'inputRadius' );
		sharpen.setValueForKey( 0.5, 'inputIntensity' );
		current = sharpen.outputImage;
	}
	if ( options.scale && options.scale !== 1 ) {
		var scale = $.CIFilter.filterWithName( 'CILanczosScaleTransform' );
		scale.setValueForKey( current, 'inputImage' );
		scale.setValueForKey( options.scale, 'inputScale' );
		scale.setValueForKey( 1, 'inputAspectRatio' );
		current = scale.outputImage;
	}
	var outURL = $.NSURL.fileURLWithPath( output );
	var context = $.CIContext.context;
	var cg = context.createCGImageFromRect( current, current.extent );
	if ( isNil( cg ) ) throw new Error( 'Could not render enhanced image' );
	var rep = $.NSBitmapImageRep.alloc.initWithCGImage( cg );
	var ext = output.toLowerCase();
	var type = $.NSBitmapImageFileTypePNG;
	if ( ext.endsWith( '.jpg' ) || ext.endsWith( '.jpeg' ) ) type = $.NSBitmapImageFileTypeJPEG;
	var data = rep.representationUsingTypeProperties( type, $({}) );
	if ( isNil( data ) ) throw new Error( 'Could not encode output image' );
	if ( !data.writeToURLAtomically( outURL, true ) ) throw new Error( 'Could not write output file: ' + output );
	return JSON.stringify( {
		width: Math.round( Number( current.extent.size.width ) ),
		height: Math.round( Number( current.extent.size.height ) ),
		scale: options.scale || 1
	} );
}
`

export type EnhanceOptions = {
	scale?   : number
	denoise? : number
	sharpen? : number
}

export type EnhanceResult = {
	input  : string
	output : string
	width  : number
	height : number
	scale  : number
}

export const enhanceImage = async (
	input: string,
	output?: string,
	options: EnhanceOptions = {},
): Promise<EnhanceResult> => {

	const inputPath = await resolveImageInput( input )
	const scale     = options.scale ?? 2
	const denoise   = options.denoise ?? 0
	const sharpen   = options.sharpen ?? 0

	if ( !Number.isFinite( scale ) || scale <= 0 || scale > 8 ) throw new Error( '--scale must be a number between 0 and 8.' )
	if ( !Number.isFinite( denoise ) || denoise < 0 || denoise > 1 ) throw new Error( '--denoise must be a number between 0 and 1.' )
	if ( !Number.isFinite( sharpen ) || sharpen < 0 || sharpen > 5 ) throw new Error( '--sharpen must be a number between 0 and 5.' )

	let outputPath = output ? validateHomeDir( output ) : inputPath.replace( /(\.[^.]+)?$/, '-enhanced.png' )
	if ( !getExtName( outputPath ) ) outputPath = `${outputPath}.png`
	await ensureDir( getDirName( outputPath ) )

	const result = await runJxa<{
		width  : number
		height : number
		scale  : number
	}>( ENHANCE_SCRIPT, [
		inputPath,
		outputPath,
		JSON.stringify( {
			scale,
			denoise,
			sharpen,
		} ),
	] ).catch( error => {

		const message = error instanceof Error ? parseJxaError( error.message ) : String( error )
		throw new Error( message || 'Could not enhance image.' )

	} )

	if ( !( await existsFile( outputPath ) ) ) throw new Error( `Enhanced image was not written: ${outputPath}` )

	return {
		input  : inputPath,
		output : outputPath,
		width  : result.width,
		height : result.height,
		scale  : result.scale,
	}

}
