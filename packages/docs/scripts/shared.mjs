import fs                        from 'node:fs/promises'
import path                      from 'node:path'
import {
	fileURLToPath, pathToFileURL,
} from 'node:url'

export const ROOT = path.resolve( fileURLToPath( new URL( '../../..', import.meta.url ) ) )
export const DOCS_PKG = path.join( ROOT, 'packages', 'docs' )
export const DOCS_SRC = path.join( DOCS_PKG, 'src' )
export const DOCS_ROOT = path.join( ROOT, 'docs' )
export const VITEPRESS = path.join( DOCS_PKG, '.vitepress' )
export const GENERATED = path.join( VITEPRESS, 'generated' )
export const MANIFEST = path.join( GENERATED, 'manifest.json' )
export const DOCS_URL = 'https://umac.pigeonposse.com'
export const GITHUB_URL = 'https://github.com/angelespejo/umac'
export const REPO_RAW = 'https://raw.githubusercontent.com/angelespejo/umac/main'

export const PLUGIN_ALIASES = {
	workflow    : 'wf',
	interacting : 'interact',
	desktop     : 'desk',
	terminal    : 'term',
	system      : 'sys',
	image       : 'img',
	display     : 'disp',
}

export const PLUGIN_ORDER = [
	'app',
	'appearance',
	'audio',
	'bluetooth',
	'cache',
	'calendar',
	'defaults',
	'desktop',
	'disk',
	'display',
	'doctor',
	'files',
	'finder',
	'fonts',
	'image',
	'interacting',
	'launch',
	'messages',
	'network',
	'notes',
	'open',
	'pdf',
	'print',
	'reminders',
	'run',
	'shortcuts',
	'speech',
	'spotlight',
	'system',
	'terminal',
	'video',
	'window',
	'workflow',
]

const ANSI_RE = new RegExp( `${String.fromCharCode( 27 )}\\[[0-9;]*m`, 'g' )

export const stripAnsi = value => String( value ?? '' ).replace( ANSI_RE, '' )

export const exists = async file => {

	try {

		await fs.access( file )
		return true

	}
	catch {

		return false

	}

}

export const readText = file => fs.readFile( file, 'utf8' )

export const readJson = async file => JSON.parse( await readText( file ) )

export const writeText = async ( file, content ) => {

	await fs.mkdir( path.dirname( file ), { recursive: true } )
	await fs.writeFile( file, content, 'utf8' )

}

export const toPosix = value => value.split( path.sep ).join( '/' )

export const listFiles = async ( dir, base = dir ) => {

	if ( !( await exists( dir ) ) ) return []

	const entries = await fs.readdir( dir, { withFileTypes: true } )
	const files   = []

	for ( const entry of entries ) {

		const full = path.join( dir, entry.name )

		if ( entry.isDirectory() ) files.push( ...await listFiles( full, base ) )
		else if ( entry.isFile() ) files.push( toPosix( path.relative( base, full ) ) )

	}

	return files.sort()

}

export const parseFrontmatter = source => {

	const match = source.match( /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/ )

	if ( !match ) return {
		data : {},
		body : source,
	}

	const data = {}

	for ( const line of match[1].split( /\r?\n/ ) ) {

		const item = line.match( /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/ )
		if ( !item ) continue
		let value = item[2].trim()
		if ( ( value.startsWith( '"' ) && value.endsWith( '"' ) ) || ( value.startsWith( '\'' ) && value.endsWith( '\'' ) ) )
			value = value.slice( 1, -1 )
		if ( value === 'true' ) value = true
		else if ( value === 'false' ) value = false
		else if ( /^-?\d+(\.\d+)?$/.test( value ) ) value = Number( value )
		data[item[1]] = value

	}

	return {
		data,
		body : source.slice( match[0].length ),
	}

}

