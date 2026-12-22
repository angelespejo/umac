import fs                from 'node:fs/promises'
import path              from 'node:path'
import { pathToFileURL } from 'node:url'

import {
	DOCS_URL,
	ROOT,
	discoverPlugins,
	extractFirstCodeBlock,
	extractSection,
	loadCliHelp,
	parseFrontmatter,
	readText,
	renderCommandsTable,
	renderQuickStart,
	writeText,
} from './shared.mjs'

const npmBadge     = pkg => `[![npm](https://img.shields.io/npm/v/${pkg}?style=flat-square)](https://www.npmjs.com/package/${pkg})`
const licenseBadge = '[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE)'
const docsBadge    = link => `[![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](${link})`
const macBadge     = '[![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()'
const BANNER_URL   = 'https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png'
const banner       = link => `[![umac banner](${BANNER_URL})](${link})`

const cliInstallBlock = slug => `### CLI (all plugins)

\`\`\`bash
brew tap angelespejo/umac
brew install umac
umac ${slug} --help
\`\`\`

Or run it without installing:

\`\`\`bash
npx umac ${slug} --help
\`\`\`

The standalone \`umac-${slug}\` binary is also available when installing this package from npm.`

const pluginReadme = async plugin => {

	const { helpOpts } = await loadCliHelp( plugin.slug )
	const indexPath    = path.join( plugin.docsDir, 'index.md' )
	const libraryPath  = path.join( plugin.docsDir, 'library.md' )
	const indexMd      = ( await fs.readFile( indexPath, 'utf8' ).catch( () => '' ) )
	const libraryMd    = ( await fs.readFile( libraryPath, 'utf8' ).catch( () => '' ) )
	const frontmatter  = parseFrontmatter( indexMd ).data
	const description  = frontmatter.description ? String( frontmatter.description ) : plugin.description
	const features     = extractSection( indexMd, 'Features' )
	const requirements = extractSection( indexMd, 'Requirements' )
	const libraryCode  = extractFirstCodeBlock( libraryMd, 'ts' ) ?? extractFirstCodeBlock( libraryMd, 'js' )
	const quickStart   = renderQuickStart( helpOpts, plugin.slug, 3 )
	const commands     = renderCommandsTable( helpOpts, plugin.slug )
	const docsLink     = `${DOCS_URL}/plugins/${plugin.slug}/`
	const lines        = []

	lines.push(
		banner( docsLink ),
		'',
		`# ${plugin.name}`,
		'',
		`${npmBadge( plugin.name )} ${licenseBadge} ${docsBadge( docsLink )} ${macBadge}`,
		'',
		`> ${description}`,
		'',
	)

	if ( features ) lines.push( '## ✨ Features', '', features, '' )

	lines.push(
		'## 📦 Installation',
		'',
		cliInstallBlock( plugin.slug ),
		'',
		'### Library',
		'',
		'```bash',
		`npm install ${plugin.name}`,
		'# or',
		`pnpm add ${plugin.name}`,
		'# or',
		`yarn add ${plugin.name}`,
		'# or',
		`bun add ${plugin.name}`,
		'```',
		'',
		'## 🚀 Quick start',
		'',
		quickStart || `\`\`\`bash\numac ${plugin.slug} --help\n\`\`\``,
		'',
		'## 📋 Commands',
		'',
		commands,
		'',
		'## 🧩 Library',
		'',
	)

	if ( libraryCode ) {

		lines.push(
			`\`\`\`${libraryCode.lang || 'ts'}`,
			libraryCode.code,
			'```',
			'',
		)

	}

	lines.push(
		`See the [library reference](${docsLink}library) for the full API.`,
		'',
	)

	if ( requirements ) lines.push( '## ⚙️ Requirements', '', requirements, '' )

	lines.push(
		'## 📚 Documentation',
		'',
		`- [Plugin documentation](${docsLink})`,
		`- [CLI reference](${docsLink}cli)`,
		`- [Library reference](${docsLink}library)`,
		`- [Installation guide](${DOCS_URL}/guide/installation)`,
		`- [All plugins](${DOCS_URL}/plugins/)`,
		'',
		'## 📄 License',
		'',
		'MIT © [Angelo](https://github.com/angelespejo)',
		'',
	)

	return lines.join( '\n' )

}

const pluginTable = plugins => {

	const lines = [ '| Command | Alias | Package | Description |', '| --- | --- | --- | --- |' ]

	for ( const plugin of plugins ) {

		const alias = plugin.alias ? `\`${plugin.alias}\`` : '-'
		lines.push( `| [\`umac ${plugin.slug}\`](${DOCS_URL}/plugins/${plugin.slug}/) | ${alias} | [\`${plugin.name}\`](https://www.npmjs.com/package/${plugin.name}) | ${plugin.description.replace( /\|/g, '\\|' )} |` )

	}

	return lines.join( '\n' )

}

