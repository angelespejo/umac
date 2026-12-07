import { run } from '@umac-js/utils'

export class DarkMode {

	#app = 'System Events'
	#target = 'appearance preferences'
	#property = 'dark mode'

	async #getOSAProperties() {

		const result = await run( 'osascript', [ '-e', `tell application "${this.#app}" to get ${this.#property} of ${this.#target}` ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || `osascript failed (exit ${result.code})` )
		return result.stdout.trim() === 'true'

	}

	async #setOSAProperties( value: boolean ) {

		const result = await run( 'osascript', [ '-e', `tell application "${this.#app}" to set ${this.#property} of ${this.#target} to ${value}` ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || `osascript failed (exit ${result.code})` )
		return result.stdout

	}

	async toggle() {

		const status = await this.#getOSAProperties()

		return await this.#setOSAProperties( !status )

	}

	async getStatus() {

		return await this.#getOSAProperties()

	}

	async enable() {

		return await this.#setOSAProperties( true )

	}

	async disable() {

		return await this.#setOSAProperties( false )

	}

}