export const titleFromSlug = slug => {

	const special = {
		app         : 'App',
		appearance  : 'Appearance',
		audio       : 'Audio',
		bluetooth   : 'Bluetooth',
		cache       : 'Cache',
		calendar    : 'Calendar',
		defaults    : 'Defaults',
		desktop     : 'Desktop',
		disk        : 'Disk',
		display     : 'Display',
		doctor      : 'Doctor',
		files       : 'Files',
		finder      : 'Finder',
		fonts       : 'Fonts',
		image       : 'Image',
		interacting : 'Interacting',
		launch      : 'Launch',
		messages    : 'Messages',
		network     : 'Network',
		notes       : 'Notes',
		open        : 'Open',
		pdf         : 'PDF',
		print       : 'Print',
		reminders   : 'Reminders',
		run         : 'Run',
		shortcuts   : 'Shortcuts',
		speech      : 'Speech',
		spotlight   : 'Spotlight',
		system      : 'System',
		terminal    : 'Terminal',
		video       : 'Video',
		window      : 'Window',
		workflow    : 'Workflow',
		umac        : 'umac CLI',
		utils       : 'Utils',
	}

	return special[slug] ?? slug.charAt( 0 ).toUpperCase() + slug.slice( 1 )

}

export const routeForFile = ( relativePath, prefix = '' ) => {

	const normalized = relativePath.replace( /\\/g, '/' ).replace( /\.md$/, '' )
	let route

	if ( normalized === 'index' ) route = '/'
	else if ( normalized.endsWith( '/index' ) ) route = `/${normalized.slice( 0, -'/index'.length )}/`
	else route = `/${normalized}`

	route = prefix ? `${prefix.replace( /\/$/, '' )}${route === '/' ? '/' : route}` : route

	return route === '' ? '/' : route

}

