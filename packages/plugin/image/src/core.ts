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

export type RemoveBackgroundResult = {
	/** Resolved absolute input image path. */
	input  : string
	/** Resolved absolute output PNG path. */
	output : string
}

/**
 * Extracts the readable message from an `osascript` error.
 *
 * `osascript` prefixes JXA errors with the script name, `execution error` and
 * the error type, and appends the numeric error code in parentheses.
 *
 * @param   {string} stderr - Raw `stderr` from `osascript`.
 * @returns {string}        - Clean error message.
 */
export const parseJxaError = ( stderr: string ): string => {

	const trimmed = stderr.trim()
	const match   = trimmed.match( /execution error:\s*(?:Error:\s*)+([\s\S]*?)(?:\s+\(-?\d+\))?$/ )

	return match?.[1]?.trim() || trimmed

}

export class Image {

	async #checkMacOSVersion(): Promise<string> {

		const result = await run( 'sw_vers', [ '-productVersion' ] )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `sw_vers failed (exit ${result.code})` )

		const version = result.stdout.trim()
		const major   = Number.parseInt( version.split( '.' )[0] || '', 10 )

		if ( Number.isNaN( major ) )
			throw new Error( `Could not determine the macOS version from "${version}"` )

		if ( major < MIN_MACOS_VERSION )
			throw new Error( `Background removal requires macOS ${MIN_MACOS_VERSION} (Sonoma) or later (detected macOS ${version}).` )

		return version

	}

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

		await this.#checkMacOSVersion()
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

}
