import {
	sh,
	type UmacCommandOpts,
} from '@umac-js/utils'

export type CliCore = {
	cmd : NonNullable<NonNullable<UmacCommandOpts['helpOpts']>['cmds']>[number]
	fn  : UmacCommandOpts['fn']
}

export const execute = async ( cmd: string ): Promise<string> => {

	const result = await sh( cmd )

	if ( result.failed )
		throw new Error( result.stderr.trim() || result.stdout.trim() || `Command failed (exit ${result.code}): ${cmd}` )

	return result.stdout

}
