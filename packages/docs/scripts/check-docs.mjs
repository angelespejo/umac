import fs                from 'node:fs/promises'
import path              from 'node:path'
import { pathToFileURL } from 'node:url'

import { buildReadmes } from './build-readmes.mjs'
import {
	DOCS_ROOT,
	ROOT,
	discoverPlugins,
	exists,
	listFiles,
	readText,
} from './shared.mjs'
import { syncDocs } from './sync-docs.mjs'

const errors = []

const requireFile = async ( relativePath, reason ) => {

	if ( !( await exists( path.join( ROOT, relativePath ) ) ) )
		errors.push( `Missing ${relativePath}${reason ? ` (${reason})` : ''}.` )

}

const checkReadmes = async () => {

	const outputs = await buildReadmes()

	for ( const [ file, expected ] of outputs ) {

		const target  = path.join( ROOT, file )
		const current = await fs.readFile( target, 'utf8' ).catch( () => null )

		if ( current !== expected )
			errors.push( `README is not up to date: ${file}. Run "pnpm docs:readmes".` )

	}

}

const checkLinks = async manifest => {

	const validRoutes = new Set( [
		'/',
		'/plugins/',
		...manifest.guide.map( page => page.route ),
		...manifest.plugins.flatMap( plugin => plugin.pages.map( page => page.route ) ),
		...manifest.corePackages.flatMap( core => core.pages.map( page => page.route ) ),
	] )

	const checkFile = async ( file, label ) => {

		const content = await readText( file )
		const regex   = /\]\((\/[^)\s]+)\)/g
		let match

		while ( ( match = regex.exec( content ) ) ) {

			const raw   = match[1]
			const clean = raw.split( '#' )[0].split( '?' )[0]
			if ( !clean || clean.startsWith( '//' ) ) continue
			if ( /\.[a-zA-Z0-9]+$/.test( clean ) ) continue
			const normalized = clean.length > 1 ? clean.replace( /\/$/, '' ) : clean
			const candidates = [
				clean,
				normalized,
				`${normalized}/`,
			]
			if ( !candidates.some( candidate => validRoutes.has( candidate ) ) )
				errors.push( `Broken internal link in ${label}: ${raw}` )

		}

	}

	const rootFiles = ( await listFiles( DOCS_ROOT ) ).filter( file => file.endsWith( '.md' ) && !file.startsWith( 'todo/' ) )
	for ( const file of rootFiles ) await checkFile( path.join( DOCS_ROOT, file ), `docs/${file}` )

	const plugins = await discoverPlugins()
	for ( const plugin of plugins ) {

		const files = ( await listFiles( plugin.docsDir ) ).filter( file => file.endsWith( '.md' ) )
		for ( const file of files ) await checkFile( path.join( plugin.docsDir, file ), `packages/plugin/${plugin.slug}/docs/${file}` )

	}

}

const main = async () => {

	const plugins = await discoverPlugins()

	for ( const plugin of plugins ) {

		for ( const file of [
			'index.md',
			'cli.md',
			'library.md',
		] )
			await requireFile( `packages/plugin/${plugin.slug}/docs/${file}`, `plugin ${plugin.slug}` )

	}

	for ( const file of [
		'index.md',
		'cli.md',
		'library.md',
	] )
		await requireFile( `packages/umac/docs/${file}`, 'umac CLI' )

	for ( const file of [ 'index.md', 'library.md' ] )
		await requireFile( `packages/utils/docs/${file}`, 'utils library' )

	for ( const file of [
		'index.md',
		'guide/getting-started.md',
		'guide/installation.md',
		'guide/cli-vs-library.md',
		'guide/using-as-library.md',
		'guide/contributing.md',
		'guide/deploying-docs.md',
	] )
		await requireFile( `docs/${file}`, 'workspace documentation' )

	const manifest = await syncDocs()
	await checkReadmes()
	await checkLinks( manifest )

	if ( errors.length ) {

		console.error( `Documentation check failed with ${errors.length} error(s):\n` )
		for ( const error of errors ) console.error( `- ${error}` )
		process.exitCode = 1
		return

	}

	console.log( `Documentation check passed: ${plugins.length} plugins, ${manifest.guide.length} guide pages, ${manifest.corePackages.length} core packages.` )

}

if ( process.argv[1] && import.meta.url === pathToFileURL( path.resolve( process.argv[1] ) ).href ) {

	main().catch( error => {

		console.error( error )
		process.exitCode = 1

	} )

}
