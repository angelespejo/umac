import fs                from 'node:fs/promises'
import path              from 'node:path'
import { pathToFileURL } from 'node:url'

import {
	DOCS_ROOT,
	DOCS_SRC,
	GENERATED,
	MANIFEST,
	discoverCorePackages,
	discoverGuide,
	discoverPlugins,
	exists,
	listFiles,
	readText,
	replaceCliPlaceholders,
	writeText,
} from './shared.mjs'

const copyTree = async ( from, to, filter = () => true ) => {

	const files = await listFiles( from )

	for ( const file of files ) {

		if ( !filter( file ) ) continue
		await fs.mkdir( path.dirname( path.join( to, file ) ), { recursive: true } )
		await fs.copyFile( path.join( from, file ), path.join( to, file ) )

	}

}

const syncRootDocs = async () => {

	const pages = await discoverGuide()

	for ( const page of pages ) {

		const source = path.join( DOCS_ROOT, page.file )
		const raw    = await readText( source )
		const output = await replaceCliPlaceholders( raw )
		await writeText( path.join( DOCS_SRC, page.file ), output )

	}

	if ( await exists( path.join( DOCS_ROOT, 'public' ) ) )
		await copyTree( path.join( DOCS_ROOT, 'public' ), path.join( DOCS_SRC, 'public' ) )

	return pages

}

const syncPluginDocs = async plugin => {

	const files      = ( await listFiles( plugin.docsDir ) ).filter( file => !file.startsWith( 'public/' ) )
	const targetRoot = path.join( DOCS_SRC, 'plugins', plugin.slug )
	const publicRoot = path.join( DOCS_SRC, 'public', 'plugins', plugin.slug )

	if ( await exists( path.join( plugin.docsDir, 'public' ) ) )
		await copyTree( path.join( plugin.docsDir, 'public' ), publicRoot )

	for ( const file of files ) {

		const source = path.join( plugin.docsDir, file )
		const target = path.join( targetRoot, file )

		if ( file.endsWith( '.md' ) ) {

			const raw    = await readText( source )
			const output = await replaceCliPlaceholders( raw, plugin.slug )
			await writeText( target, output )

		}
		else {

			await fs.mkdir( path.dirname( target ), { recursive: true } )
			await fs.copyFile( source, target )

		}

	}

}

const syncCoreDocs = async core => {

	const prefix = core.routePrefix.replace( /^\/|\/$/g, '' )
	const target = path.join( DOCS_SRC, prefix )
	const files  = ( await listFiles( core.docsDir ) ).filter( file => !file.startsWith( 'public/' ) )

	if ( await exists( path.join( core.docsDir, 'public' ) ) )
		await copyTree( path.join( core.docsDir, 'public' ), path.join( DOCS_SRC, 'public', prefix ) )

	for ( const file of files ) {

		const source = path.join( core.docsDir, file )
		const dest   = path.join( target, file )

		if ( file.endsWith( '.md' ) ) {

			const raw    = await readText( source )
			const output = await replaceCliPlaceholders( raw, core.slug )
			await writeText( dest, output )

		}
		else {

			await fs.mkdir( path.dirname( dest ), { recursive: true } )
			await fs.copyFile( source, dest )

		}

	}

}

const generatePluginsIndex = async plugins => {

	const lines = [
		'---',
		'title: Plugins',
		'description: Native macOS utilities included with umac.',
		'order: 10',
		'---',
		'',
		'![umac banner](/banner.png)',
		'',
		'# Plugins',
		'',
		'`umac` ships with a collection of native macOS plugins. Each plugin is available through the umbrella `umac` CLI, as an npm library and (when installed from npm) as a standalone `umac-<plugin>` binary.',
		'',
		'Install the complete CLI with Homebrew:',
		'',
		'```bash',
		'brew tap angelespejo/umac',
		'brew install umac',
		'```',
		'',
		'Here are all the plugins:',
		'',
		'| Plugin | Command | Alias | Description |',
		'| --- | --- | --- | --- |',
	]

	for ( const plugin of plugins ) {

		const alias = plugin.alias ? `\`${plugin.alias}\`` : '-'
		lines.push( `| [${plugin.title}](/plugins/${plugin.slug}/) | \`umac ${plugin.slug}\` | ${alias} | ${plugin.description.replace( /\|/g, '\\|' )} |` )

	}

	lines.push(
		'',
		'## Core packages',
		'',
		'- [`umac` CLI](/cli/) — the umbrella command that groups every plugin.',
		'- [`@umac-js/utils`](/utils/) — shared helpers used to build plugins, scripts and CLIs.',
		'',
	)

	await writeText( path.join( DOCS_SRC, 'plugins', 'index.md' ), lines.join( '\n' ) )

}

/**
 * Copies all source documentation into the VitePress source directory and
 * generates the site manifest.
 *
 * @returns {Promise<object>} Generated docs manifest.
 */
export const syncDocs = async () => {

	await fs.rm( DOCS_SRC, {
		recursive : true,
		force     : true,
	} )
	await fs.mkdir( DOCS_SRC, { recursive: true } )
	await fs.mkdir( GENERATED, { recursive: true } )

	const plugins = await discoverPlugins()
	const cores   = await discoverCorePackages()
	const guide   = await syncRootDocs()

	for ( const plugin of plugins ) {

		if ( !( await exists( path.join( plugin.docsDir, 'index.md' ) ) ) )
			throw new Error( `Missing documentation index.md for plugin "${plugin.slug}": ${plugin.docsDir}` )

		await syncPluginDocs( plugin )

	}

	for ( const core of cores ) await syncCoreDocs( core )

	await generatePluginsIndex( plugins )

	const routes = {}

	for ( const page of guide ) routes[page.relativePath] = page.sourcePath
	for ( const plugin of plugins ) {

		for ( const page of plugin.pages ) routes[page.relativePath] = page.sourcePath

	}
	for ( const core of cores ) {

		for ( const page of core.pages ) routes[page.relativePath] = page.sourcePath

	}

	const manifest = {
		plugins : plugins.map( plugin => ( {
			slug        : plugin.slug,
			title       : plugin.title,
			command     : plugin.command,
			alias       : plugin.alias,
			name        : plugin.name,
			version     : plugin.version,
			description : plugin.description,
			docsUrl     : plugin.docsUrl,
			order       : plugin.order,
			pages       : plugin.pages.map( ( {
				relativePath, route, title, description, order, sourcePath,
			} ) => ( {
				relativePath,
				route,
				title,
				description,
				order,
				sourcePath,
			} ) ),
		} ) ),
		corePackages : cores.map( core => ( {
			slug        : core.slug,
			title       : core.title,
			description : core.description,
			routePrefix : core.routePrefix,
			pages       : core.pages.map( ( {
				relativePath, route, title, description, order, sourcePath,
			} ) => ( {
				relativePath,
				route,
				title,
				description,
				order,
				sourcePath,
			} ) ),
		} ) ),
		guide : guide.map( ( {
			relativePath, route, title, description, order, sourcePath,
		} ) => ( {
			relativePath,
			route,
			title,
			description,
			order,
			sourcePath,
		} ) ),
		routes,
	}

	await writeText( MANIFEST, JSON.stringify( manifest, null, 2 ) + '\n' )

	return manifest

}

if ( process.argv[1] && import.meta.url === pathToFileURL( path.resolve( process.argv[1] ) ).href ) {

	syncDocs()
		.then( manifest => {

			console.log( `Docs synced: ${manifest.plugins.length} plugins, ${manifest.guide.length} guide pages.` )
			return

		} )
		.catch( error => {

			console.error( error )
			process.exitCode = 1

		} )

}
