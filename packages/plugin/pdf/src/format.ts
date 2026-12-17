import { formatBytes } from '@umac-js/utils'

import type {
	PdfExtractResult,
	PdfInfo,
	PdfMetadata,
	PdfOptimizeResult,
	PdfOutlineItem,
	PdfOutlineResult,
	PdfSearchResult,
	PdfSplitResult,
	PdfTextResult,
} from './types'

const formatValue = ( value: string | null | undefined ): string =>
	value && value.length ? value : '(none)'

export const formatMetadata = ( metadata: PdfMetadata ): string => {

	const lines = [
		`Title: ${formatValue( metadata.title )}`,
		`Author: ${formatValue( metadata.author )}`,
		`Subject: ${formatValue( metadata.subject )}`,
		`Keywords: ${metadata.keywords.length ? metadata.keywords.join( ', ' ) : '(none)'}`,
		`Creator: ${formatValue( metadata.creator )}`,
		`Producer: ${formatValue( metadata.producer )}`,
	]

	if ( metadata.creationDate ) lines.push( `Created: ${metadata.creationDate}` )
	if ( metadata.modificationDate ) lines.push( `Modified: ${metadata.modificationDate}` )

	return lines.join( '\n' )

}

export const formatInfo = ( info: PdfInfo ): string => {

	const lines: string[] = [
		`Input: ${info.input}`,
		`File size: ${formatBytes( info.fileSize )}`,
		`Pages: ${info.pageCount}`,
		`PDF version: ${info.majorVersion ?? '?'}.${info.minorVersion ?? '?'}`,
		`Encrypted: ${info.encrypted ? 'yes' : 'no'}`,
		`Locked: ${info.locked ? 'yes' : 'no'}`,
	]

	if ( info.permissions ) {

		const allowed = Object.entries( info.permissions )
			.filter( ( [ , value ] ) => value )
			.map( ( [ key ] ) => key )
		const denied  = Object.entries( info.permissions )
			.filter( ( [ , value ] ) => !value )
			.map( ( [ key ] ) => key )

		lines.push( `Permissions: ${allowed.length ? allowed.join( ', ' ) : '(none)'}` )
		if ( denied.length ) lines.push( `Restricted: ${denied.join( ', ' )}` )

	}

	lines.push( '', 'Metadata:', ...formatMetadata( info.metadata ).split( '\n' ).map( line => `  ${line}` ) )

	if ( info.pages.length ) {

		lines.push( '', 'Pages:' )
		for ( const page of info.pages ) {

			const rotation = page.rotation ? `, rotation ${page.rotation}°` : ''
			const label    = page.label && page.label !== String( page.index + 1 ) ? `, label ${page.label}` : ''
			lines.push( `  - [${page.index + 1}] ${page.width}x${page.height} pt${rotation}${label}` )

		}

	}

	return lines.join( '\n' )

}

export const formatText = ( result: PdfTextResult ): string => result.text

export const formatSearch = ( result: PdfSearchResult ): string => {

	const lines = [ `Query: ${result.query}`, `Matches: ${result.count}` ]

	for ( const match of result.matches ) {

		const { bounds } = match
		lines.push(
			`  - Page ${match.page}: ${match.text} [${bounds.x},${bounds.y} ${bounds.width}x${bounds.height}]`,
		)

	}

	return lines.join( '\n' )

}

const formatOutlineItems = ( items: PdfOutlineItem[], depth = 0 ): string[] => {

	const lines: string[] = []
	const indent          = '  '.repeat( depth + 1 )

	for ( const item of items ) {

		const page = item.page !== null ? ` (page ${item.page})` : ''
		lines.push( `${indent}- ${item.title}${page}` )
		if ( item.children.length ) lines.push( ...formatOutlineItems( item.children, depth + 1 ) )

	}

	return lines

}

export const formatOutline = ( result: PdfOutlineResult ): string => {

	if ( !result.items.length ) return 'Outline: (empty)'
	return [ 'Outline:', ...formatOutlineItems( result.items ) ].join( '\n' )

}

export const formatSplit = ( result: PdfSplitResult ): string => {

	const lines = [ `Split into ${result.files.length} file(s):` ]
	for ( const file of result.files )
		lines.push( `  - ${file.output} (pages ${file.pages.join( ', ' )})` )

	return lines.join( '\n' )

}

export const formatExtract = ( result: PdfExtractResult ): string => {

	const lines = [ `Extracted ${result.files.length} image(s) (${result.format}):` ]
	for ( const file of result.files )
		lines.push( `  - ${file.output} (page ${file.page}, ${file.width}x${file.height})` )

	return lines.join( '\n' )

}

export const formatOptimize = ( result: PdfOptimizeResult ): string => {

	const savedSign = result.savedBytes >= 0 ? '' : '-'
	const savedAbs  = Math.abs( result.savedBytes )
	const lines     = [
		`Output: ${result.output}`,
		`Size before: ${formatBytes( result.sizeBefore )}`,
		`Size after: ${formatBytes( result.sizeAfter )}`,
		`Saved: ${savedSign}${formatBytes( savedAbs )} (${result.savedPercent}%)`,
		`Options: screen=${result.options.screen ? 'on' : 'off'}, jpeg=${result.options.jpeg ? 'on' : 'off'}, burn-annotations=${result.options.burnAnnotations ? 'on' : 'off'}`,
	]

	return lines.join( '\n' )

}
