import { readFileSync }  from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
	describe,
	expect,
	it,
} from 'vitest'

const workflowPath = fileURLToPath( new URL( '../../../.github/workflows/check.yml', import.meta.url ) )
const workflow     = readFileSync( workflowPath, 'utf8' )

const ARM_RUNNER_RE   = /runs-on:\s*(macos-latest|macos-1[45]|macos-2[0-9])(-xlarge)?\s*$/m
const INTEL_RUNNER_RE = /runs-on:\s*[^\n]*(intel|-large\b)/i

describe( 'release workflow runner', () => {

	it( 'uses a macOS ARM64 runner so both arm64 and x64 binaries are built', () => {

		expect( workflow, 'check.yml must target an ARM64 macOS runner (macos-latest)' ).toMatch( ARM_RUNNER_RE )
		expect( workflow, 'check.yml must never target an Intel macOS runner' ).not.toMatch( INTEL_RUNNER_RE )

	} )

	it( 'builds binaries and attaches every compressed binary to the release', () => {

		expect( workflow ).toContain( 'pnpm build && pnpm build-bin' )
		expect( workflow ).toContain( 'packages/umac/build/compress/*' )

	} )

} )
