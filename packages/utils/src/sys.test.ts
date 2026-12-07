import { homedir }       from 'node:os'
import {
	describe, expect, it,
} from 'vitest'

import {
	formatBytes,
	getStringType,
} from './string'
import {
	getHomeDir,
	isPath,
	validateHomeDir,
} from './sys'

describe( 'isPath', () => {

	it( 'accepts absolute paths with spaces', () => {

		expect( isPath( '/Users/me/My File.txt' ) ).toBe( true )
		expect( isPath( '/tmp/a b.txt' ) ).toBe( true )

	} )

	it( 'accepts relative path prefixes', () => {

		expect( isPath( './my script.sh' ) ).toBe( true )
		expect( isPath( '../dir/file' ) ).toBe( true )
		expect( isPath( '~/Documents' ) ).toBe( true )
		expect( isPath( '.' ) ).toBe( true )
		expect( isPath( '..' ) ).toBe( true )

	} )

	it( 'accepts relative paths with separators and no spaces', () => {

		expect( isPath( 'foo/bar' ) ).toBe( true )
		expect( isPath( 'foo\\bar' ) ).toBe( true )

	} )

	it( 'rejects plain text', () => {

		expect( isPath( 'foo bar' ) ).toBe( false )
		expect( isPath( 'hello' ) ).toBe( false )
		expect( isPath( '' ) ).toBe( false )
		expect( isPath( 'a\nb' ) ).toBe( false )

	} )

} )

describe( 'getStringType', () => {

	it( 'detects urls, paths and text', () => {

		expect( getStringType( 'https://example.com/a?b=c' ) ).toBe( 'url' )
		expect( getStringType( '/tmp/a b.txt' ) ).toBe( 'path' )
		expect( getStringType( 'just text' ) ).toBe( 'text' )

	} )

} )

describe( 'validateHomeDir', () => {

	it( 'expands ~ to the real home', () => {

		expect( validateHomeDir( '~/Documents' ) ).toBe( `${homedir()}/Documents` )

	} )

	it( 'keeps absolute paths', () => {

		expect( validateHomeDir( '/tmp' ) ).toBe( '/tmp' )

	} )

} )

describe( 'getHomeDir', () => {

	it( 'returns an absolute path', () => {

		expect( getHomeDir().startsWith( '/' ) ).toBe( true )

	} )

} )

describe( 'formatBytes', () => {

	it( 'formats binary and decimal units', () => {

		expect( formatBytes( 0 ) ).toBe( '0 B' )
		expect( formatBytes( 1024 ) ).toBe( '1 KiB' )
		expect( formatBytes( 1000, { binary: false } ) ).toBe( '1 KB' )
		expect( formatBytes( 1536 ) ).toBe( '1.5 KiB' )

	} )

} )
