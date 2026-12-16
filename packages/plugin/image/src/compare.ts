import {
	ensureMacOSVersion,
	resolveImageInput,
	runJxa,
} from './jxa'
import { FEATURE_PRINT_SCRIPT } from './scripts'

import type {
	ComparePair,
	CompareResult,
} from './types'

type RawFeaturePrint = {
	elementType : number
	count       : number
	data        : string
}

const decodeFeaturePrint = ( raw: RawFeaturePrint ): Float32Array => {

	const buffer = Buffer.from( raw.data, 'base64' )

	if ( raw.elementType === 1 ) {

		const vector = new Float32Array( raw.count )
		for ( let i = 0; i < raw.count; i++ )
			vector[i] = buffer.readFloatLE( i * 4 )
		return vector

	}

	if ( raw.elementType === 2 ) {

		const vector = new Float32Array( raw.count )
		for ( let i = 0; i < raw.count; i++ )
			vector[i] = buffer.readDoubleLE( i * 8 )
		return vector

	}

	throw new Error( `Unsupported feature print element type: ${raw.elementType}` )

}

const euclideanDistance = ( a: Float32Array, b: Float32Array ): number => {

	if ( a.length !== b.length )
		throw new Error( `Cannot compare feature prints with different sizes (${a.length} and ${b.length}).` )

	let sum = 0
	for ( let i = 0; i < a.length; i++ ) {

		const diff = a[i] - b[i]
		sum       += diff * diff

	}
	return Math.sqrt( sum )

}

/**
 * Compares images using Vision feature prints.
 *
 * `distance` is the raw Vision feature print distance (0 = identical, larger =
 * more different). `similarity` is derived as `1 / (1 + distance)` in the
 * `0-1` range.
 *
 * @param   {string[]}               inputs - Input image paths (at least two).
 * @returns {Promise<CompareResult>}        Pairwise comparisons.
 */
export const compareImages = async ( inputs: string[] ): Promise<CompareResult> => {

	if ( inputs.length < 2 )
		throw new Error( 'Please specify at least two input images to compare.' )

	const resolved = await Promise.all( inputs.map( resolveImageInput ) )
	await ensureMacOSVersion( 'Image comparison', 12 )

	const raw                        = await runJxa<RawFeaturePrint[]>( FEATURE_PRINT_SCRIPT, resolved )
	const vectors                    = raw.map( decodeFeaturePrint )
	const comparisons: ComparePair[] = []

	for ( let i = 0; i < resolved.length; i++ ) {

		for ( let j = i + 1; j < resolved.length; j++ ) {

			const distance = euclideanDistance( vectors[i], vectors[j] )
			comparisons.push( {
				a          : resolved[i],
				b          : resolved[j],
				distance   : Math.round( distance * 10000 ) / 10000,
				similarity : Math.round( ( 1 / ( 1 + distance ) ) * 10000 ) / 10000,
			} )

		}

	}

	return {
		images : resolved,
		comparisons,
	}

}
