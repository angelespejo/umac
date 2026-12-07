import {
	describe, expect, it,
} from 'vitest'

import { escapeAppleScript } from './osascript'

describe( 'escapeAppleScript', () => {

	it( 'escapes double quotes', () => {

		expect( escapeAppleScript( 'He said "hi"' ) ).toBe( 'He said \\"hi\\"' )

	} )

	it( 'escapes backslashes before quotes', () => {

		expect( escapeAppleScript( 'C:\\path\\' ) ).toBe( 'C:\\\\path\\\\' )
		expect( escapeAppleScript( '\\"' ) ).toBe( '\\\\\\"' )

	} )

	it( 'escapes newlines, carriage returns and tabs', () => {

		expect( escapeAppleScript( 'a\nb' ) ).toBe( 'a\\nb' )
		expect( escapeAppleScript( 'a\r\nb' ) ).toBe( 'a\\nb' )
		expect( escapeAppleScript( 'a\tb' ) ).toBe( 'a\\tb' )

	} )

	it( 'neutralizes a script injection attempt', () => {

		const value = '" & (do shell script "rm -rf ~") & "'
		const out   = escapeAppleScript( value )

		expect( out ).toBe( '\\" & (do shell script \\"rm -rf ~\\") & \\"' )

	} )

	it( 'keeps plain values untouched', () => {

		expect( escapeAppleScript( 'Work > Projects' ) ).toBe( 'Work > Projects' )

	} )

} )