const rootReadme = async plugins => {

	const lines = []

	lines.push(
		banner( `${DOCS_URL}/` ),
		'',
		'# umac',
		'',
		`${npmBadge( 'umac' )} ${licenseBadge} ${docsBadge( `${DOCS_URL}/` )} ${macBadge}`,
		'',
		'> Native macOS utilities and TypeScript libraries. Offline and scriptable.',
		'',
		'**umac** groups a collection of focused macOS utilities behind one CLI (`umac`) and a set of npm libraries (`@umac-js/*`). It covers apps, files, cache, desktop, disks, display and keyboard backlight, Finder, image processing, messages, notes, Shortcuts, Spotlight, system control, Terminal, workflows and more.',
		'',
		'## ✨ Highlights',
		'',
		'- **Native macOS**: built on Apple frameworks (Vision, CoreImage, AppleScript, JXA, AppKit, IOKit and private display frameworks where needed).',
		'- **No cloud calls**: everything runs locally and offline.',
		'- **CLI + library**: use the umbrella `umac` command or import individual plugins with full TypeScript types.',
		'- **JSON output**: every command supports machine-readable output with `--json`.',
		'- **Homebrew ready**: install the complete CLI with a single Homebrew tap.',
		`- **${plugins.length} plugins**: ${plugins.map( plugin => plugin.title ).join( ', ' )}.`,
		'',
		'## 📦 Installation',
		'',
		'### Homebrew (recommended CLI)',
		'',
		'```bash',
		'brew tap angelespejo/umac',
		'brew install umac',
		'```',
		'',
		'### npm / npx',
		'',
		'```bash',
		'npx umac --help',
		'# or install globally',
		'npm install -g umac',
		'```',
		'',
		'### Standalone binary',
		'',
		'Prebuilt binaries for macOS are attached to every [GitHub release](https://github.com/angelespejo/umac/releases). Download the binary for your architecture, make it executable and move it to a directory in your `PATH`.',
		'',
		'### Libraries',
		'',
		'```bash',
		'npm install @umac-js/utils',
		'# or a specific plugin',
		'npm install @umac-js/image',
		'```',
		'',
		'## 🚀 Quick start',
		'',
		'```bash',
		'# Diagnose your macOS environment and permissions',
		'umac doctor',
		'',
		'# Analyze an image (metadata, OCR, description...)',
		'umac image info photo.jpg --describe',
		'umac image ocr screenshot.png',
		'',
		'# Control display and keyboard backlight',
		'umac display brightness 70',
		'umac display keyboard off',
		'',
		'# Open a file in Chrome',
		'umac open ./index.html --chrome',
		'```',
		'',
		'## 🔌 Plugins',
		'',
		pluginTable( plugins ),
		'',
		'Run `umac <plugin> --help` for the full command reference, or visit the [documentation site](https://umac.pigeonposse.com/plugins/).',
		'',
		'## 📚 Documentation',
		'',
		`- [Documentation site](${DOCS_URL}/)`,
		`- [Getting started](${DOCS_URL}/guide/getting-started)`,
		`- [Installation guide](${DOCS_URL}/guide/installation)`,
		`- [CLI vs library](${DOCS_URL}/guide/cli-vs-library)`,
		`- [Using umac as a library](${DOCS_URL}/guide/using-as-library)`,
		`- [umac CLI reference](${DOCS_URL}/cli/)`,
		`- [MCP, schema & completions](${DOCS_URL}/cli/mcp)`,
		`- [@umac-js/utils reference](${DOCS_URL}/utils/)`,
		`- [Contributing guide](${DOCS_URL}/guide/contributing)`,
		`- [Deploy docs to Cloudflare](${DOCS_URL}/guide/deploying-docs)`,
		'',
		'## 👨‍💻 Development',
		'',
		'```bash',
		'pnpm install',
		'pnpm build',
		'pnpm test',
		'',
		'# Documentation site',
		'pnpm docs:dev',
		'pnpm docs:build',
		'pnpm docs:readmes',
		'pnpm docs:check',
		'```',
		'',
		'This repository is a monorepo managed with pnpm and released with Changesets.',
		'',
		'## 📄 License',
		'',
		'MIT © [Angelo](https://github.com/angelespejo)',
		'',
	)

	return lines.join( '\n' )

}

