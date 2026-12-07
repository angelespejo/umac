import {
	sh,
	type UmacCommandOpts,
} from '@umac-js/utils'

export type CliCore = {
	cmd : NonNullable<NonNullable<UmacCommandOpts['helpOpts']>['cmds']>[number]
	fn  : UmacCommandOpts['fn']
}

export const execute = async ( cmd: string ) => {

	const {
		failed,
		stderr,
		stdout,
	} = await sh( cmd )

	if ( failed ) throw new Error( stderr.trim() || `Command failed: ${cmd}` )
	return stdout

}
