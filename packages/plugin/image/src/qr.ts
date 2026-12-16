import {
	ensureDir,
	getDirName,
	getExtName,
	joinPath,
	validateHomeDir,
} from '@umac-js/utils'
import {
	mkdtemp,
	rm,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join }   from 'node:path'

import { requireImageFormat } from './formats'
import { runJxa }             from './jxa'
import { QR_SCRIPT }          from './scripts'
import { runSips }            from './sips'

import type {
	QrOptions,
	QrResult,
} from './types'

const ERROR_LEVELS = [
	'L',
	'M',
	'Q',
	'H',
] as const

/**
 * Generates a QR code PNG using CoreImage.
 *
 * @param   {string}            text      - Text or URL to encode.
 * @param   {string}            [output]  - Output path. Defaults to `qr.png` in the current directory.
 * @param   {QrOptions}         [options] - QR options.
 * @returns {Promise<QrResult>}           Generated QR result.
 */
export const generateQr = async (
	text: string,
	output?: string,
	options: QrOptions = {},
): Promise<QrResult> => {

	if ( typeof text !== 'string' || !text.length )
		throw new Error( 'QR text cannot be empty.' )

	const size = options.size ?? 512

	if ( !Number.isInteger( size ) || size < 32 || size > 4096 )
		throw new Error( 'QR size must be an integer between 32 and 4096.' )

	const margin = options.margin ?? 4

	if ( !Number.isInteger( margin ) || margin < 0 || margin > 32 )
		throw new Error( 'QR margin must be an integer between 0 and 32.' )

	const errorCorrection = ( options.errorCorrection ?? 'M' ).toUpperCase() as QrResult['errorCorrection']

	if ( !( ERROR_LEVELS as readonly string[] ).includes( errorCorrection ) )
		throw new Error( `Invalid QR error correction level: ${options.errorCorrection}. Use L, M, Q or H.` )

	let outputPath = validateHomeDir( output || 'qr.png' )
	if ( !getExtName( outputPath ) ) outputPath = `${outputPath}.png`

	const format = requireImageFormat( getExtName( outputPath ) )
	await ensureDir( getDirName( outputPath ) )

	const tempDir   = await mkdtemp( join( tmpdir(), 'umac-image-' ) )
	const tempPng   = joinPath( tempDir, 'qr.png' )
	const scriptOut = format.sips === 'png' ? outputPath : tempPng

	try {

		await runJxa( QR_SCRIPT, [
			text,
			scriptOut,
			JSON.stringify( {
				size,
				margin,
				errorCorrection,
			} ),
		] )

		if ( format.sips !== 'png' ) {

			await runSips( [
				'-s',
				'format',
				format.sips,
				tempPng,
				'--out',
				outputPath,
			] )

		}

		return {
			text,
			output : outputPath,
			size,
			errorCorrection,
		}

	}
	finally {

		await rm( tempDir, {
			recursive : true,
			force     : true,
		} )

	}

}
