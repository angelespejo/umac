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

import { annotateImage } from './annotate'
import { blurFaces }     from './blur-faces'
import { compareImages } from './compare'
import { convertImage }  from './convert'
import { diffImages }    from './diff'
import { enhanceImage }  from './enhance'
import { generateIcon }  from './icon'
import {
	describeImage,
	getImageInfo,
} from './info'
import {
	ensureMacOSVersion,
	parseJxaError,
	resolveImageInput,
} from './jxa'
import {
	getImagePalette, sampleImagePixels, extractPalette,
} from './palette'
import { generateQr } from './qr'
import {
	detectImage,
	listOcrLanguages,
	ocrImage,
} from './vision'

import type { AnnotateOptions } from './annotate'
import type { EnhanceOptions }  from './enhance'
import type {
	AnnotateResult,
	BlurFacesOptions,
	BlurFacesResult,
	CompareResult,
	ConvertOptions,
	ConvertResult,
	DescribeOptions,
	DetectOptions,
	DetectResult,
	DetectType,
	EnhanceResult,
	IconResult,
	ImageDescription,
	ImageInfoResult,
	InfoOptions,
	OcrOptions,
	OcrResult,
	PaletteColor,
	QrOptions,
	QrResult,
	RemoveBackgroundResult,
} from './types'

export {
	parseJxaError,
}

export const MIN_MACOS_VERSION = 14
export const OUTPUT_SUFFIX = '-no-bg'

export const JXA_SCRIPT = `ObjC.import('Foundation');
ObjC.import('Vision');
ObjC.import('CoreImage');
ObjC.import('AppKit');

function run(argv) {

	if ( argv.length < 2 ) throw new Error( 'Missing input or output path' );

	const inputPath = argv[0];
	const outputPath = argv[1];
	const inputURL = $.NSURL.fileURLWithPath( inputPath );
	const outputURL = $.NSURL.fileURLWithPath( outputPath );

	const inputImage = $.CIImage.imageWithContentsOfURL( inputURL );
	if ( inputImage.isNil() ) throw new Error( 'Could not load input image: ' + inputPath );

	const request = $.VNGenerateForegroundInstanceMaskRequest.alloc.init;
	const handler = $.VNImageRequestHandler.alloc.initWithCIImageOptions( inputImage, $({}) );
	const error = Ref();

	if ( !handler.performRequestsError( $([request]), error ) )
		throw new Error( 'Vision request failed: ' + error[0] );

	const result = request.results.firstObject;
	if ( result.isNil() ) throw new Error( 'No foreground subject was detected in the image' );

	const maskBuffer = result.generateScaledMaskForImageForInstancesFromRequestHandlerError(
		result.allInstances,
		handler,
		error
	);
	if ( !maskBuffer ) throw new Error( 'Could not generate foreground mask: ' + error[0] );

	const maskImage = $.CIImage.imageWithCVPixelBuffer( maskBuffer );
	const filter = $.CIFilter.filterWithName( 'CIBlendWithMask' );
	filter.setValueForKey( inputImage, 'inputImage' );
	filter.setValueForKey( maskImage, 'inputMaskImage' );
	filter.setValueForKey( $.CIImage.emptyImage, 'inputBackgroundImage' );

	const context = $.CIContext.context;
	const cgImage = context.createCGImageFromRect( filter.outputImage, inputImage.extent );
	if ( !cgImage ) throw new Error( 'Could not render output image' );

	const rep = $.NSBitmapImageRep.alloc.initWithCGImage( cgImage );
	const pngData = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypePNG, $({}) );
	if ( !pngData ) throw new Error( 'Could not encode PNG' );

	if ( !pngData.writeToURLAtomically( outputURL, true ) )
		throw new Error( 'Could not write output file: ' + outputPath );

	return outputPath;

}`

export class Image {

	#resolveOutput( inputPath: string, output?: string ): string {

		if ( !output ) {

			const dir  = getDirName( inputPath )
			const ext  = getExtName( inputPath )
			const base = getBaseName( inputPath, ext )

			return joinPath( dir, `${base}${OUTPUT_SUFFIX}.png` )

		}

