import process             from 'node:process'
import { createInterface } from 'node:readline/promises'

import {
	errorStyle,
	Msg,
	successStyle,
	warnStyle,
} from './style'

export type IoOptions = {
	json?  : boolean
	quiet? : boolean
	yes?   : boolean
}

/**
 * Output helpers shared by every command.
 *
 * Keeps `--json` clean (no colors, no info logs) and centralizes
 * confirmations so `--yes` and non-TTY environments behave consistently.
 */
export type CliIO = {
	/** `--json`: only `data()` writes to stdout. */
	json    : boolean
	/** `--quiet`: hides info/success output. */
	quiet   : boolean
	/** `--yes`: skips confirmations. */
	yes     : boolean
	/** Writes machine-readable output. */
	data    : ( value: unknown ) => void
	/** Writes a result line. Hidden by `--json`, but not by `--quiet`. */
	out     : ( ...values: unknown[] ) => void
	/** Writes a plain line unless `--quiet`/`--json`. */
	log     : ( ...values: unknown[] ) => void
	success : ( value: Msg ) => void
	warn    : ( value: Msg ) => void
	error   : ( value: Msg ) => void
	/** Asks for confirmation. Returns `true` with `--yes`. */
	confirm : ( question: string ) => Promise<boolean>
}

export const createIO = ( options: IoOptions = {} ): CliIO => {

	const json  = options.json ?? false
	const quiet = options.quiet ?? false
	const yes   = options.yes ?? false

	const log = ( ...values: unknown[] ) => {

		if ( json || quiet ) return
		console.log( ...values )

	}

	return {
		json,
		quiet,
		yes,
		data : value => {

			console.log( JSON.stringify( value ) )

		},
		out : ( ...values: unknown[] ) => {

			if ( json ) return
			console.log( ...values )

		},
		log,
		success : value => log( successStyle( value ) ),
		warn    : value => {

			if ( json ) return
			console.warn( warnStyle( value ) )

		},
		error   : value => console.error( errorStyle( value ) ),
		confirm : async question => {

			if ( yes ) return true

			if ( json || !process.stdin.isTTY ) {

				console.error( warnStyle( [ 'Confirmation required', `${question} Use --yes to skip confirmations.` ] ) )
				return false

			}

			const rl = createInterface( {
				input  : process.stdin,
				output : process.stdout,
			} )

			const answer = await rl.question( `${question} [y/N] ` )
			rl.close()

			return /^y(es)?$/i.test( answer.trim() )

		},
	}

}
