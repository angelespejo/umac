import fs                from 'node:fs'
import path              from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig }  from 'vitepress'
import llmstxtPlugin     from 'vitepress-plugin-llmstxt'

import {
	DOCS_ROOT,
	DOCS_URL,
	GITHUB_URL,
	ROOT,
	discoverPlugins,
} from '../scripts/shared.mjs'
import { syncDocs } from '../scripts/sync-docs.mjs'

const configDir    = path.dirname( fileURLToPath( import.meta.url ) )
const manifestFile = path.join( configDir, 'generated', 'manifest.json' )
const manifest     = JSON.parse( fs.readFileSync( manifestFile, 'utf8' ) )
const umacPkg      = JSON.parse( fs.readFileSync( path.join( ROOT, 'packages', 'umac', 'package.json' ), 'utf8' ) )
const CHANGELOG_URL = 'https://github.com/angelespejo/umac/blob/main/packages/umac/CHANGELOG.md'

const guideItems = manifest.guide
	.filter( page => page.route !== '/' )
	.map( page => ( {
		text : page.title,
		link : page.route,
	} ) )

const pluginItems = manifest.plugins.map( plugin => {

	const overview = plugin.pages.find( page => page.route === `/plugins/${plugin.slug}/` )
	const subpages = plugin.pages.filter( page => page.route !== `/plugins/${plugin.slug}/` )

	return {
		text     : plugin.title,
		link     : overview?.route ?? `/plugins/${plugin.slug}/`,
		collapsed: true,
		items    : subpages.map( page => ( {
			text : page.title,
			link : page.route,
		} ) ),
	}

} )

const coreItems = slug => {

	const core = manifest.corePackages.find( item => item.slug === slug )
	if ( !core ) return []

	return core.pages.map( page => ( {
		text : page.route === core.routePrefix ? 'Overview' : page.title,
		link : page.route,
	} ) )

}

const sidebar = [
	{
		text        : 'Guide',
		collapsible : true,
		collapsed   : true,
		items       : guideItems,
	},
	{
		text        : 'Plugins',
		collapsible : true,
		collapsed   : true,
		items       : [
			{
				text : 'All plugins',
				link : '/plugins/',
			},
			...pluginItems,
		],
	},
	{
		text        : 'CLI',
		collapsible : true,
		collapsed   : true,
		items       : coreItems( 'umac' ),
	},
	{
		text        : 'Utils',
		collapsible : true,
		collapsed   : true,
		items       : coreItems( 'utils' ),
	},
]

export default defineConfig( {
	title       : 'umac',
	description : 'Native terminal utilities and TypeScript libraries for macOS',
	lang        : 'en-US',
	srcDir      : './src',
	cleanUrls   : true,
	lastUpdated : false,
	sitemap     : { hostname: 'https://umac.pigeonposse.com' },
	head        : [
		[
			'meta',
			{
				name    : 'theme-color',
				content : '#000000',
			},
		],
		[
			'link',
			{
				rel  : 'icon',
				type : 'image/png',
				href : '/favicon.png',
			},
		],
		[
			'link',
			{
				rel  : 'preconnect',
				href : 'https://fonts.googleapis.com',
			},
		],
		[
			'link',
			{
				rel         : 'preconnect',
				href        : 'https://fonts.gstatic.com',
				crossorigin : 'anonymous',
			},
		],
		[
			'link',
			{
				rel  : 'stylesheet',
				href : 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Press+Start+2P&display=swap',
			},
		],
		[
			'meta',
			{
				name    : 'og:type',
				content : 'website',
			},
		],
		[
			'meta',
			{
				name    : 'og:title',
				content : 'umac — Native macOS utilities',
			},
		],
	],
	themeConfig : {
		logo      : '/logo.png',
		siteTitle : false,
		nav       : [
			{
				text        : 'Guide',
				link        : '/guide/getting-started',
				activeMatch : '/guide/',
			},
			{
				text        : 'Plugins',
				link        : '/plugins/',
				activeMatch : '/plugins/',
			},
			{
				text        : 'CLI',
				link        : '/cli/',
				activeMatch : '/cli/',
			},
			{
				text        : 'Utils',
				link        : '/utils/',
				activeMatch : '/utils/',
			},
			{
				text : `v${umacPkg.version}`,
				link : CHANGELOG_URL,
			},
		],
		sidebar,
		socialLinks : [
			{
				icon : 'github',
				link : GITHUB_URL,
			},
			{
				icon  : 'npm',
				link  : 'https://www.npmjs.com/package/umac',
				ariaLabel : 'npm',
			},
			{
				icon  : 'funding',
				link  : 'https://github.com/sponsors/angelespejo',
				ariaLabel : 'Funding',
			},
		],
		search : {
			provider : 'local',
			options  : {
				detailedView : true,
				translations : {
					button : 'Search documentation',
					modal  : {
						noResultsText    : 'No results found for',
						resetButtonTitle : 'Reset search',
						footer           : {
							selectText   : 'to select',
							navigateText : 'to navigate',
							closeText    : 'to close',
						},
					},
				},
			},
		},
		outline : {
			level : [ 2, 3 ],
			label : 'On this page',
		},
		footer : {
			message   : 'Released under the MIT License.',
			copyright : 'Copyright © Angelo / PigeonPosse',
		},
	},
	vite : {
		plugins : [
			llmstxtPlugin( {
				hostname : DOCS_URL,
				watch    : true,
			} ),
			{
				name : 'umac-docs-watch',
				async configureServer( server ) {

					const plugins   = await discoverPlugins()
					const watchDirs = [
						DOCS_ROOT,
						path.join( ROOT, 'packages', 'umac', 'docs' ),
						path.join( ROOT, 'packages', 'utils', 'docs' ),
						...plugins.map( plugin => plugin.docsDir ),
					]
					let timer       = null

					server.watcher.add( watchDirs )

					const onChange = file => {

						if ( !file.endsWith( '.md' ) ) return
						if ( !watchDirs.some( dir => file.startsWith( dir ) ) ) return
						clearTimeout( timer )
						timer = setTimeout( async () => {

							try {

								await syncDocs()
								server.ws.send( { type: 'full-reload' } )

							}
							catch ( error ) {

								console.error( error )

							}

						}, 150 )

					}

					server.watcher.on( 'add', onChange )
					server.watcher.on( 'change', onChange )
					server.watcher.on( 'unlink', onChange )

				},
			},
		],
	},
} )
