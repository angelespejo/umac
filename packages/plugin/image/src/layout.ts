import type { TextLine } from './types'
import type {
	OcrLayout,
	OcrTable,
	TextLine,
} from './types'

export type {
	OcrLayout,
	OcrTable,
} from './types'

const median = ( values: number[] ): number => {

	if ( !values.length ) return 0
	const sorted = [ ...values ].sort( ( a, b ) => a - b )
	const mid    = Math.floor( sorted.length / 2 )
	return sorted.length % 2 ? sorted[mid] : ( sorted[mid - 1] + sorted[mid] ) / 2

}

const clusterRows = ( lines: TextLine[] ): TextLine[][] => {

	if ( !lines.length ) return []
	const tolerance          = Math.max( 4, median( lines.map( line => line.pixelBox.height ) ) * 0.6 )
	const sorted             = [ ...lines ].sort( ( a, b ) => a.pixelBox.y - b.pixelBox.y || a.pixelBox.x - b.pixelBox.x )
	const rows: TextLine[][] = []

	for ( const line of sorted ) {

		const center = line.pixelBox.y + line.pixelBox.height / 2
		const row    = rows.find( current => {

			const rowCenter = current.reduce( ( sum, item ) => sum + item.pixelBox.y + item.pixelBox.height / 2, 0 ) / current.length
			return Math.abs( rowCenter - center ) <= tolerance

		} )
		if ( row ) row.push( line )
		else rows.push( [ line ] )

	}

	return rows.map( row => row.sort( ( a, b ) => a.pixelBox.x - b.pixelBox.x ) )

}

export const buildLayout = ( lines: TextLine[] ): OcrLayout => {

	const grouped           = clusterRows( lines )
	const columns: number[] = []

	for ( const row of grouped ) {

		for ( const line of row ) {

			const center   = line.pixelBox.x + line.pixelBox.width / 2
			const existing = columns.findIndex( value => Math.abs( value - center ) < 24 )
			if ( existing === -1 ) columns.push( center )
			else columns[existing] = ( columns[existing] + center ) / 2

		}

	}

	columns.sort( ( a, b ) => a - b )

	const layoutLines: OcrLayout['lines'] = []
	grouped.forEach( ( row, rowIndex ) => {

		row.forEach( line => {

			const center = line.pixelBox.x + line.pixelBox.width / 2
			const col    = columns.reduce( ( best, value, index ) =>
				Math.abs( value - center ) < Math.abs( columns[best] - center ) ? index : best, 0 )
			layoutLines.push( {
				row      : rowIndex,
				column   : col,
				text     : line.text,
				pixelBox : line.pixelBox,
			} )

		} )

	} )

	return {
		lines   : layoutLines,
		rows    : grouped.length,
		columns : columns.length,
	}

}

/**
 * Groups OCR lines into rows and columns and extracts simple tables.
 *
 * @param   {TextLine[]} lines - OCR lines with pixel boxes.
 * @returns {OcrTable[]}       Detected tables.
 */
export const extractTables = ( lines: TextLine[] ): OcrTable[] => {

	const layout = buildLayout( lines )
	if ( layout.rows < 2 || layout.columns < 2 ) return []

	const rows: string[][] = Array.from( { length: layout.rows }, () => Array.from( { length: layout.columns }, () => '' ) )
	const rowBoxes: {
		minX : number
		minY : number
		maxX : number
		maxY : number
	}[] = Array.from( { length: layout.rows }, () => ( {
		minX : Number.POSITIVE_INFINITY,
		minY : Number.POSITIVE_INFINITY,
		maxX : 0,
		maxY : 0,
	} ) )

	for ( const line of layout.lines ) {

		const cell                  = rows[line.row][line.column]
		rows[line.row][line.column] = cell ? `${cell} ${line.text}` : line.text
		const box                   = rowBoxes[line.row]
		box.minX                    = Math.min( box.minX, line.pixelBox.x )
		box.minY                    = Math.min( box.minY, line.pixelBox.y )
		box.maxX                    = Math.max( box.maxX, line.pixelBox.x + line.pixelBox.width )
		box.maxY                    = Math.max( box.maxY, line.pixelBox.y + line.pixelBox.height )

	}

	const populated = rows.filter( row => row.some( cell => cell.trim() ) )
	if ( populated.length < 2 ) return []

	const minX = Math.min( ...rowBoxes.map( box => box.minX ) )
	const minY = Math.min( ...rowBoxes.map( box => box.minY ) )
	const maxX = Math.max( ...rowBoxes.map( box => box.maxX ) )
	const maxY = Math.max( ...rowBoxes.map( box => box.maxY ) )

	return [
		{
			rows,
			columns  : layout.columns,
			rowCount : rows.length,
			box      : {
				x      : Math.round( minX ),
				y      : Math.round( minY ),
				width  : Math.round( maxX - minX ),
				height : Math.round( maxY - minY ),
			},
		},
	]

}

export const tablesToTsv = ( tables: OcrTable[] ): string =>
	tables.map( table => table.rows.map( row => row.join( '\t' ) ).join( '\n' ) ).join( '\n\n' )
