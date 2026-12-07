import { defineConfig } from 'vitest/config'

const utilsEntry = new URL( './packages/utils/src/main.ts', import.meta.url ).pathname

export default defineConfig( {
	resolve : {
		alias : {
			// Test against the source, not the (possibly stale) build output.
			'@umac-js/utils' : utilsEntry,
		},
	},
	test : {
		include      : [ 'packages/**/src/**/*.test.ts' ],
		environment  : 'node',
		restoreMocks : true,
		clearMocks   : true,
	},
} )
