import {
	getInputString,
	runJXACode,
} from '@umac-js/utils'
import { spawn } from 'node:child_process'

export class Run {

	async #getInput( input: string ) {

		return await getInputString( input )

	}

	/**
	 * Runs a binary with the current terminal and waits for it to finish.
	 *
	 * @param   {string}          bin  - Binary to run.
	 * @param   {string[]}        args - Arguments passed as an array, never through a shell.
	 * @returns {Promise<number>}      - The exit code of the process.
	 */
	async #exec( bin: string, args: string[] ): Promise<number> {

		return new Promise( ( resolve, reject ) => {

			const child = spawn( bin, args, { stdio: 'inherit' } )

			child.on( 'error', reject )
			child.on( 'close', code => {

				const exitCode = code ?? 1
				if ( exitCode !== 0 ) process.exitCode = exitCode
				resolve( exitCode )

			} )

		} )

	}

	async python( input: string ) {

		const code = await this.#getInput( input )
		return await this.#exec( 'python3', [ '-c', code ] )

	}

	async node( input: string ) {

		const code = await this.#getInput( input )
		return await this.#exec( 'node', [ '-e', code ] )

	}

	async jxa( input: string ) {

		const code = await this.#getInput( input )
		console.log( await runJXACode( code ) )

	}

	async bash( input: string ) {

		const code = await this.#getInput( input )
		return await this.#exec( 'bash', [ '-c', code ] )

	}

	async osascript( input: string ) {

		const code = await this.#getInput( input )
		return await this.#exec( 'osascript', [ '-e', code ] )

	}

}
