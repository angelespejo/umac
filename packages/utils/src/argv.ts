const getValueAfter = ( arr: string[], target: string ) => {

	const index = arr.indexOf( target )
	if ( index === -1 || index === arr.length - 1 ) return undefined
	return arr[index + 1]

}

/**
 * Parses CLI arguments.
 *
 * Rules:
 * - `--key=value` → flag with one value.
 * - `--key a b` → flag with all the following tokens until the next flag.
 * - `-k a` → same as above for short flags.
 * - `--no-key` → flag `key` with value `false`.
 * - `--` → the rest are literal positionals.
 * - `-abc` → cluster of boolean flags `a`, `b` and `c`.
 * - `-10` → positional (negative numbers are not flags).
 *
 * Values of flags are **never** returned as positionals, which is what makes
 * `notes list --name open` list notes instead of running the `open` command.
 */
export class Argv {

	/** Raw arguments, as received. */
	args        : string[]
	/** Positional arguments (commands and their values), without flag values. */
	positionals : string[] = []
	/** Parsed flags: `key → values[]`. A boolean flag present has an empty array. */
	flags = new Map<string, string[]>()

	#booleanFlags : Set<string>

	/**
	 * Creates a parsed argument list.
	 *
	 * @param rawArgs      - Arguments to parse.
	 * @param booleanFlags - Flags that never take values (e.g. `--json`). Without
	 *                     this, a boolean flag followed by positionals would
	 *                     consume them as values.
	 */
	constructor(
		public rawArgs: string[],
		booleanFlags: string[] = [],
	) {

		this.args          = rawArgs
		this.#booleanFlags = new Set( booleanFlags )
		this.#parse( rawArgs )

	}

	#isFlagToken( value: string ): boolean {

