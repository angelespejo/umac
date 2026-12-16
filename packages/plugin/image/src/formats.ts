import { getExtName } from '@umac-js/utils'

export type ImageFormatInfo = {
	/** Canonical format name. */
	name : string
	/** Format name accepted by `sips -s format`. */
	sips : string
	/** Default file extension without dot. */
	ext  : string
}

const FORMATS: Record<string, ImageFormatInfo> = {
	png : {
		name : 'png',
		sips : 'png',
		ext  : 'png',
	},
	jpg : {
		name : 'jpeg',
		sips : 'jpeg',
		ext  : 'jpg',
	},
	jpeg : {
		name : 'jpeg',
		sips : 'jpeg',
		ext  : 'jpg',
	},
	heic : {
		name : 'heic',
		sips : 'heic',
		ext  : 'heic',
	},
	tiff : {
		name : 'tiff',
		sips : 'tiff',
		ext  : 'tiff',
	},
	tif : {
		name : 'tiff',
		sips : 'tiff',
		ext  : 'tiff',
	},
	gif : {
		name : 'gif',
		sips : 'gif',
		ext  : 'gif',
	},
	bmp : {
		name : 'bmp',
		sips : 'bmp',
		ext  : 'bmp',
	},
	avif : {
		name : 'avif',
		sips : 'avif',
		ext  : 'avif',
	},
	jp2 : {
		name : 'jp2',
		sips : 'jp2',
		ext  : 'jp2',
	},
}

export const SUPPORTED_FORMATS = [
	'png',
	'jpeg',
	'heic',
	'tiff',
	'gif',
	'bmp',
	'avif',
	'jp2',
] as const

/**
 * Normalizes an image format name or extension to its format info.
 *
 * @param   {string}                      value - Format name or extension (with or without dot).
 * @returns {ImageFormatInfo | undefined}       Format info, or `undefined` when unsupported.
 */
export const getImageFormat = ( value: string ): ImageFormatInfo | undefined => {

	const key = value.trim().toLowerCase().replace( /^\./, '' )

	return FORMATS[key]

}

/**
 * Normalizes an image format name or extension, throwing when unsupported.
 *
 * @param   {string}          value - Format name or extension.
 * @returns {ImageFormatInfo}       Format info.
 */
export const requireImageFormat = ( value: string ): ImageFormatInfo => {

	const format = getImageFormat( value )
	if ( !format )
		throw new Error( `Unsupported output format: ${value}. Supported formats: ${SUPPORTED_FORMATS.join( ', ' )}` )

	return format

}

export const formatFromExtension = ( path: string ): ImageFormatInfo | undefined =>
	getImageFormat( getExtName( path ) )

export const formatFromPath = ( path: string ): ImageFormatInfo | undefined =>
	getImageFormat( getExtName( path ) )
