export type ExportableNote = {
	id               : string
	name             : string
	folder           : string[]
	creationDate     : string
	modificationDate : string
	body             : string
	plaintext        : string
}

export const htmlToText = ( html: string ): string =>
	html
		.replace( /<br\s*\/?>/gi, '\n' )
		.replace( /<\/(p|div|li|h[1-6]|tr)>/gi, '\n' )
		.replace( /<li[^>]*>/gi, '- ' )
		.replace( /<[^>]+>/g, '' )
		.replace( /&nbsp;/g, ' ' )
		.replace( /&amp;/g, '&' )
		.replace( /&lt;/g, '<' )
		.replace( /&gt;/g, '>' )
		.replace( /&quot;/g, '"' )
		.replace( /\n{3,}/g, '\n\n' )
		.trim()

export const notesToMarkdown = ( notes: ExportableNote[] ): string =>
	notes.map( note => {

		const folder = note.folder.length ? note.folder.join( ' > ' ) : '/'
		const body   = htmlToText( note.body || note.plaintext || '' )
		return [
			`# ${note.name}`,
			'',
			`- Folder: ${folder}`,
			`- Created: ${note.creationDate}`,
			`- Modified: ${note.modificationDate}`,
			`- ID: ${note.id}`,
			'',
			body,
		].join( '\n' )

	} ).join( '\n\n---\n\n' ) + '\n'

export const filterNotes = <T extends ExportableNote>(
	notes: T[],
	options: {
		from?  : string
		to?    : string
		query? : string
	},
): T[] => {

	const from  = options.from ? new Date( options.from ).getTime() : undefined
	const to    = options.to ? new Date( options.to ).getTime() : undefined
	const query = options.query?.trim().toLowerCase()

	return notes.filter( note => {

		const created  = new Date( note.creationDate ).getTime()
		const modified = new Date( note.modificationDate ).getTime()
		if ( from !== undefined && Number.isFinite( from ) && created < from && modified < from ) return false
		if ( to !== undefined && Number.isFinite( to ) && created > to && modified > to ) return false
		if ( query ) {

			const haystack = `${note.name}\n${note.body}\n${note.plaintext}`.toLowerCase()
			if ( !haystack.includes( query ) ) return false

		}
		return true

	} )

}
