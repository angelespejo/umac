import {
	describe, expect, it,
} from 'vitest'

import {
	commandExists,
	run,
	runOk,
	sh,
} from './exec'

const node = process.execPath

describe( 'run', () => {

	it( 'does not treat stderr as a failure', async () => {

		const code   = 'process.stderr.write("warn"); process.stdout.write("ok")'
		const result = await run( node, [ '-e', code ] )

		expect( result.failed ).toBe( false )
		expect( result.code ).toBe( 0 )
		expect( result.stdout ).toBe( 'ok' )
		expect( result.stderr ).toBe( 'warn' )

	} )

	it( 'reports non-zero exit codes', async () => {

		const result = await run( node, [ '-e', 'process.exit(3)' ] )

		expect( result.failed ).toBe( true )
		expect( result.code ).toBe( 3 )

	} )

	it( 'returns 127 for a missing binary', async () => {

		const result = await run( 'umac-binary-that-does-not-exist' )

		expect( result.failed ).toBe( true )
		expect( result.code ).toBe( 127 )

	} )

	it( 'does not interpret shell metacharacters in args', async () => {

		const code   = 'process.stdout.write(process.argv.slice(1).join("|"))'
		const result = await run( node, [
			'-e',
			code,
			'a b',
			'$HOME',
			'$(whoami)',
		] )

		expect( result.stdout ).toBe( 'a b|$HOME|$(whoami)' )

	} )

	it( 'writes stdin', async () => {

		const result = await run( node, [ '-e', 'process.stdin.pipe(process.stdout)' ], { input: 'hello' } )
		expect( result.stdout ).toBe( 'hello' )

	} )

	it( 'kills the process on timeout', async () => {

		const result = await run( node, [ '-e', 'setTimeout(() => {}, 5000)' ], { timeout: 100 } )
		expect( result.failed ).toBe( true )
		expect( result.code ).toBe( 124 )

	} )

} )

describe( 'sh', () => {

	it( 'runs pipelines through /bin/sh', async () => {

		const result = await sh( 'printf "a\\nb\\n" | wc -l' )
		expect( result.failed ).toBe( false )
		expect( result.stdout.trim() ).toBe( '2' )

	} )

} )

describe( 'runOk', () => {

	it( 'resolves on success', async () => {

		const result = await runOk( node, [ '-e', 'process.stdout.write("ok")' ] )
		expect( result.stdout ).toBe( 'ok' )

	} )

	it( 'throws with exit code and stderr', async () => {

		await expect( runOk( node, [ '-e', 'process.stderr.write("boom"); process.exit(2)' ] ) )
			.rejects.toThrow( /exit 2[\s\S]*boom/ )

	} )

} )

describe( 'commandExists', () => {

	it( 'finds node and not a bogus binary', async () => {

		expect( await commandExists( 'node' ) ).toBe( true )
		expect( await commandExists( 'umac-binary-that-does-not-exist' ) ).toBe( false )

	} )

} )
