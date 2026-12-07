import {
	describe, expect, it,
} from 'vitest'

import { getFolderSpecifier } from './core'

describe( 'getFolderSpecifier', () => {

	it( 'reverses nested folders', () => {

		expect( getFolderSpecifier( [ 'Work', 'Projects' ] ) )
			.toBe( 'folder "Projects" of folder "Work"' )

	} )

	it( 'escapes quotes in folder names', () => {

		expect( getFolderSpecifier( [ 'My "Quoted" Folder' ] ) )
			.toBe( 'folder "My \\"Quoted\\" Folder"' )

	} )

	it( 'neutralizes AppleScript injection in folder names', () => {

		const specifier = getFolderSpecifier( [ 'X" & (do shell script "rm -rf ~") & "' ] )

		expect( specifier ).not.toContain( 'folder "X" &' )
		expect( specifier ).toContain( '\\"' )

	} )

	it( 'returns an empty string for an empty path', () => {

		expect( getFolderSpecifier( [] ) ).toBe( '' )

	} )

} )
