import { run } from '@umac-js/utils'

export class Say {

	async run( text: string ) {

		const result = await run( 'say', [ text ] )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `say failed (exit ${result.code})` )

		return result.stdout

	}

}
