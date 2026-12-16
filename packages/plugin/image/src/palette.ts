import { runJxa }         from './jxa'
import { PALETTE_SCRIPT } from './scripts'

import type { PaletteColor } from './types'

type RawPalette = {
	grid   : number
	pixels : number[]
}

const toHex = ( value: number ): string => {

	const clamped = Math.max( 0, Math.min( 255, Math.round( value ) ) )
	return clamped.toString( 16 ).padStart( 2, '0' )

}

const round = ( value: number, decimals: number ): number => {

	const factor = 10 ** decimals
	return Math.round( value * factor ) / factor

}

/**
 * Extracts dominant colors from a flat RGBA pixel buffer using deterministic k-means.
 *
 * Transparent pixels (alpha < 128) are ignored.
 *
 * @param   {number[]}       pixels  - Flat RGBA byte values.
 * @param   {number}         [count] - Maximum number of colors.
 * @returns {PaletteColor[]}         Dominant colors sorted by weight.
 */
export const extractPalette = ( pixels: number[], count = 5 ): PaletteColor[] => {

	const samples: [ number, number, number ][] = []

	for ( let i = 0; i + 3 < pixels.length; i += 4 ) {

		if ( pixels[i + 3] < 128 ) continue
		samples.push( [
			pixels[i],
			pixels[i + 1],
			pixels[i + 2],
		] )

	}

	if ( !samples.length ) return []

	const maxColors                        = Math.max( 1, Math.min( Math.floor( count ), samples.length ) )
	const mean: [ number, number, number ] = [
		0,
		0,
		0,
	]

	for ( const sample of samples ) {

		mean[0] += sample[0]
		mean[1] += sample[1]
		mean[2] += sample[2]

	}

	mean[0] /= samples.length
	mean[1] /= samples.length
	mean[2] /= samples.length

	const distance = ( a: [ number, number, number ], b: [ number, number, number ] ) => {

		const dr = a[0] - b[0]
		const dg = a[1] - b[1]
		const db = a[2] - b[2]
		return dr * dr + dg * dg + db * db

	}

	let centers: [ number, number, number ][] = [ mean ]

	while ( centers.length < maxColors ) {

		let bestSample: [ number, number, number ] | undefined,
			bestDistance = -1

		for ( const sample of samples ) {

			let nearest = Infinity
			for ( const center of centers )
				nearest = Math.min( nearest, distance( sample, center ) )

			if ( nearest > bestDistance ) {

				bestDistance = nearest
				bestSample   = sample

			}

		}

		if ( !bestSample || bestDistance <= 0 ) break
		centers.push( [
			bestSample[0],
			bestSample[1],
			bestSample[2],
		] )

	}

	const assignments = new Array<number>( samples.length ).fill( -1 )

	for ( let iteration = 0; iteration < 12; iteration++ ) {

		const sums  = centers.map( () => [
			0,
			0,
			0,
			0,
		] )
		let changed = false

		for ( let i = 0; i < samples.length; i++ ) {

			let bestIndex = 0,
				bestDistance = Infinity

			for ( let c = 0; c < centers.length; c++ ) {

				const current = distance( samples[i], centers[c] )
				if ( current < bestDistance ) {

					bestDistance = current
					bestIndex    = c

				}

			}

			if ( assignments[i] !== bestIndex ) {

				assignments[i] = bestIndex
				changed        = true

			}

			const sum = sums[bestIndex]
			sum[0]   += samples[i][0]
			sum[1]   += samples[i][1]
			sum[2]   += samples[i][2]
			sum[3]   += 1

		}

		centers = centers.map( ( center, index ) => {

			const sum = sums[index]
			if ( !sum[3] ) return center
			return [
				sum[0] / sum[3],
				sum[1] / sum[3],
				sum[2] / sum[3],
			]

		} )

		if ( !changed && iteration > 0 ) break

	}

	const counts = centers.map( () => 0 )
	for ( const index of assignments ) {

		if ( index >= 0 ) counts[index] += 1

	}

	return centers
		.map( ( center, index ) => {

			const rgb: [ number, number, number ] = [
				Math.round( center[0] ),
				Math.round( center[1] ),
				Math.round( center[2] ),
			]
			return {
				hex    : `#${toHex( rgb[0] )}${toHex( rgb[1] )}${toHex( rgb[2] )}`,
				rgb,
				weight : round( counts[index] / samples.length, 4 ),
			}

		} )
		.filter( ( _color, index ) => counts[index] > 0 )
		.sort( ( a, b ) => b.weight - a.weight || a.hex.localeCompare( b.hex ) )

}

/**
 * Samples an image down to a small RGBA grid for palette extraction.
 *
 * @param   {string}            inputPath - Resolved image path.
 * @param   {number}            [grid]    - Sample grid size.
 * @returns {Promise<number[]>}           Flat RGBA pixel values.
 */
export const sampleImagePixels = async ( inputPath: string, grid = 40 ): Promise<number[]> => {

	const raw = await runJxa<RawPalette>( PALETTE_SCRIPT, [ inputPath, String( grid ) ] )

	return raw?.pixels ?? []

}

export const getImagePalette = async (
	inputPath: string,
	count = 5,
): Promise<PaletteColor[]> => {

	if ( !Number.isFinite( count ) || !Number.isInteger( count ) || count < 1 )
		throw new Error( 'Palette color count must be a positive integer.' )
	if ( count > 20 ) throw new Error( 'Palette color count must be 20 or less.' )

	const pixels = await sampleImagePixels( inputPath )

	return extractPalette( pixels, count )

}
