import { getExtName } from '@umac-js/utils'
import { stat }       from 'node:fs/promises'

import { runJxa }          from './jxa'
import { METADATA_SCRIPT } from './scripts'

import type { ImageMetadata } from './types'

type RawMetadata = {
	typeIdentifier : string | null
	props          : Record<string, unknown>
}

const TYPE_FORMATS: Record<string, string> = {
	'public.png'                : 'png',
	'public.jpeg'               : 'jpeg',
	'public.heic'               : 'heic',
	'public.heics'              : 'heics',
	'public.tiff'               : 'tiff',
	'public.avif'               : 'avif',
	'public.jpeg-2000'          : 'jp2',
	'com.compuserve.gif'        : 'gif',
	'com.microsoft.bmp'         : 'bmp',
	'com.adobe.pdf'             : 'pdf',
	'com.adobe.photoshop-image' : 'psd',
	'com.apple.icns'            : 'icns',
}

const asRecord = ( value: unknown ): Record<string, unknown> => {

	if ( !value || typeof value !== 'object' || Array.isArray( value ) ) return {}
	return value as Record<string, unknown>

}

const asNumber = ( value: unknown ): number | null => {

	if ( typeof value === 'number' && Number.isFinite( value ) ) return value
	if ( typeof value === 'string' ) {

		const parsed = Number( value )
		return Number.isFinite( parsed ) ? parsed : null

	}
	return null

}

const getFormat = ( typeIdentifier: string | null, inputPath: string ): string => {

	if ( typeIdentifier && TYPE_FORMATS[typeIdentifier] ) return TYPE_FORMATS[typeIdentifier]
	if ( typeIdentifier ) return typeIdentifier.split( '.' ).pop() || typeIdentifier

	return getExtName( inputPath ).replace( /^\./, '' ).toLowerCase() || 'unknown'

}

export const getImageMetadata = async ( inputPath: string ): Promise<ImageMetadata> => {

	const [ raw, file ] = await Promise.all( [ runJxa<RawMetadata>( METADATA_SCRIPT, [ inputPath ] ), stat( inputPath ) ] )

	const props     = asRecord( raw?.props )
	const width     = asNumber( props.PixelWidth )
	const height    = asNumber( props.PixelHeight )
	const dpiWidth  = asNumber( props.DPIWidth )
	const dpiHeight = asNumber( props.DPIHeight )
	const alpha     = props.HasAlpha
	const hasAlpha  = typeof alpha === 'boolean' ? alpha : typeof alpha === 'number' ? Boolean( alpha ) : null
	const typeId    = typeof raw?.typeIdentifier === 'string' ? raw.typeIdentifier : ''

	return {
		input          : inputPath,
		fileSize       : file.size,
		width          : width !== null ? Math.round( width ) : 0,
		height         : height !== null ? Math.round( height ) : 0,
		format         : getFormat( raw?.typeIdentifier ?? null, inputPath ),
		typeIdentifier : typeId,
		colorModel     : typeof props.ColorModel === 'string' ? props.ColorModel : null,
		depth          : asNumber( props.Depth ),
		hasAlpha,
		dpi            : dpiWidth !== null && dpiHeight !== null
			? {
				x : dpiWidth,
				y : dpiHeight,
			}
			: null,
		orientation : asNumber( props.Orientation ),
		profile     : typeof props.ProfileName === 'string' ? props.ProfileName : null,
		exif        : asRecord( props['{Exif}'] ),
		gps         : asRecord( props['{GPS}'] ),
		tiff        : asRecord( props['{TIFF}'] ),
	}

}
