import {
	run,
	runInteractive,
} from '@umac-js/utils'

export class Spotlight {

	async status( part: string = '/' ) {

		const result = await run( 'mdutil', [ '-s', part ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || `Could not get the Spotlight status of ${part}` )

		return result.stdout.trim().endsWith( 'enabled.' )

	}

	async activate( option: boolean | 'toggle', part: string = '/' ) {

		if ( option === 'toggle' ) option = !( await this.status( part ) )

		const code = await runInteractive( 'sudo', [
			'mdutil',
			'-i',
			option ? 'on' : 'off',
			part,
		] )
		if ( code !== 0 ) throw new Error( `Could not change the Spotlight status of ${part}` )

		return await this.status( part )

	}

}
