import {
	ensureDir,
	getBaseName,
	getDirName,
	getExtName,
	joinPath,
	validateHomeDir,
} from '@umac-js/utils'
import {
	copyFile,
	mkdtemp,
	rm,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join }   from 'node:path'

import {
	formatFromExtension,
	requireImageFormat,
	type ImageFormatInfo,
} from './formats'
import {
	resolveImageInput,
	runJxa,
} from './jxa'
import { BLUR_FACES_SCRIPT } from './scripts'
import { runSips }           from './sips'

import type {
	BlurFacesOptions,
	BlurFacesResult,
} from './types'

type RawBlurResult = {
	faces    : number
	rendered : boolean
}

const resolveBlurOutput = (
	inputPath: string,
	output: string | undefined,
): {
	outputPath : string
	format     : ImageFormatInfo
} => {

	if ( output ) {

		let candidate     = validateHomeDir( output )
		const ext         = getExtName( candidate ).toLowerCase().replace( /^\./, '' )
		const inputFormat = formatFromExtension( inputPath )

		if ( !ext ) {

			const format = inputFormat ?? requireImageFormat( 'png' )
			candidate    = `${candidate}.${format.ext}`
			return {
				outputPath : candidate,
				format,
			}

		}

		return {
			outputPath : candidate,
			format     : requireImageFormat( ext ),
		}

	}

	const inputFormat = formatFromExtension( inputPath )
	const ext         = inputExt( inputPath )
	const format      = inputFormat ?? requireImageFormat( 'png' )
	const base        = getBaseName( inputPath, getExtName( inputPath ) )

	return {
		outputPath : joinPath( getDirName( inputPath ), `${base}-blurred.${ext || format.ext}` ),
		format,
	}

}

const inputExt = ( inputPath: string ): string =>
	getExtName( inputPath ).replace( /^\./, '' ).toLowerCase()

/**
 * Detects faces and pixelates or blurs them for privacy using Vision and CoreImage.
 *
 * @param   {string}                   input     - Input image path.
 * @param   {string}                   [output]  - Output image path. Defaults to `<name>-blurred.<ext>`.
 * @param   {BlurFacesOptions}         [options] - Blur options.
 * @returns {Promise<BlurFacesResult>}           Result with blurred output path and face count.
 */
export const blurFaces = async (
	input: string,
	output?: string,
	options: BlurFacesOptions = {},
): Promise<BlurFacesResult> => {

	const inputPath = await resolveImageInput( input )
	const style     = ( options.style ?? 'pixelate' ).toLowerCase()

	if ( style !== 'pixelate' && style !== 'blur' )
		throw new Error( `Invalid blur style: ${options.style}. Use pixelate or blur.` )

	const defaultStrength = style === 'blur' ? 24 : 16
	const strength        = options.strength ?? defaultStrength

	if ( !Number.isFinite( strength ) || strength <= 0 )
		throw new Error( 'Blur strength must be a positive number.' )

	const margin = options.margin ?? 0.15

	if ( !Number.isFinite( margin ) || margin < 0 || margin > 1 )
		throw new Error( 'Blur margin must be a number between 0 and 1.' )

	const {
		outputPath, format,
	} = resolveBlurOutput( inputPath, output )

	await ensureDir( getDirName( outputPath ) )

	const tempDir   = await mkdtemp( join( tmpdir(), 'umac-image-' ) )
	const tempPng   = joinPath( tempDir, 'blurred.png' )
	const scriptOut = format.sips === 'png' ? outputPath : tempPng

	try {

		const raw = await runJxa<RawBlurResult>( BLUR_FACES_SCRIPT, [
			inputPath,
			scriptOut,
			JSON.stringify( {
				style,
				strength,
				margin,
			} ),
		] )

		if ( !raw || raw.rendered === false ) {

			const inputFormat = formatFromExtension( inputPath )

			if ( inputPath !== outputPath ) {

				if ( inputFormat && inputFormat.sips === format.sips ) {

					await copyFile( inputPath, outputPath )

				}
				else {

					await runSips( [
						'-s',
						'format',
						format.sips,
						'-s',
						'formatOptions',
						'90',
						inputPath,
						'--out',
						outputPath,
					] )

				}

			}

			return {
				input  : inputPath,
				output : outputPath,
				faces  : 0,
			}

		}

		if ( format.sips !== 'png' ) {

			await runSips( [
				'-s',
				'format',
				format.sips,
				'-s',
				'formatOptions',
				'90',
				tempPng,
				'--out',
				outputPath,
			] )

		}

		return {
			input  : inputPath,
			output : outputPath,
			faces  : raw.faces ?? 0,
		}

	}
	finally {

		await rm( tempDir, {
			recursive : true,
			force     : true,
		} )

	}

}
