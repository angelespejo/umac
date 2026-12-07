import {
	run,
	runAppleScript,
} from '@umac-js/utils'

export class FinderFiles {

	async isShowingAll(): Promise<boolean> {

		const result = await run( 'defaults', [
			'read',
			'com.apple.finder',
			'AppleShowAllFiles',
		] )

		if ( result.failed ) return false
		return result.stdout.trim() === '1'

	}

	async showAll( value: boolean | 'toggle' ) {

		if ( value === 'toggle' ) value = !( await this.isShowingAll() )

		const result = await run( 'defaults', [
			'write',
			'com.apple.finder',
			'AppleShowAllFiles',
			value ? '1' : '0',
		] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not update the dotfile visibility.' )

		await run( 'killall', [ 'Finder' ] )

		return await this.isShowingAll()

	}

}

export class Finder {

	files = new FinderFiles()

	async reload() {

		const result = await run( 'killall', [ 'Finder' ] )
		return result.stdout

	}

	async close() {

		const script = [ 'tell application "Finder" to quit', 'tell application "Finder" to activate' ].join( '\n' )

		return await runAppleScript( script )

	}

}
