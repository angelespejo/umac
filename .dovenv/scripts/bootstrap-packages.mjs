#!/usr/bin/env node

import {
	spawn,
	spawnSync,
} from 'node:child_process'
import {
	existsSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import {
	join,
	resolve,
} from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath }       from 'node:url'

const ROOT  = resolve( fileURLToPath( new URL( '../..', import.meta.url ) ) )
const args  = process.argv.slice( 2 )
const flags = new Set( args )

if ( flags.has( '--help' ) || flags.has( '-h' ) ) {

	console.log( `Usage: node .dovenv/scripts/bootstrap-packages.mjs [options]

Publishes public workspace packages missing from npm (first publish with 2FA
through the npm CLI) and configures npm Trusted Publishing (OIDC) for every
public package.

Options:
  --trust-only     Only configure Trusted Publishing
  --publish-only   Only publish packages missing from npm
  --dry-run        Show what would be done without publishing or changing trust
  -h, --help       Show this help

Requires an authenticated npm session (npm login) and an npm CLI with
\`npm trust\` support. If the current npm lacks it, the script falls back to
\`npx --yes npm@latest\`.` )

	process.exit( 0 )

}

const trustOnly   = flags.has( '--trust-only' )
const publishOnly = flags.has( '--publish-only' )
const dryRun      = flags.has( '--dry-run' )

if ( trustOnly && publishOnly ) {

	console.error( 'Use only one of --trust-only or --publish-only.' )
	process.exit( 1 )

}

const rootPkg  = JSON.parse( readFileSync( join( ROOT, 'package.json' ), 'utf8' ) )
const extra    = rootPkg.extra || {}
const REPO     = `${extra.githubAccount}/${extra.id}`
const WORKFLOW = process.env.UMAC_TRUST_WORKFLOW || 'check.yml'
const NPM_CWD  = tmpdir()
const NPM_ENV  = {
	...process.env,
	npm_config_provenance : 'false',
}

if ( !REPO || REPO === 'undefined/undefined' ) {

	console.error( 'Could not resolve repository from package.json extra.githubAccount/extra.id.' )
	process.exit( 1 )

}

const resolveNpm = () => {

	const npmTrust = spawnSync( 'npm', [ 'trust', '--help' ], {
		cwd   : NPM_CWD,
		stdio : 'ignore',
	} )
	if ( npmTrust.status === 0 ) return [ 'npm' ]

	const npxTrust = spawnSync( 'npx', [
		'--yes',
		'npm@latest',
		'trust',
		'--help',
	], {
		cwd   : NPM_CWD,
		stdio : 'ignore',
	} )
	if ( npxTrust.status === 0 ) return [
		'npx',
		'--yes',
		'npm@latest',
	]

	throw new Error( 'An npm CLI with `npm trust` support is required. Update npm or run with Node 24.15+.' )

}

const NPM = resolveNpm()

const runNpm = ( npmArgs, options = {} ) => {

	const [ cmd, ...prefix ] = NPM
	return spawnSync( cmd, [ ...prefix, ...npmArgs ], {
		cwd   : NPM_CWD,
		stdio : 'inherit',
		env   : NPM_ENV,
		...options,
	} )

}

const runNpmCapture = npmArgs => {

	const [ cmd, ...prefix ] = NPM
	return spawnSync( cmd, [ ...prefix, ...npmArgs ], {
		cwd      : NPM_CWD,
		encoding : 'utf8',
		env      : NPM_ENV,
	} )

}

const runNpmTeeStderr = npmArgs => new Promise( resolve => {

	const [ cmd, ...prefix ] = NPM
	const child              = spawn( cmd, [ ...prefix, ...npmArgs ], {
		cwd   : NPM_CWD,
		env   : NPM_ENV,
		stdio : [
			'inherit',
			'inherit',
			'pipe',
		],
	} )

	let stderr = ''

	child.stderr.on( 'data', chunk => {

		stderr += chunk.toString()
		process.stderr.write( chunk )

	} )

	child.on( 'error', error => resolve( {
		status : 1,
		stderr : error.message,
	} ) )
	child.on( 'close', status => resolve( {
		status : status ?? 1,
		stderr,
	} ) )

} )

const getPublicPackages = () => {

	const packages = []

	for ( const base of [ 'packages', 'packages/plugin' ] ) {

		const basePath = join( ROOT, base )
		if ( !existsSync( basePath ) ) continue

		for ( const dirName of readdirSync( basePath ) ) {

			const dir  = join( basePath, dirName )
			const file = join( dir, 'package.json' )
			if ( !existsSync( file ) ) continue

			const pkg = JSON.parse( readFileSync( file, 'utf8' ) )
			if ( pkg.private === true || pkg.private === 'true' ) continue

			packages.push( {
				name    : pkg.name,
				version : pkg.version,
				dir,
			} )

		}

	}

	return packages.sort( ( a, b ) => a.name.localeCompare( b.name ) )

}

const registryURL = name => `https://registry.npmjs.org/${encodeURIComponent( name ).replace( /^%40/, '@' )}`