const getPageTitle = ( body, fallback ) => {

	const heading = body.match( /^#\s+(.+)$/m )
	return heading ? stripAnsi( heading[1].trim() ) : fallback

}

export const discoverDocsDir = async ( {
	dir,
	prefix,
	sourceRoot,
} ) => {

	const files = ( await listFiles( dir ) ).filter( file => file.endsWith( '.md' ) )
	const pages = []

	for ( const file of files ) {

		const full      = path.join( dir, file )
		const raw       = await readText( full )
		const parsed    = parseFrontmatter( raw )
		const title     = parsed.data.title ? String( parsed.data.title ) : getPageTitle( parsed.body, titleFromSlug( file.replace( /\.md$/, '' ) ) )
		const order     = parsed.data.order !== undefined ? Number( parsed.data.order ) : file === 'index.md' ? 0 : 100
		const route     = routeForFile( file, prefix )
		const stagedRel = prefix === '/' ? file : `${prefix.replace( /^\/|\/$/g, '' )}/${file}`

		pages.push( {
			file,
			relativePath : stagedRel,
			route,
			title,
			description  : parsed.data.description ? String( parsed.data.description ) : '',
			order,
			sourcePath   : `${sourceRoot}/${file}`,
		} )

	}

	pages.sort( ( a, b ) => a.order - b.order || ( a.file === 'index.md' ? -1 : b.file === 'index.md' ? 1 : a.file.localeCompare( b.file ) ) )

	return pages

}

export const discoverPlugins = async () => {

	const root    = path.join( ROOT, 'packages', 'plugin' )
	const entries = await fs.readdir( root, { withFileTypes: true } )
	const plugins = []

	for ( const entry of entries ) {

		if ( !entry.isDirectory() ) continue

		const slug    = entry.name
		const dir     = path.join( root, slug )
		const pkgFile = path.join( dir, 'package.json' )
		if ( !( await exists( pkgFile ) ) ) continue

		const pkg     = await readJson( pkgFile )
		const docsDir = path.join( dir, 'docs' )
		const pages   = await discoverDocsDir( {
			dir        : docsDir,
			prefix     : `/plugins/${slug}/`,
			slug,
			sourceRoot : `packages/plugin/${slug}/docs`,
		} )

		const indexPage = pages.find( page => page.file === 'index.md' )

		plugins.push( {
			slug,
			command     : slug,
			alias       : PLUGIN_ALIASES[slug] ?? null,
			name        : pkg.name,
			version     : pkg.version,
			description : pkg.description,
			hasBin      : Boolean( pkg.bin && Object.keys( pkg.bin ).length ),
			binName     : pkg.bin ? Object.keys( pkg.bin )[0] : null,
			docsDir,
			docsUrl     : `${DOCS_URL}/plugins/${slug}/`,
			title       : titleFromSlug( slug ),
			order       : PLUGIN_ORDER.includes( slug ) ? PLUGIN_ORDER.indexOf( slug ) : 999,
			pages,
			indexPage,
			prefix      : `/plugins/${slug}/`,
		} )

	}

	plugins.sort( ( a, b ) => a.order - b.order || a.slug.localeCompare( b.slug ) )

	return plugins

}

export const discoverCorePackages = async () => {

	const cores = []

	const umacDocs = path.join( ROOT, 'packages', 'umac', 'docs' )
	if ( await exists( umacDocs ) ) {

		const pkg   = await readJson( path.join( ROOT, 'packages', 'umac', 'package.json' ) )
		const pages = await discoverDocsDir( {
			dir        : umacDocs,
			prefix     : '/cli/',
			slug       : 'umac',
			sourceRoot : 'packages/umac/docs',
		} )
		cores.push( {
			slug        : 'umac',
			title       : 'umac CLI',
			description : pkg.description,
			routePrefix : '/cli/',
			docsDir     : umacDocs,
			pages,
		} )

	}

	const utilsDocs = path.join( ROOT, 'packages', 'utils', 'docs' )
	if ( await exists( utilsDocs ) ) {

		const pkg   = await readJson( path.join( ROOT, 'packages', 'utils', 'package.json' ) )
		const pages = await discoverDocsDir( {
			dir        : utilsDocs,
			prefix     : '/utils/',
			slug       : 'utils',
			sourceRoot : 'packages/utils/docs',
		} )
		cores.push( {
			slug        : 'utils',
			title       : 'Utils',
			description : pkg.description,
			routePrefix : '/utils/',
			docsDir     : utilsDocs,
			pages,
		} )

	}

	return cores

}

export const discoverGuide = async () => {

	const files = ( await listFiles( DOCS_ROOT ) )
		.filter( file => file.endsWith( '.md' ) && !file.startsWith( 'todo/' ) && !file.startsWith( 'public/' ) )

	const pages = []

	for ( const file of files ) {

		const raw    = await readText( path.join( DOCS_ROOT, file ) )
		const parsed = parseFrontmatter( raw )
		const title  = parsed.data.title ? String( parsed.data.title ) : getPageTitle( parsed.body, file.replace( /\.md$/, '' ) )
		const order  = parsed.data.order !== undefined ? Number( parsed.data.order ) : file === 'index.md' ? 0 : 100
		const route  = file === 'index.md' ? '/' : routeForFile( file, '' )

		pages.push( {
			file,
			title,
			description  : parsed.data.description ? String( parsed.data.description ) : '',
			order,
			route,
			relativePath : file,
			sourcePath   : `docs/${file}`,
		} )

	}

	pages.sort( ( a, b ) => a.order - b.order || a.file.localeCompare( b.file ) )

	return pages

}

export const loadCliHelp = async slug => {

	const isCore = slug === 'umac'
	const file   = isCore
		? path.join( ROOT, 'packages', 'umac', 'src', 'main.ts' )
		: path.join( ROOT, 'packages', 'plugin', slug, 'src', 'main.ts' )
	const mod    = await import( `${pathToFileURL( file ).href}?t=${Date.now()}` )
	const cli    = mod.default ?? mod.cli

	if ( !cli?.helpOpts ) throw new Error( `Could not load CLI help options for ${slug}.` )

	return {
		helpOpts : cli.helpOpts,
		prefix   : isCore ? 'umac' : `umac ${slug}`,
	}

}

const escapeTable = value => stripAnsi( value )
	.replace( /\|/g, '\\|' )
	.replace( /</g, '&lt;' )
	.replace( />/g, '&gt;' )
	.replace( /\r?\n/g, ' ' )

const formatFlagTable = flags => {

	if ( !flags?.length ) return ''

	const lines = [ '| Flag | Description |', '| --- | --- |' ]

	for ( const flag of flags )
		lines.push( `| \`${escapeTable( flag.value )}\` | ${escapeTable( flag.desc ?? '' )} |` )

	return lines.join( '\n' )

}

const formatExamples = ( examples, prefix ) => {

	if ( !examples?.length ) return ''

	const lines = []

	for ( const example of examples ) {

		const desc = stripAnsi( example.desc ?? '' ).trim()
		if ( desc ) lines.push( `# ${desc}` )
		lines.push( stripAnsi( example.value ).replaceAll( '$0', prefix ) )

	}

	return `\`\`\`bash\n${lines.join( '\n' )}\n\`\`\``

}

const commandUsage = ( prefix, parents, entry ) => {

	const parts = [
		prefix,
		...parents,
		entry.value,
	].filter( Boolean )
	if ( entry.posicional ) {

		if ( typeof entry.posicional === 'string' ) parts.push( `<${entry.posicional}>` )
		else if ( entry.posicional === true && entry.value === 'path' ) parts.pop()

	}

	return parts.join( ' ' )

}

const renderCommandEntry = ( entry, prefix, parents, level, lines ) => {

	const usage = commandUsage( prefix, parents, entry )
	lines.push( `${'#'.repeat( level )} \`${usage}\``, '' )

	if ( entry.desc ) lines.push( stripAnsi( entry.desc ).trim(), '' )
	if ( entry.flags?.length ) {

		lines.push( formatFlagTable( entry.flags ), '' )

	}
	if ( entry.examples?.length ) {

		lines.push( formatExamples( entry.examples, prefix ), '' )

	}
	if ( entry.cmds?.length ) {

		for ( const child of entry.cmds ) renderCommandEntry( child, prefix, [ ...parents, entry.value ], level + 1, lines )

	}

}

export const renderCliReference = helpOpts => {

	const prefix = helpOpts.__prefix
	const lines  = []

	if ( helpOpts.flags?.length ) {

		lines.push( '## Options', '', formatFlagTable( helpOpts.flags ), '' )

	}

	if ( helpOpts.cmds?.length ) {

		lines.push( '## Commands', '' )
		if ( helpOpts.cmdsDesc ) lines.push( stripAnsi( helpOpts.cmdsDesc ), '' )
		for ( const entry of helpOpts.cmds ) renderCommandEntry( entry, prefix, [], 3, lines )

	}
	else {

		lines.push( '## Usage', '' )
		if ( helpOpts.desc ) lines.push( stripAnsi( helpOpts.desc ), '' )
		if ( helpOpts.examples?.length ) lines.push( formatExamples( helpOpts.examples, prefix ), '' )

	}

	if ( helpOpts.flagsGeneral?.length ) {

		lines.push( '## Global flags', '', formatFlagTable( helpOpts.flagsGeneral ), '' )

	}

	return lines.join( '\n' ).trim() + '\n'

}

export const replaceCliPlaceholders = async ( markdown, defaultSlug ) => {

	const matches = [ ...markdown.matchAll( /<!--\s*@umac:cli(?::([a-z0-9-]+))?\s*-->/g ) ]
	if ( !matches.length ) return markdown

	let output = markdown

	for ( const match of matches ) {

		const slug = match[1] || defaultSlug
		if ( !slug ) continue
		const {
			helpOpts, prefix,
		} = await loadCliHelp( slug )
		const reference = renderCliReference( {
			...helpOpts,
			__prefix : prefix,
		} )
		output          = output.replace( match[0], reference )

	}

	return output

}

const collectCommandRows = ( cmds, prefix, parents = [], rows = [] ) => {

	for ( const entry of cmds ?? [] ) {

		const command = [ ...parents, entry.value ].filter( Boolean ).join( ' ' )
		rows.push( {
			command : `${prefix} ${command}`.trim(),
			desc    : stripAnsi( entry.desc ?? '' ),
		} )
		if ( entry.cmds?.length ) collectCommandRows( entry.cmds, prefix, [ ...parents, entry.value ], rows )

	}

	return rows

}

export const renderCommandsTable = ( helpOpts, slug ) => {

	const prefix = slug === 'umac' ? 'umac' : `umac ${slug}`
	const rows   = collectCommandRows( helpOpts.cmds, prefix )

	if ( !rows.length ) {

		rows.push( {
			command : prefix,
			desc    : stripAnsi( helpOpts.desc ?? '' ),
		} )

	}

	const lines = [ '| Command | Description |', '| --- | --- |' ]

	for ( const row of rows ) lines.push( `| \`${row.command}\` | ${escapeTable( row.desc )} |` )

	return lines.join( '\n' )

}

export const collectExamples = ( helpOpts, slug, limit = 3 ) => {

	const prefix   = slug === 'umac' ? 'umac' : `umac ${slug}`
	const examples = []

	const addExamples = list => {

		for ( const example of list ?? [] ) {

			if ( examples.length >= limit ) return
			if ( !example?.value ) continue
			examples.push( {
				desc  : stripAnsi( example.desc ?? '' ).trim(),
				value : stripAnsi( example.value ).replaceAll( '$0', prefix ),
			} )

		}

	}

	const visitCommands = cmds => {

		for ( const entry of cmds ?? [] ) {

			addExamples( entry.examples )
			if ( entry.cmds?.length ) visitCommands( entry.cmds )
			if ( examples.length >= limit ) return

		}

	}

	addExamples( helpOpts.examples )
	if ( examples.length < limit ) visitCommands( helpOpts.cmds )

	return examples

}

export const renderQuickStart = ( helpOpts, slug, limit = 3 ) => {

	const examples = collectExamples( helpOpts, slug, limit )
	if ( !examples.length ) return ''

	const lines = []
	for ( const example of examples ) {

		if ( example.desc ) lines.push( `# ${example.desc}` )
		lines.push( example.value )

	}

	return `\`\`\`bash\n${lines.join( '\n' )}\n\`\`\``

}

export const extractSection = ( markdown, heading ) => {

	const lines = stripFrontmatter( markdown ).split( /\r?\n/ )
	const start = lines.findIndex( line => new RegExp( `^##\\s+${heading}\\s*$`, 'i' ).test( line ) )
	if ( start === -1 ) return ''
	let end = lines.length
	for ( let i = start + 1; i < lines.length; i++ ) {

		if ( /^##\s+/.test( lines[i] ) ) {

			end = i
			break

		}

	}
	return lines.slice( start + 1, end ).join( '\n' ).trim()

}

export const stripFrontmatter = source => parseFrontmatter( source ).body

export const extractFirstCodeBlock = ( markdown, lang ) => {

	const raw   = stripFrontmatter( markdown )
	const regex = /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g
	let match

	while ( ( match = regex.exec( raw ) ) ) {

		const codeLang = match[1].toLowerCase()
		if ( !lang || codeLang === lang.toLowerCase() ) return {
			lang : codeLang,
			code : match[2].trim(),
		}

	}
	return null

}

export const getPluginReadmeData = async plugin => {

	const indexPath   = path.join( plugin.docsDir, 'index.md' )
	const libraryPath = path.join( plugin.docsDir, 'library.md' )
	const cliPath     = path.join( plugin.docsDir, 'cli.md' )
	const indexMd     = ( await exists( indexPath ) ) ? await readText( indexPath ) : ''
	const libraryMd   = ( await exists( libraryPath ) ) ? await readText( libraryPath ) : ''
	const cliMd       = ( await exists( cliPath ) ) ? await readText( cliPath ) : ''

	const { data: frontmatter } = parseFrontmatter( indexMd )

	return {
		frontmatter,
		features     : extractSection( indexMd, 'Features' ),
		requirements : extractSection( indexMd, 'Requirements' ),
		libraryCode  : extractFirstCodeBlock( libraryMd, 'ts' ) ?? extractFirstCodeBlock( libraryMd, 'js' ) ?? extractFirstCodeBlock( libraryMd, 'bash' ),
		cliMd,
		indexMd,
		libraryMd,
	}

}

export const relativeFromRoot = file => toPosix( path.relative( ROOT, file ) )
