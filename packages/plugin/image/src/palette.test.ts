import {
	describe,
	expect,
	it,
} from 'vitest'

import { extractPalette } from './palette'

describe( 'extractPalette', () => {

	it( 'extracts dominant colors sorted by weight', () => {

		const pixels  = [
			255,
			0,
			0,
			255,
			255,
			0,
			0,
			255,
			255,
			0,
			0,
			255,
			0,
			0,
			255,
			255,
		]
		const palette = extractPalette( pixels, 2 )

		expect( palette ).toEqual( [
			{
				hex : '#ff0000',
				rgb : [
					255,
					0,
					0,
				],
				weight : 0.75,
			},
			{
				hex : '#0000ff',
				rgb : [
					0,
					0,
					255,
				],
				weight : 0.25,
			},
		] )

	} )

	it( 'ignores transparent pixels', () => {

		const pixels  = [
			255,
			255,
			255,
			255,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
		]
		const palette = extractPalette( pixels, 3 )

		expect( palette ).toEqual( [
			{
				hex : '#ffffff',
				rgb : [
					255,
					255,
					255,
				],
				weight : 1,
			},
		] )

	} )

	it( 'returns an empty palette when all pixels are transparent', () => {

		expect( extractPalette( [
			0,
			0,
			0,
			0,
		], 5 ) ).toEqual( [] )

	} )

	it( 'returns a single averaged color when count is 1', () => {

		const palette = extractPalette( [
			0,
			0,
			0,
			255,
			100,
			200,
			50,
			255,
		], 1 )

		expect( palette ).toHaveLength( 1 )
		expect( palette[0].rgb ).toEqual( [
			50,
			100,
			25,
		] )

	} )

} )
