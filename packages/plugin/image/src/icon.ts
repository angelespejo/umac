import {
	ensureDir,
	getBaseName,
	getDirName,
	getExtName,
	joinPath,
	run,
	validateHomeDir,
} from '@umac-js/utils'
import {
	copyFile,
	mkdir,
	mkdtemp,
	rm,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join }   from 'node:path'

import { resolveImageInput } from './jxa'
import {
	getSipsDimensions,
	runSips,
} from './sips'

import type { IconResult } from './types'

const ICON_ENTRIES: {
	size : number
	name : string
}[] = [
	{
		size : 16,
		name : 'icon_16x16.png',
	},
	{
		size : 32,
		name : 'icon_16x16@2x.png',
	},
	{
		size : 32,
		name : 'icon_32x32.png',
	},
	{
		size : 64,
		name : 'icon_32x32@2x.png',
	},
	{
		size : 128,
		name : 'icon_128x128.png',
	},
	{
		size : 256,
		name : 'icon_128x128@2x.png',
	},
	{
		size : 256,
		name : 'icon_256x256.png',
	},
	{
		size : 512,
		name : 'icon_256x256@2x.png',
	},
	{
		size : 512,
		name : 'icon_512x512.png',
	},
	{
		size : 1024,
		name : 'icon_512x512@2x.png',
	},
]

const resolveIconOutput = (
	inputPath: string,
	output?: string,
): string => {

	if ( output ) {

		let outputPath = validateHomeDir( output )
		const ext      = getExtName( outputPath ).toLowerCase()

		if ( !ext ) outputPath = `${outputPath}.icns`
		else if ( ext !== '.icns' )
			throw new Error( `Output file must have a .icns extension: ${output}` )

		return outputPath

	}

	const inputExt = getExtName( inputPath ).toLowerCase()
	const base     = getBaseName( inputPath, inputExt )
	const suffix   = inputExt === '.icns' ? '-icon.icns' : '.icns'

	return joinPath( getDirName( inputPath ), `${base}${suffix}` )

}

/**
 * Creates a macOS `.icns` icon from an image using `sips` and `iconutil`.
 *
 * @param   {string}              input    - Input image path.
 * @param   {string}              [output] - Output `.icns` path. Defaults to `<name>.icns`.
 * @returns {Promise<IconResult>}          Generated icon result.
 */
export const generateIcon = async (
	input: string,
	output?: string,
): Promise<IconResult> => {

	const inputPath  = await resolveImageInput( input )
	const outputPath = resolveIconOutput( inputPath, output )

	await ensureDir( getDirName( outputPath ) )

	const tempDir    = await mkdtemp( join( tmpdir(), 'umac-image-' ) )
	const iconsetDir = joinPath( tempDir, 'AppIcon.iconset' )

	try {

		await mkdir( iconsetDir, { recursive: true } )

		const inputExt = getExtName( inputPath ).replace( /^\./, '' ).toLowerCase() || 'img'
		const source   = joinPath( tempDir, `source.${inputExt}` )
		await copyFile( inputPath, source )

		const dimensions = await getSipsDimensions( source )

		if ( dimensions.width !== dimensions.height ) {

			const side = Math.min( dimensions.width, dimensions.height )
			await runSips( [
				'-c',
				String( side ),
				String( side ),
				source,
			] )

		}

		for ( const entry of ICON_ENTRIES ) {

			await runSips( [
				'-z',
				String( entry.size ),
				String( entry.size ),
				source,
				'--out',
				joinPath( iconsetDir, entry.name ),
			] )

		}

		const result = await run( 'iconutil', [
			'-c',
			'icns',
			iconsetDir,
			'-o',
			outputPath,
		] )

		if ( result.failed ) {

			const detail = ( result.stderr || result.stdout ).trim()
			throw new Error( detail || `iconutil failed (exit ${result.code})` )

		}

		return {
			input  : inputPath,
			output : outputPath,
			sizes  : [ ...new Set( ICON_ENTRIES.map( entry => entry.size ) ) ],
		}

	}
	finally {

		await rm( tempDir, {
			recursive : true,
			force     : true,
		} )

	}

}