const packageExists = async name => {

	try {

		const res = await fetch( registryURL( name ), { headers: { accept: 'application/json' } } )
		return res.status === 200

	}
	catch {

		return false

	}

}

const waitForPackage = async ( name, attempts = 15 ) => {

	for ( let i = 0; i < attempts; i++ ) {

		if ( await packageExists( name ) ) return true
		await sleep( 2000 )

	}

	return false

}

const publishMissing = async packages => {

	const missing = []

	for ( const pkg of packages ) {

		const exists = await packageExists( pkg.name )
		console.log( `${exists ? '✓' : '→'} ${pkg.name}${exists ? ' already exists on npm' : ` is missing on npm (${pkg.version})`}` )
		if ( !exists ) missing.push( pkg )

	}

	if ( !missing.length ) return []

	if ( dryRun ) {

		console.log( '\nDry run: would publish:', missing.map( p => `${p.name}@${p.version}` ).join( ', ' ) )
		return missing

	}

	for ( const pkg of missing ) {

		console.log( `\n── Publishing ${pkg.name}@${pkg.version} ──` )

		const build = spawnSync( 'pnpm', [
			'--filter',
			pkg.name,
			'build',
		], {
			cwd   : ROOT,
			stdio : 'inherit',
		} )
		if ( build.status !== 0 ) throw new Error( `Build failed for ${pkg.name}` )

		const packDir = mkdtempSync( join( tmpdir(), 'umac-pack-' ) )

		try {

			const pack = spawnSync( 'pnpm', [
				'--filter',
				pkg.name,
				'pack',
				'--pack-destination',
				packDir,
			], {
				cwd      : ROOT,
				encoding : 'utf8',
			} )

			if ( pack.status !== 0 )
				throw new Error( `pnpm pack failed for ${pkg.name}: ${( pack.stderr || pack.stdout || '' ).trim()}` )

			const tarball = readdirSync( packDir ).find( file => file.endsWith( '.tgz' ) )
			if ( !tarball ) throw new Error( `No tarball generated for ${pkg.name}` )

			const tarballPath = join( packDir, tarball )
			console.log( `Publishing ${tarball}. npm may ask you to authenticate with 2FA in the browser...` )

			const publish = runNpm( [
				'publish',
				tarballPath,
				'--access',
				'public',
				'--provenance=false',
			] )

			if ( publish.status !== 0 ) throw new Error( `npm publish failed for ${pkg.name}` )

			if ( !( await waitForPackage( pkg.name ) ) )
				throw new Error( `Published ${pkg.name}, but it is not visible in the registry yet` )

			console.log( `✓ Published ${pkg.name}@${pkg.version}` )

		}
		finally {

			rmSync( packDir, {
				recursive : true,
				force     : true,
			} )

		}

	}

	return missing

}

const hasTrust = name => {

	const result = runNpmCapture( [
		'trust',
		'list',
		name,
	] )
	if ( result.status !== 0 ) return false

	const output = `${result.stdout || ''}\n${result.stderr || ''}`
	return output.includes( `repository: ${REPO}` ) && output.includes( `file: ${WORKFLOW}` )

}

const ensureTrust = async packages => {

	for ( const pkg of packages ) {

		if ( hasTrust( pkg.name ) ) {

			console.log( `✓ Trusted Publisher already configured for ${pkg.name}` )
			continue

		}

		if ( dryRun ) {

			console.log( `Dry run: would configure Trusted Publisher for ${pkg.name}` )
			continue

		}

		console.log( `→ Configuring Trusted Publisher for ${pkg.name} (${REPO}, ${WORKFLOW})...` )

		const result = await runNpmTeeStderr( [
			'trust',
			'github',
			pkg.name,
			'--file',
			WORKFLOW,
			'--repo',
			REPO,
			'--allow-publish',
			'--allow-stage-publish',
			'--yes',
			'--no-engine-strict',
		] )

		if ( result.status !== 0 ) {

			// npm returns E409 when the publisher already exists; the pre-check can
			// miss it if `npm trust list` required 2FA.
			if ( /E409|409 Conflict|already exists/i.test( result.stderr ) ) {

				console.log( `✓ Trusted Publisher already exists for ${pkg.name}` )
				continue

			}

			throw new Error( `Could not configure Trusted Publisher for ${pkg.name}` )

		}

		console.log( `✓ Trusted Publisher added for ${pkg.name}` )

	}

}

const packages = getPublicPackages()

console.log( `Public packages (${packages.length}): ${packages.map( p => p.name ).join( ', ' )}` )
console.log( `Repository: ${REPO} · Workflow: ${WORKFLOW}\n` )

try {

	if ( !trustOnly ) await publishMissing( packages )
	if ( !publishOnly ) await ensureTrust( packages )

	console.log( '\nBootstrap completed.' )

}
catch ( error ) {

	console.error( `\n${error instanceof Error ? error.message : String( error )}` )
	process.exit( 1 )

}
