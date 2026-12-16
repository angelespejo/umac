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
import {
	CROP_SCRIPT,
	STRIP_METADATA_SCRIPT,
} from './scripts'
import {
	getSipsDimensions,
	runSips,
} from './sips'

import type {
	ConvertOptions,
	ConvertResult,
} from './types'

const validatePositiveInteger = (
	value: number,
	name: string,
): number => {

	if ( !Number.isFinite( value ) || !Number.isInteger( value ) || value < 1 )
		throw new Error( `${name} must be a positive integer.` )

	return value

}

const validateNonNegativeInteger = (
	value: number,
	name: string,
): number => {

	if ( !Number.isFinite( value ) || !Number.isInteger( value ) || value < 0 )
		throw new Error( `${name} must be a non-negative integer.` )

	return value

}

const normalizeBackground = ( value?: string ): string => {

	const color = ( value ?? 'ffffff' ).trim().replace( /^#/, '' )

	if ( !/^[0-9a-fA-F]{6}$/.test( color ) )
		throw new Error( `Invalid background color "${value}". Use a 6-digit hex color (e.g. #ffffff).` )

	return color.toUpperCase()

}

const resolveOutput = (
	inputPath: string,
	output: string | undefined,
	formatOption: string | undefined,
): {
	outputPath : string
	format     : ImageFormatInfo
} => {

	const requested = formatOption ? requireImageFormat( formatOption ) : undefined

	if ( output ) {

		let candidate = validateHomeDir( output )
		const ext     = getExtName( candidate ).toLowerCase().replace( /^\./, '' )

		if ( requested ) {

			if ( !ext ) {

				candidate = `${candidate}.${requested.ext}`

			}
			else {

				const outputFormat = requireImageFormat( ext )
				if ( outputFormat.sips !== requested.sips )
					throw new Error( `Output extension ".${ext}" does not match format "${formatOption}".` )

			}

			return {
				outputPath : candidate,
				format     : requested,
			}

		}

		if ( ext ) {

			return {
				outputPath : candidate,
				format     : requireImageFormat( ext ),
			}

		}

		const fallback = formatFromExtension( inputPath ) ?? requireImageFormat( 'png' )

		return {
			outputPath : `${candidate}.${fallback.ext}`,
			format     : fallback,
		}

	}

	let format: ImageFormatInfo

	if ( requested ) {

		format = requested

	}
	else {

		const inputFormat = formatFromExtension( inputPath )
		if ( !inputFormat )
			throw new Error( `Could not infer output format from "${getExtName( inputPath ) || 'unknown'}". Use --format to specify an output format.` )
		format = inputFormat

	}

	const ext  = getExtName( inputPath )
	const base = getBaseName( inputPath, ext )

	return {
		outputPath : joinPath( getDirName( inputPath ), `${base}-converted.${format.ext}` ),
		format,
	}

}

/**
 * Transforms and converts an image using native macOS tools.
 *
 * Pipeline order: rotate → flip → crop → resize → pad → strip metadata → encode.
 *
 * @param   {string}                 input     - Input image path.
 * @param   {string}                 [output]  - Output image path.
 * @param   {ConvertOptions}         [options] - Transformation options.
 * @returns {Promise<ConvertResult>}           Conversion result.
 */
export const convertImage = async (
	input: string,
	output?: string,
	options: ConvertOptions = {},
): Promise<ConvertResult> => {

	const inputPath = await resolveImageInput( input )

	const width  = options.width !== undefined ? validatePositiveInteger( options.width, 'Width' ) : undefined
	const height = options.height !== undefined ? validatePositiveInteger( options.height, 'Height' ) : undefined
	const max    = options.max !== undefined ? validatePositiveInteger( options.max, 'Max size' ) : undefined

	if ( max !== undefined && ( width !== undefined || height !== undefined ) )
		throw new Error( 'Max size cannot be combined with width or height.' )

	const fit = options.fit

	if ( fit !== undefined ) {

		if ( ![
			'contain',
			'cover',
			'stretch',
		].includes( fit ) )
			throw new Error( `Invalid fit mode: ${fit}. Use contain, cover or stretch.` )
		if ( width === undefined || height === undefined )
			throw new Error( 'Fit mode requires both width and height.' )

	}

	let quality: number | undefined,
		rotate: number | undefined,
		flip: 'horizontal' | 'vertical' | undefined,
		crop = options.crop,
		pad = options.pad

	if ( options.quality !== undefined ) {

		if ( !Number.isFinite( options.quality ) || options.quality < 1 || options.quality > 100 )
			throw new Error( 'Quality must be a number between 1 and 100.' )
		quality = Math.round( options.quality )

	}

	if ( options.rotate !== undefined ) {

		if ( !Number.isFinite( options.rotate ) )
			throw new Error( 'Rotation must be a number in degrees.' )
		rotate = ( ( options.rotate % 360 ) + 360 ) % 360

	}

	if ( options.flip !== undefined ) {

		const value = String( options.flip ).toLowerCase()
		if ( value !== 'horizontal' && value !== 'vertical' )
			throw new Error( `Invalid flip direction: ${options.flip}. Use horizontal or vertical.` )
		flip = value

	}

	if ( crop ) {

		validatePositiveInteger( crop.width, 'Crop width' )
		validatePositiveInteger( crop.height, 'Crop height' )
		if ( crop.x !== undefined ) validateNonNegativeInteger( crop.x, 'Crop offset x' )
		if ( crop.y !== undefined ) validateNonNegativeInteger( crop.y, 'Crop offset y' )
		crop = {
			width  : crop.width,
			height : crop.height,
			x      : crop.x,
			y      : crop.y,
		}

	}

	if ( pad ) {

		validatePositiveInteger( pad.width, 'Pad width' )
		validatePositiveInteger( pad.height, 'Pad height' )
		pad = {
			width  : pad.width,
			height : pad.height,
		}

	}

	const background = normalizeBackground( options.background )
	const {
		outputPath, format,
	} = resolveOutput( inputPath, output, options.format )

	await ensureDir( getDirName( outputPath ) )

	const tempDir = await mkdtemp( join( tmpdir(), 'umac-image-' ) )

	try {

		const inputExt = getExtName( inputPath ).replace( /^\./, '' ).toLowerCase() || 'img'
		let work       = joinPath( tempDir, `work.${inputExt}` )
		await copyFile( inputPath, work )

		if ( rotate !== undefined && rotate !== 0 )
			await runSips( [
				'-r',
				String( rotate ),
				work,
			] )

		if ( flip )
			await runSips( [
				'-f',
				flip,
				work,
			] )

		if ( crop ) {

			const current = await getSipsDimensions( work )

			if ( crop.width > current.width || crop.height > current.height )
				throw new Error( `Crop size (${crop.width}x${crop.height}) exceeds image size (${current.width}x${current.height}).` )

			const cropX = crop.x ?? Math.floor( ( current.width - crop.width ) / 2 )
			const cropY = crop.y ?? Math.floor( ( current.height - crop.height ) / 2 )

			if ( cropX + crop.width > current.width || cropY + crop.height > current.height )
				throw new Error( `Crop area (${cropX},${cropY} ${crop.width}x${crop.height}) exceeds image size (${current.width}x${current.height}).` )

			const cropped = joinPath( tempDir, 'crop.png' )
			await runJxa( CROP_SCRIPT, [
				work,
				cropped,
				String( cropX ),
				String( cropY ),
				String( crop.width ),
				String( crop.height ),
			] )
			work = cropped

		}

		if ( max !== undefined ) {

			await runSips( [
				'-Z',
				String( max ),
				work,
			] )

		}
		else if ( width !== undefined || height !== undefined ) {

			if ( width !== undefined && height !== undefined ) {

				const current = await getSipsDimensions( work )
				const mode    = fit ?? 'contain'

				if ( mode === 'stretch' ) {

					await runSips( [
						'-z',
						String( height ),
						String( width ),
						work,
					] )

				}
				else if ( mode === 'contain' ) {

					const scale   = Math.min( width / current.width, height / current.height )
					const targetW = Math.max( 1, Math.round( current.width * scale ) )
					const targetH = Math.max( 1, Math.round( current.height * scale ) )
					await runSips( [
						'-z',
						String( targetH ),
						String( targetW ),
						work,
					] )

				}
				else {

					const scale   = Math.max( width / current.width, height / current.height )
					const targetW = Math.max( width, Math.round( current.width * scale ) )
					const targetH = Math.max( height, Math.round( current.height * scale ) )
					await runSips( [
						'-z',
						String( targetH ),
						String( targetW ),
						work,
					] )
					await runSips( [
						'-c',
						String( height ),
						String( width ),
						work,
					] )

				}

			}
			else if ( width !== undefined ) {

				await runSips( [
					'--resampleWidth',
					String( width ),
					work,
				] )

			}
			else if ( height !== undefined ) {

				await runSips( [
					'--resampleHeight',
					String( height ),
					work,
				] )

			}

		}

		if ( pad ) {

			const current = await getSipsDimensions( work )

			if ( pad.width < current.width || pad.height < current.height )
				throw new Error( `Pad size (${pad.width}x${pad.height}) must be greater than or equal to the image size (${current.width}x${current.height}).` )

			await runSips( [
				'-p',
				String( pad.height ),
				String( pad.width ),
				'--padColor',
				background,
				work,
			] )

		}

		if ( options.stripMetadata ) {

			const stripped = joinPath( tempDir, 'stripped.png' )
			await runJxa( STRIP_METADATA_SCRIPT, [ work, stripped ] )
			work = stripped

		}

		const encodeArgs = [
			'-s',
			'format',
			format.sips,
		]

		if ( quality !== undefined ) encodeArgs.push( '-s', 'formatOptions', String( quality ) )
		encodeArgs.push( work, '--out', outputPath )

		await runSips( encodeArgs )

		const dimensions = await getSipsDimensions( outputPath )

		return {
			input  : inputPath,
			output : outputPath,
			width  : dimensions.width,
			height : dimensions.height,
			format : format.name,
		}

	}
	finally {

		await rm( tempDir, {
			recursive : true,
			force     : true,
		} )

	}

}
