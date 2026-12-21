import {
	describe, expect, it,
} from 'vitest'

import { parseTime }    from './launchd'
import { resolveInput } from './piping'

describe( 'piping', () => {

	it( 'returns path input untouched', async () => {

		const resolved = await resolveInput( '/tmp/photo.jpg' )
		expect( resolved.path ).toBe( '/tmp/photo.jpg' )
		expect( resolved.temporary ).toBe( false )
		await resolved.cleanup()

	} )

	it( 'reads stdin into a temporary file with the requested extension', async () => {

		const original = Object.getOwnPropertyDescriptor( process.stdin, 'isTTY' )
		Object.defineProperty( process.stdin, 'isTTY', {
			value        : undefined,
			configurable : true,
		} )

		const chunks                        = [ Buffer.from( 'hello stdin' ) ]
		const stdin                         = process.stdin as unknown as AsyncIterable<Buffer> & { isTTY?: boolean }
		const originalIterator              = process.stdin[Symbol.asyncIterator]
		process.stdin[Symbol.asyncIterator] = async function* () {

			yield* chunks

		}

		try {

			const resolved = await resolveInput( '-', {
				ext  : 'txt',
				name : 'test',
			} )
			expect( resolved.temporary ).toBe( true )
			expect( resolved.path.endsWith( 'test.txt' ) ).toBe( true )
			const { readFile } = await import( 'node:fs/promises' )
			expect( await readFile( resolved.path, 'utf8' ) ).toBe( 'hello stdin' )
			await resolved.cleanup()

		}
		finally {

			process.stdin[Symbol.asyncIterator] = originalIterator
			if ( original ) Object.defineProperty( process.stdin, 'isTTY', original )
			expect( stdin ).toBeTruthy()

		}

	} )

} )

describe( 'launchd helpers', () => {

	it( 'parses HH:MM times and rejects invalid ones', () => {

		expect( parseTime( '07:05' ) ).toEqual( {
			hour   : 7,
			minute : 5,
		} )
		expect( () => parseTime( '25:00' ) ).toThrow( /Invalid time/ )
		expect( () => parseTime( 'noon' ) ).toThrow( /Invalid time/ )

	} )

} )
