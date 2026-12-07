import {
	afterEach, describe, expect, it, vi,
} from 'vitest'

import { createIO } from './io'

const mockConsole = () => ( {
	log   : vi.spyOn( console, 'log' ).mockImplementation( () => {} ),
	warn  : vi.spyOn( console, 'warn' ).mockImplementation( () => {} ),
	error : vi.spyOn( console, 'error' ).mockImplementation( () => {} ),
} )

describe( 'createIO', () => {

	afterEach( () => vi.restoreAllMocks() )

	it( 'data always writes JSON', () => {

		const spies = mockConsole()
		const io    = createIO( { json: true } )

		io.data( { ok: true } )

		expect( spies.log ).toHaveBeenCalledWith( '{"ok":true}' )

	} )

	it( 'json mode suppresses logs and warnings', () => {

		const spies = mockConsole()
		const io    = createIO( { json: true } )

		io.log( 'hello' )
		io.success( 'done' )
		io.warn( 'careful' )

		expect( spies.log ).not.toHaveBeenCalled()
		expect( spies.warn ).not.toHaveBeenCalled()

	} )

	it( 'quiet mode suppresses logs but keeps data', () => {

		const spies = mockConsole()
		const io    = createIO( { quiet: true } )

		io.log( 'hello' )
		io.success( 'done' )
		io.out( 'result' )
		io.data( [ 1 ] )

		expect( spies.log ).toHaveBeenCalledTimes( 2 )
		expect( spies.log ).toHaveBeenNthCalledWith( 1, 'result' )
		expect( spies.log ).toHaveBeenNthCalledWith( 2, '[1]' )

	} )

	it( 'errors are never silenced', () => {

		const spies = mockConsole()
		const io    = createIO( { json: true } )

		io.error( 'boom' )

		expect( spies.error ).toHaveBeenCalled()

	} )

	it( 'confirm returns true with --yes', async () => {

		mockConsole()
		const io = createIO( { yes: true } )

		expect( await io.confirm( 'Sure?' ) ).toBe( true )

	} )

	it( 'confirm refuses without a TTY', async () => {

		const spies = mockConsole()
		const io    = createIO()

		const original = process.stdin.isTTY
		Object.defineProperty( process.stdin, 'isTTY', {
			value        : undefined,
			configurable : true,
		} )

		expect( await io.confirm( 'Sure?' ) ).toBe( false )
		expect( spies.error ).toHaveBeenCalled()

		Object.defineProperty( process.stdin, 'isTTY', {
			value        : original,
			configurable : true,
		} )

	} )

} )
