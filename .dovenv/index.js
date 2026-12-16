import { defineConfig }             from '@dovenv/core'
import { pigeonposseMonorepoTheme } from '@dovenv/theme-pigeonposse'
import { spawnSync }                from 'node:child_process'

import core from './const.js'

/**
 * Runs the workspace bootstrap script.
 *
 * @param   {object}   utils - Dovenv workspace utilities.
 * @param   {string[]} args  - Bootstrap script arguments.
 * @returns {void}
 */
const runBootstrapScript = ( utils, args ) => {

	const scriptPath = new URL( './scripts/bootstrap-packages.mjs', import.meta.url ).pathname
	const result     = spawnSync( process.execPath, [ scriptPath, ...args ], {
		cwd   : utils.wsDir,
		stdio : 'inherit',
	} )

	if ( result.status !== 0 ) throw new Error( `Bootstrap script failed with exit code ${result.status}` )

}

export default defineConfig(
	pigeonposseMonorepoTheme( { core } ),
	{
		custom : {
			trust : {
				desc : 'Set trust to npm repositories',
				fn   : async ( { utils } ) => runBootstrapScript( utils, [ '--trust-only' ] ),
			},
			bootstrap : {
				desc : 'Publish missing packages and configure npm Trusted Publishing',
				fn   : async ( { utils } ) => runBootstrapScript( utils, [] ),
			},
		},
	},
)
