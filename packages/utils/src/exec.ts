import {
	execFile,
	spawn,
	type ExecFileException,
} from 'node:child_process'

/**
 * Result of a command execution.
 *
 * `stderr` is **not** a failure signal: many tools (Homebrew, git, etc.) write
 * progress or warnings there and still exit with code 0.
 */
export type ExecResult = {
	/** Process exit code. `127` when the binary does not exist, `124` on timeout. */
	code   : number
	stdout : string
	stderr : string
	/** `true` when `code !== 0`. */
	failed : boolean
}

export type ExecOptions = {
	cwd?       : string
	env?       : NodeJS.ProcessEnv
	/** Kill the process after this many milliseconds. */
	timeout?   : number
	maxBuffer? : number
	/** Content written to the process stdin. */
	input?     : string
}

const DEFAULT_MAX_BUFFER = 10 * 1024 * 1024

const normalizeCode = ( error: ExecFileException | null ): number => {

	if ( !error ) return 0
	if ( error.code === 'ENOENT' ) return 127
	if ( error.killed || error.signal === 'SIGTERM' ) return 124
	if ( typeof error.code === 'number' ) return error.code
	return 1

}

const toResult = (
	stdout: string | Buffer | undefined,
	stderr: string | Buffer | undefined,
	error: ExecFileException | null,
): ExecResult => {

	const code = normalizeCode( error )
	return {
		code,
		stdout : ( stdout ?? '' ).toString(),
		stderr : ( stderr ?? '' ).toString(),
		failed : code !== 0,
	}

}

const runFile = (
	file: string,
	args: string[],
	options: ExecOptions = {},
): Promise<ExecResult> => new Promise( resolve => {

	let child: ReturnType<typeof execFile>

	try {

		child = execFile(
			file,
			args,
			{
				cwd       : options.cwd,
				env       : options.env,
				timeout   : options.timeout,
				maxBuffer : options.maxBuffer ?? DEFAULT_MAX_BUFFER,
				encoding  : 'utf8',
			},
			( error, stdout, stderr ) => resolve( toResult( stdout, stderr, error ) ),
		)

	}
	catch ( error ) {

		resolve( {
			code   : 1,
			stdout : '',
			stderr : ( error as Error ).message,
			failed : true,
		} )
		return

	}

	if ( options.input !== undefined && child.stdin ) {

		child.stdin.write( options.input )
		child.stdin.end()

	}

} )

/**
 * Runs a binary **without a shell**.
 *
 * Arguments are passed as an array, so spaces, quotes and `$()` are never
 * interpreted by `/bin/sh`. Use this for every known binary.
 *
 * @param bin
 * @param args
 * @param options
 * @example
 * await run( 'brew', [ 'install', '--cask', 'vlc' ] )
 */
export const run = ( bin: string, args: string[] = [], options?: ExecOptions ) =>
	runFile( bin, args, options )

/**
 * Runs a command through `/bin/sh -c`.
 *
 * Only for commands where the shell is the point (user provided scripts,
 * pipelines, redirections). Never interpolate untrusted input here.
 *
 * @param cmd
 * @param options
 * @example
 * await sh( 'df -h' )
 */
export const sh = ( cmd: string, options?: ExecOptions ) =>
	runFile( '/bin/sh', [ '-c', cmd ], options )

/**
 * Like {@link run}, but throws a descriptive error when the exit code is not 0.
 *
 * @param bin
 * @param args
 * @param options
 */
export const runOk = async (
	bin: string,
	args: string[] = [],
	options?: ExecOptions,
): Promise<ExecResult> => {

	const result = await run( bin, args, options )
	if ( result.failed ) throw commandError( bin, args, result )
	return result

}

/**
 * Like {@link sh}, but throws a descriptive error when the exit code is not 0.
 *
 * @param cmd
 * @param options
 */
export const shOk = async (
	cmd: string,
	options?: ExecOptions,
): Promise<ExecResult> => {

	const result = await sh( cmd, options )
	if ( result.failed ) throw commandError( '/bin/sh', [ '-c', cmd ], result )
	return result

}

const commandError = ( bin: string, args: string[], result: ExecResult ) => {

	const detail = ( result.stderr || result.stdout )
		.trim()
		.split( '\n' )
		.slice( -5 )
		.join( '\n' )

	return new Error(
		`Command failed (exit ${result.code}): ${bin} ${args.join( ' ' )}${detail ? `\n${detail}` : ''}`,
	)

}

/**
 * Runs a binary attached to the current terminal (stdio inherited).
 *
 * Needed for interactive commands such as `sudo`.
 *
 * @param bin
 * @param args
 */
export const runInteractive = ( bin: string, args: string[] = [] ) =>
	new Promise<number>( resolve => {

		const child = spawn( bin, args, { stdio: 'inherit' } )
		child.on( 'error', () => resolve( 127 ) )
		child.on( 'close', code => resolve( code ?? 1 ) )

	} )

/**
 * Checks whether a binary is available in `PATH`.
 *
 * @param bin
 */
export const commandExists = async ( bin: string ): Promise<boolean> => {

	const result = await run( 'which', [ bin ] )
	return result.code === 0

}