const umacReadme = async plugins => {

	const help       = await loadCliHelp( 'umac' )
	const docsIndex  = await readText( path.join( ROOT, 'packages', 'umac', 'docs', 'index.md' ) ).catch( () => '' )
	const quickStart = extractSection( docsIndex, 'Quick start' ) || renderQuickStart( help.helpOpts, 'umac', 3 )
	const lines      = [
		banner( `${DOCS_URL}/cli/` ),
		'',
		'# umac',
		'',
		`${npmBadge( 'umac' )} ${licenseBadge} ${docsBadge( `${DOCS_URL}/cli/` )} ${macBadge}`,
		'',
		'> Native macOS utilities: install apps, control your display, process images, manage notes and more.',
		'',
		'`umac` is the umbrella CLI that groups every `@umac-js/*` plugin behind one command. It is also the main executable available through Homebrew and the prebuilt binaries.',
		'',
		'## ✨ Features',
		'',
		`- **${plugins.length} built-in plugins** with a consistent command syntax.`,
		'- **Homebrew tap** available: `brew tap angelespejo/umac && brew install umac`.',
		'- **JSON output** on every command with `--json`.',
		'- **Native macOS**: no cloud services, no Electron, no extra runtimes.',
		'- **TypeScript-first** monorepo with shared utilities in `@umac-js/utils`.',
		'',
		'## 📦 Installation',
		'',
		'### Homebrew (recommended)',
		'',
		'```bash',
		'brew tap angelespejo/umac',
		'brew install umac',
		'```',
		'',
		'### npm / npx',
		'',
		'```bash',
		'npm install -g umac',
		'# or run without installing',
		'npx umac --help',
		'```',
		'',
		'### Standalone binary',
		'',
		'Download the macOS binary from the [releases page](https://github.com/angelespejo/umac/releases), make it executable and move it to a directory in your `PATH`.',
		'',
		'## 🚀 Quick start',
		'',
		quickStart,
		'',
		'## 🔌 Included plugins',
		'',
		pluginTable( plugins ),
		'',
		'## 📚 Documentation',
		'',
		`- [umac CLI reference](${DOCS_URL}/cli/)`,
		`- [All plugins](${DOCS_URL}/plugins/)`,
		`- [Getting started](${DOCS_URL}/guide/getting-started)`,
		`- [Installation](${DOCS_URL}/guide/installation)`,
		`- [CLI vs library](${DOCS_URL}/guide/cli-vs-library)`,
		`- [MCP, schema & completions](${DOCS_URL}/cli/mcp)`,
		`- [Deploy docs to Cloudflare](${DOCS_URL}/guide/deploying-docs)`,
		'',
		'## 📄 License',
		'',
		'MIT © [Angelo](https://github.com/angelespejo)',
		'',
	]

	return lines.join( '\n' )

}

const utilsReadme = async () => {

	const indexMd   = await readText( path.join( ROOT, 'packages', 'utils', 'docs', 'index.md' ) ).catch( () => '' )
	const libraryMd = await readText( path.join( ROOT, 'packages', 'utils', 'docs', 'library.md' ) ).catch( () => '' )
	const features  = extractSection( indexMd, 'Features' )
	const quick     = extractFirstCodeBlock( libraryMd, 'ts' ) ?? extractFirstCodeBlock( libraryMd, 'js' )
	const lines     = [
		banner( `${DOCS_URL}/utils/` ),
		'',
		'# @umac-js/utils',
		'',
		`${npmBadge( '@umac-js/utils' )} ${licenseBadge} ${docsBadge( `${DOCS_URL}/utils/` )} ${macBadge}`,
		'',
		'> Shared TypeScript utilities used by umac plugins: command parsing, process execution, JXA/AppleScript helpers, filesystem helpers, output formatting and more.',
		'',
		'## ✨ Features',
		'',
		features || '- Shared helpers for building macOS CLIs and plugins.',
		'',
		'## 📦 Installation',
		'',
		'```bash',
		'npm install @umac-js/utils',
		'# or',
		'pnpm add @umac-js/utils',
		'# or',
		'yarn add @umac-js/utils',
		'```',
		'',
		'## 🚀 Quick start',
		'',
		quick ? `\`\`\`${quick.lang || 'ts'}\n${quick.code}\n\`\`\`` : '',
		'',
		'## 📚 Documentation',
		'',
		`- [Utils overview](${DOCS_URL}/utils/)`,
		`- [Library reference](${DOCS_URL}/utils/library)`,
		`- [Contributing](${DOCS_URL}/guide/contributing)`,
		'',
		'## 📄 License',
		'',
		'MIT © [Angelo](https://github.com/angelespejo)',
		'',
	]

	return lines.join( '\n' )

}

const repoConfigReadme = () => `${banner( `${DOCS_URL}/` )}

# @umac-js/repo-config

${licenseBadge}

> Internal build and TypeScript configuration shared by the umac monorepo packages.

This package is private and not published to npm.

## Contents

- \`tsconfig.json\`: base TypeScript configuration for packages.
- \`build.config.js\`: shared \`unbuild\` configuration.

## Usage

\`\`\`json
{
	"extends": "./node_modules/@umac-js/repo-config/tsconfig.json"
}
\`\`\`

\`\`\`ts
import { config } from '@umac-js/repo-config/unbuild'
import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig( { ...config } )
\`\`\`

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
`

