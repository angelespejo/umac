#!/usr/bin/env node

import {
	readFileSync,
	readdirSync,
	existsSync,
} from 'node:fs'
import { join } from 'node:path'

const ROOT       = process.cwd()
const DEP_FIELDS = [
	'dependencies',
	'devDependencies',
	'peerDependencies',
	'optionalDependencies',
]
const RANGE_RE   = /[\^~]/
const errors     = []

const readJSON = path => JSON.parse( readFileSync( join( ROOT, path ), 'utf8' ) )

const getPackageFiles = () => {

	const files = [ 'package.json' ]

	for ( const base of [ 'packages', 'packages/plugin' ] ) {

		const basePath = join( ROOT, base )
		if ( !existsSync( basePath ) ) continue

		for ( const name of readdirSync( basePath ) ) {

			const candidate = join( base, name, 'package.json' )
			if ( existsSync( join( ROOT, candidate ) ) ) files.push( candidate )

		}

	}

	return files

}

const packageFiles = getPackageFiles()
const versions     = new Map()

for ( const file of packageFiles ) {

	const pkg = readJSON( file )

	for ( const field of DEP_FIELDS ) {

		const deps = pkg[field]
		if ( !deps ) continue

		for ( const [ name, spec ] of Object.entries( deps ) ) {

			if ( RANGE_RE.test( String( spec ) ) )
				errors.push( `${file}: ${field}.${name} uses a range (${spec}); pin an exact version or workspace:*` )

		}

	}

	if ( file === 'package.json' ) continue

	if ( !pkg.name || !pkg.version ) {

		errors.push( `${file}: missing name or version` )
		continue

	}

	versions.set( pkg.name, {
		file,
		version : pkg.version,
	} )

}

const uniqueVersions = [ ...new Set( [ ...versions.values() ].map( v => v.version ) ) ]

if ( uniqueVersions.length !== 1 ) {

	const detail = [ ...versions.entries() ]
		.map( ( [ name, { version } ] ) => `${name}@${version}` )
		.join( ', ' )
	errors.push( `All workspace packages must share the same version; found: ${detail}` )

}

const workspaceFile = join( ROOT, 'pnpm-workspace.yaml' )
if ( existsSync( workspaceFile ) ) {

	const lines     = readFileSync( workspaceFile, 'utf8' ).split( '\n' )
	let inOverrides = false

	for ( const line of lines ) {

		if ( /^overrides:\s*$/.test( line ) ) {

			inOverrides = true
			continue

		}
		if ( inOverrides && /^\S/.test( line ) ) inOverrides = false
		if ( !inOverrides ) continue

		const match = line.match( /^\s+.*?:\s*(.+?)\s*$/ )
		if ( !match ) continue

		const value = match[1].replace( /^['"]|['"]$/g, '' )
		if ( RANGE_RE.test( value ) )
			errors.push( `pnpm-workspace.yaml: override "${line.trim()}" uses a range; pin an exact version` )

	}

}

if ( errors.length ) {

	console.error( 'Dependency checks failed:\n' )
	for ( const error of errors ) console.error( `  - ${error}` )
	process.exit( 1 )

}

console.log( `Dependency checks passed (${versions.size} packages at version ${uniqueVersions[0]}).` )