		if ( !value.startsWith( '-' ) || value === '-' ) return false
		if ( value.startsWith( '--' ) ) return value.length > 2
		// Negative numbers are values, not flags.
		return !/^-\d/.test( value )

	}

	#add( key: string, values: string[] ) {

		if ( !key ) return
		const prev = this.flags.get( key )
		if ( prev ) prev.push( ...values )
		else this.flags.set( key, [ ...values ] )

	}

	#greedy( index: number, args: string[] ) {

		const values: string[] = []
		let i                  = index + 1

		while ( i < args.length && args[i] !== '--' && !this.#isFlagToken( args[i] ) ) {

			values.push( args[i] )
			i++

		}

		return {
			values,
			end : i - 1,
		}

	}

	#parse( args: string[] ) {

		let endOfFlags = false

		for ( let i = 0; i < args.length; i++ ) {

			const arg = args[i]

			if ( !endOfFlags && arg === '--' ) {

				endOfFlags = true
				continue

			}

			if ( endOfFlags || !this.#isFlagToken( arg ) ) {

				this.positionals.push( arg )
				continue

			}

			i = arg.startsWith( '--' )
				? this.#parseLong( arg, i, args )
				: this.#parseShort( arg, i, args )

		}

	}

	#parseLong( arg: string, index: number, args: string[] ): number {

		const body = arg.slice( 2 )
		const eq   = body.indexOf( '=' )

		if ( eq !== -1 ) {

			this.#add( body.slice( 0, eq ), [ body.slice( eq + 1 ) ] )
			return index

		}

		if ( body.startsWith( 'no-' ) && body.length > 3 ) {

			this.#add( body.slice( 3 ), [ 'false' ] )
			return index

		}

		if ( this.#booleanFlags.has( body ) ) {

			this.#add( body, [] )
			return index

		}

		const {
			values, end,
		} = this.#greedy( index, args )
		this.#add( body, values )
		return end

	}

	#parseShort( arg: string, index: number, args: string[] ): number {

		const body = arg.slice( 1 )
		const eq   = body.indexOf( '=' )

		if ( eq !== -1 ) {

			this.#add( body.slice( 0, eq ), [ body.slice( eq + 1 ) ] )
			return index

		}

		if ( body.length === 1 ) {

			if ( this.#booleanFlags.has( body ) ) {

				this.#add( body, [] )
				return index

			}

			const {
				values, end,
			} = this.#greedy( index, args )
			this.#add( body, values )
			return end

		}

		// Cluster of boolean flags: -abc
		for ( const key of body ) this.#add( key, [] )
		return index

	}

	/**
	 * Checks if the number of options is less than or equal to 2.
	 *
	 * @returns {boolean} True if options exist, false otherwise.
	 */
	existsOpts(): boolean {

		return this.args.length <= 2

	}

	/**
	 * Returns the binary file name or command name.
	 *
	 * @returns {string} The binary or command name.
	 */
	getBin(): string {

		return this.args[0]

	}

	/**
	 * Retrieves the value of a flag based on the provided key.
	 *
	 * @param   {string}             key - The flag key to search for.
	 * @returns {string | undefined}     The first value if found, otherwise undefined.
	 */
	getCmd( key: string ): string | undefined {

		return this.value( key )

	}

	/**
	 * Retrieves multiple values for a command based on the provided key.
	 *
	 * @param   {string}               key - The command key to search for.
	 * @returns {string[] | undefined}     Values after the command, if any.
	 */
	getCmdValues( key: string ): string[] | undefined {

		const index = this.positionals.indexOf( key )
		if ( index === -1 ) return undefined

		const values = this.positionals.slice( index + 1 )
		return values.length ? values : undefined

	}

	/**
	 * Checks if there are any positional arguments.
	 *
	 * @returns {boolean} True if positional arguments exist, false otherwise.
	 */
	existsPositional(): boolean {

		return this.positionals.length > 0

	}

	/**
	 * Retrieves all positional arguments (flags and their values excluded).
	 *
	 * @returns {string[]} Array of positional arguments.
	 */
	getPositional(): string[] {

		return [ ...this.positionals ]

	}

	/**
	 * Retrieves a positional argument at the specified index.
	 *
	 * @param   {number}             position - The index of the positional argument.
	 * @returns {string | undefined}          The positional argument or undefined if not found.
	 */
	getPositionalAt( position: number ): string | undefined {

		return this.positionals[position]

	}

	getPositionalAfter( value: string ): string | undefined {

		return getValueAfter( this.positionals, value )

	}

	getCmds( ): string[] | undefined {

		if ( !this.positionals.length ) return undefined
		return [ ...this.positionals ]

	}

	/**
	 * Checks if a specific command exists.
	 *
	 * @param   {string}  cmd - The command to search for.
	 * @returns {boolean}     True if the command exists, false otherwise.
	 */
	existsCmd( cmd: string ): boolean {

		return this.positionals.includes( cmd )

	}

	/**
	 * Checks if a flag is present (`--foo`, `-f`, `--foo=bar`, `--no-foo`).
	 *
	 * @param key
	 */
	has( key: string ): boolean {

		return this.flags.has( key )

	}

	/**
	 * Returns the first value of a flag.
	 *
	 * @param key
	 */
	value( key: string ): string | undefined {

		return this.flags.get( key )?.[0]

	}

	/**
	 * Returns all values of a flag, or `undefined` when the flag is absent or
	 * has no values.
	 *
	 * @param key
	 */
	values( key: string ): string[] | undefined {

		const values = this.flags.get( key )
		return values && values.length ? [ ...values ] : undefined

	}

	/**
	 * Retrieves the value of a flag based on its key.
	 *
	 * @param   {string}             key - The flag key to search for.
	 * @returns {string | undefined}     The flag value if found, otherwise undefined.
	 */
	getFlagValue( key: string ): string | undefined {

		return this.value( key )

	}

	/**
	 * Retrieves multiple values for a flag based on its key.
	 *
	 * @param   {string}               key - The flag key to search for.
	 * @returns {string[] | undefined}     Array of flag values if found, otherwise undefined.
	 */
	getFlagValues( key: string ): string[] | undefined {

		return this.values( key )

	}

	/**
	 * Checks if a specific flag exists.
	 *
	 * @param   {string}  key - The flag key to search for.
	 * @returns {boolean}     True if the flag exists, false otherwise.
	 */
	existsFlag( key: string ): boolean {

		return this.has( key )

	}

}