		let outputPath = validateHomeDir( output )
		const ext      = getExtName( outputPath )

		if ( !ext ) outputPath = `${outputPath}.png`
		else if ( ext.toLowerCase() !== '.png' )
			throw new Error( `Output file must have a .png extension: ${output}` )

		return outputPath

	}

	/**
	 * Removes the background of an image using Apple's Vision framework and
	 * writes the result as a PNG with transparency.
	 *
	 * Requires macOS 14 (Sonoma) or later.
	 *
	 * @param   {string}                          input    - Input image path.
	 * @param   {string}                          [output] - Output PNG path. Defaults to `<name>-no-bg.png` next to the input.
	 * @returns {Promise<RemoveBackgroundResult>}          Resolved input and output paths.
	 */
	async removeBackground( input: string, output?: string ): Promise<RemoveBackgroundResult> {

		const inputPath = validateHomeDir( input )

		if ( !( await existsFile( inputPath ) ) )
			throw new Error( `Input image does not exist or is not a file: ${input}` )

		const outputPath = this.#resolveOutput( inputPath, output )

		await ensureMacOSVersion( 'Background removal', MIN_MACOS_VERSION )
		await ensureDir( getDirName( outputPath ) )

		const result = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			JXA_SCRIPT,
			'--',
			inputPath,
			outputPath,
		] )

		if ( result.failed ) {

			const message = parseJxaError( result.stderr )
			throw new Error( message || `osascript failed (exit ${result.code})` )

		}

		return {
			input  : inputPath,
			output : outputPath,
		}

	}

	/**
	 * Returns image metadata and optional native analysis sections.
	 *
	 * @param   {string}                   input     - Input image path.
	 * @param   {InfoOptions}              [options] - Sections to include.
	 * @returns {Promise<ImageInfoResult>}           Info result.
	 */
	async info( input: string, options?: InfoOptions ): Promise<ImageInfoResult> {

		return getImageInfo( input, options )

	}

	/**
	 * Describes an image using native Vision classifiers, OCR and detectors.
	 *
	 * @param   {string}                    input     - Input image path.
	 * @param   {DescribeOptions}           [options] - Description options.
	 * @returns {Promise<ImageDescription>}           Description result.
	 */
	async describe( input: string, options?: DescribeOptions ): Promise<ImageDescription> {

		return describeImage( input, options )

	}

	/**
	 * Extracts text from an image.
	 *
	 * @param   {string}             input     - Input image path.
	 * @param   {OcrOptions}         [options] - OCR options.
	 * @returns {Promise<OcrResult>}           OCR result.
	 */
	async ocr( input: string, options?: OcrOptions ): Promise<OcrResult> {

		return ocrImage( input, options )

	}

	/**
	 * Lists the languages supported by Apple's OCR.
	 *
	 * @param   {boolean}           [fast] - Use the fast recognition level.
	 * @returns {Promise<string[]>}        Supported language identifiers.
	 */
	async listOcrLanguages( fast = false ): Promise<string[]> {

		return listOcrLanguages( fast )

	}

	/**
	 * Detects faces, people, animals, barcodes, saliency, documents or poses.
	 *
	 * @param   {string}                            input     - Input image path.
	 * @param   {DetectType | DetectType[] | 'all'} types     - Detector(s) to run.
	 * @param   {DetectOptions}                     [options] - Detector options.
	 * @returns {Promise<DetectResult>}                       Detection result.
	 */
	async detect(
		input: string,
		types: DetectType | DetectType[] | 'all',
		options?: DetectOptions,
	): Promise<DetectResult> {

		return detectImage( input, types, options )

	}

	/**
	 * Compares images using Vision feature prints.
	 *
	 * @param   {string[]}               inputs       - Input image paths.
	 * @param                            options
	 * @param                            options.diff
	 * @returns {Promise<CompareResult>}              Pairwise comparisons.
	 */
	async compare(
		inputs: string[],
		options: { diff?: string } = {},
	): Promise<CompareResult> {

		const result = await compareImages( inputs )
		if ( options.diff && inputs.length >= 2 )
			result.diff = await diffImages( inputs[0], inputs[1], options.diff )
		return result

	}

	/**
	 * Upscales and/or denoises an image with CoreImage.
	 *
	 * @param   {string}                 input     - Input image path.
	 * @param   {string}                 [output]  - Output image path.
	 * @param   {EnhanceOptions}         [options] - Enhancement options.
	 * @returns {Promise<EnhanceResult>}           Output image details.
	 */
	async enhance(
		input: string,
		output?: string,
		options?: EnhanceOptions,
	): Promise<EnhanceResult> {

		return enhanceImage( input, output, options )

	}

	/**
	 * Draws rectangles, text and arrows on an image.
	 *
	 * @param   {string}                  input    - Input image path.
	 * @param   {AnnotateOptions}         options  - Annotations and style.
	 * @param   {string}                  [output] - Output image path.
	 * @returns {Promise<AnnotateResult>}          Output image details.
	 */
	async annotate(
		input: string,
		options: AnnotateOptions,
		output?: string,
	): Promise<AnnotateResult> {

		return annotateImage( input, output, options )

	}

	/**
	 * Creates a visual diff between two images.
	 *
	 * @param   {string}                         inputA - First image.
	 * @param   {string}                         inputB - Second image.
	 * @param   {string}                         output - Diff image path.
	 * @returns {Promise<CompareResult['diff']>}        Diff details.
	 */
	async diff( inputA: string, inputB: string, output: string ) {

		return await diffImages( inputA, inputB, output )

	}

	/**
	 * Returns the dominant colors of an image.
	 *
	 * @param   {string}                  input    - Input image path.
	 * @param   {number}                  [colors] - Number of colors.
	 * @returns {Promise<PaletteColor[]>}          Dominant colors.
	 */
	async palette( input: string, colors = 5 ): Promise<PaletteColor[]> {

		const inputPath = await resolveImageInput( input )
		if ( !Number.isInteger( colors ) || colors < 1 || colors > 20 )
			throw new Error( 'Palette color count must be an integer between 1 and 20.' )

		const pixels = await sampleImagePixels( inputPath )

		return extractPalette( pixels, colors )

	}

	/**
	 * Transforms and converts an image using native macOS tools.
	 *
	 * @param   {string}                 input     - Input image path.
	 * @param   {string}                 [output]  - Output image path.
	 * @param   {ConvertOptions}         [options] - Conversion options.
	 * @returns {Promise<ConvertResult>}           Conversion result.
	 */
	async convert(
		input: string,
		output?: string,
		options?: ConvertOptions,
	): Promise<ConvertResult> {

		return convertImage( input, output, options )

	}

	/**
	 * Detects faces and pixelates or blurs them for privacy.
	 *
	 * @param   {string}                   input     - Input image path.
	 * @param   {string}                   [output]  - Output image path.
	 * @param   {BlurFacesOptions}         [options] - Blur options.
	 * @returns {Promise<BlurFacesResult>}           Blur result.
	 */
	async blurFaces(
		input: string,
		output?: string,
		options?: BlurFacesOptions,
	): Promise<BlurFacesResult> {

		return blurFaces( input, output, options )

	}

	/**
	 * Generates a QR code PNG using CoreImage.
	 *
	 * @param   {string}            text      - Text or URL to encode.
	 * @param   {string}            [output]  - Output path.
	 * @param   {QrOptions}         [options] - QR options.
	 * @returns {Promise<QrResult>}           QR result.
	 */
	async qr(
		text: string,
		output?: string,
		options?: QrOptions,
	): Promise<QrResult> {

		return generateQr( text, output, options )

	}

	/**
	 * Creates a macOS `.icns` icon from an image.
	 *
	 * @param   {string}              input    - Input image path.
	 * @param   {string}              [output] - Output `.icns` path.
	 * @returns {Promise<IconResult>}          Icon result.
	 */
	async icon( input: string, output?: string ): Promise<IconResult> {

		return generateIcon( input, output )

	}

}

export {
	getImagePalette,
}
export type {
	EnhanceResult,
	RemoveBackgroundResult,
} from './types'
export type {
	AnnotateOptions,
} from './annotate'
export type {
	EnhanceOptions,
} from './enhance'