const docsReadme = () => `${banner( `${DOCS_URL}/` )}

# @umac-js/docs

${licenseBadge} ${docsBadge( `${DOCS_URL}/` )}

> Private documentation site and README generator for umac.

Source documentation lives in:

- \`docs/\`: general documentation (guide, home page, assets).
- \`packages/plugin/<plugin>/docs/\`: plugin documentation.
- \`packages/umac/docs/\`: core CLI documentation.
- \`packages/utils/docs/\`: utilities library documentation.

This package dynamically discovers all of those folders, stages them for VitePress and generates the READMEs of every package.

## Commands

\`\`\`bash
pnpm docs:dev       # sync docs and start VitePress dev server
pnpm docs:build     # sync docs and build the static site
pnpm docs:preview   # preview the built site
pnpm docs:readmes   # regenerate all READMEs
pnpm docs:check     # validate docs and check READMEs are up to date
pnpm docs:deploy    # deploy to Cloudflare Workers (umac.pigeonposse.com)
\`\`\`

## Layout

- \`scripts/sync-docs.mjs\`: discovers and stages Markdown docs, injects CLI references and writes the VitePress manifest.
- \`scripts/build-readmes.mjs\`: generates concise READMEs from package metadata, docs and CLI definitions.
- \`scripts/check-docs.mjs\`: validates docs structure, links and generated READMEs.
- \`.vitepress/\`: VitePress configuration and theme.

## Deployment

The site is built with VitePress and deployed to **Cloudflare Workers Static Assets** as the \`umac-docs\` Worker at \`https://umac.pigeonposse.com\`.

\`\`\`bash
# Build and validate locally
pnpm docs:build
pnpm docs:check

# Authenticate Wrangler once
npx wrangler login

# Deploy the existing build from packages/docs
pnpm docs:deploy
\`\`\`

The \`docs\` GitHub Actions workflow (\`.github/workflows/docs.yml\`) builds and checks docs on pull requests, then deploys on pushes to \`main\` and manual \`workflow_dispatch\` using the \`CLOUDFLARE_API_TOKEN\` and \`CLOUDFLARE_ACCOUNT_ID\` repository secrets.

Cloudflare configuration lives in \`packages/docs/wrangler.jsonc\`:

- Worker name: \`umac-docs\`
- Static assets directory: \`./.vitepress/dist\` (relative to \`packages/docs\`)
- 404 handling: \`404-page\`
- Custom domain route: \`umac.pigeonposse.com\`

\`pnpm docs:deploy\` does **not** rebuild the site; run \`pnpm docs:build\` first (CI does this automatically). VitePress also generates \`llms.txt\`, \`llms-full.txt\` and the sitemap in \`.vitepress/dist\`.

See the [Cloudflare deployment guide](https://umac.pigeonposse.com/guide/deploying-docs) for token permissions, CI details, verification and troubleshooting.

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
`

/**
 * Generates all managed README files.
 *
 * @returns {Promise<Map<string, string>>} Map of relative README path to content.
 */
export const buildReadmes = async () => {

	const plugins = await discoverPlugins()
	const outputs = new Map()

	outputs.set( 'README.md', await rootReadme( plugins ) )

	for ( const plugin of plugins )
		outputs.set( `packages/plugin/${plugin.slug}/README.md`, await pluginReadme( plugin ) )

	outputs.set( 'packages/umac/README.md', await umacReadme( plugins ) )
	outputs.set( 'packages/utils/README.md', await utilsReadme() )
	outputs.set( 'packages/repo-config/README.md', repoConfigReadme() )
	outputs.set( 'packages/docs/README.md', docsReadme() )

	return outputs

}

/**
 * Writes generated README files to disk.
 *
 * @returns {Promise<string[]>} Written paths.
 */
export const writeReadmes = async () => {

	const outputs = await buildReadmes()
	const written = []

	for ( const [ file, content ] of outputs ) {

		const target  = path.join( ROOT, file )
		const current = await fs.readFile( target, 'utf8' ).catch( () => null )

		if ( current !== content ) {

			await writeText( target, content )
			written.push( file )

		}

	}

	return written

}

if ( process.argv[1] && import.meta.url === pathToFileURL( path.resolve( process.argv[1] ) ).href ) {

	writeReadmes()
		.then( written => {

			console.log( written.length ? `READMEs updated:\n- ${written.join( '\n- ' )}` : 'READMEs already up to date.' )
			return

		} )
		.catch( error => {

			console.error( error )
			process.exitCode = 1

		} )

}
