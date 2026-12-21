import {
	ensureDir,
	getHomeDir,
	joinPath,
	run,
} from '@umac-js/utils'
import { existsSync }    from 'node:fs'
import {
	readFile,
	readdir,
	rm,
	writeFile as writeFs,
} from 'node:fs/promises'
import process from 'node:process'

import { execute } from './_shared'

export type ClipboardHistoryEntry = {
	type      : 'text' | 'image'
	value     : string
	timestamp : string
}

export type ClipboardInfo = {
	types  : string[]
	text?  : string
	image? : boolean
}

const HISTORY_LIMIT = 50
const IMAGE_SCRIPT  = `ObjC.import('AppKit');
function run(argv) {
	function isNil( value ) { return !value || ( typeof value.isNil === 'function' && value.isNil() ); }
	var mode = argv[0];
	var path = argv[1];
	var pb = $.NSPasteboard.generalPasteboard;
	if (mode === 'get') {
		var data = pb.dataForType('public.png');
		if (isNil(data)) data = pb.dataForType('public.tiff');
		if (isNil(data)) return JSON.stringify({ ok: false, error: 'No image in clipboard' });
		var rep = $.NSBitmapImageRep.alloc.initWithData(data);
		if (isNil(rep)) return JSON.stringify({ ok: false, error: 'Could not decode clipboard image' });
		var png = rep.representationUsingTypeProperties(4, $());
		var ok = png.writeToFileAtomically(path, true);
		return JSON.stringify({ ok: !!ok, path: path, bytes: Number(png.length), format: 'png' });
	}
	if (mode === 'set') {
		var img = $.NSImage.alloc.initWithContentsOfFile(path);
		if (isNil(img)) return JSON.stringify({ ok: false, error: 'Could not read image' });
		var tiff = img.TIFFRepresentation;
		var bmp = $.NSBitmapImageRep.alloc.initWithData(tiff);
		pb.clearContents;
		var okTiff = pb.setDataForType(tiff, 'public.tiff');
		var okPng = false;
		if (!isNil(bmp)) {
			var pngData = bmp.representationUsingTypeProperties(4, $());
			if (!isNil(pngData)) okPng = pb.setDataForType(pngData, 'public.png');
		}
		return JSON.stringify({ ok: !!okTiff, path: path });
	}
	return JSON.stringify({ ok: false, error: 'Unknown mode' });
}`

export class Clipboard {

	historyFile = () => joinPath( getHomeDir(), '.umac', 'clipboard-history.json' )

	imagesDir = () => joinPath( getHomeDir(), '.umac', 'clipboard-images' )

	async #runImageScript( mode: 'get' | 'set', path: string ) {

		const result = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			IMAGE_SCRIPT,
			'--',
			mode,
			path,
		] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Clipboard image operation failed.' )
		const parsed = JSON.parse( result.stdout.trim() || '{}' )
		if ( !parsed.ok ) throw new Error( parsed.error || 'Clipboard image operation failed.' )
		return parsed as {
			ok      : boolean
			path?   : string
			bytes?  : number
			format? : string
		}

	}

	/**
	 * Reads the current clipboard content.
	 *
	 * @returns {Promise<string>} - The clipboard content.
	 */
	async read(): Promise<string> {

		return ( await execute( 'pbpaste' ) ).trim()

	}

	/**
	 * Reads clipboard content and records it in the local history.
	 *
	 * @returns {Promise<string>} - The clipboard content.
	 */
	async readRecorded(): Promise<string> {

		const content = await this.read()
		if ( content ) await this.#appendHistory( {
			type      : 'text',
			value     : content,
			timestamp : new Date().toISOString(),
		} )
		return content

	}

	/**
	 * Writes text to the clipboard.
	 *
	 * @param {string} text - Text to copy.
	 */
	async write( text: string ): Promise<void> {

		const result = await run( 'pbcopy', [], { input: text } )

		if ( result.failed )
			throw new Error( result.stderr.trim() || `pbcopy failed (exit ${result.code})` )

		await this.#appendHistory( {
			type      : 'text',
			value     : text,
			timestamp : new Date().toISOString(),
		} )

	}

	async info(): Promise<ClipboardInfo> {

		const result = await run( 'osascript', [ '-e', 'clipboard info' ] )
		const raw    = result.stdout.trim()
		const types  = raw ? [ raw ] : []
		const text   = await this.read()
		const image  = /PNGf|TIFF|JPEG|picture/i.test( raw )
		return {
			types : types.flatMap( line => line.split( ',' ).map( part => part.trim() ).filter( Boolean ) ),
			...( text ? { text } : {} ),
			image,
		}

	}

	async hasImage(): Promise<boolean> {

		const result = await run( 'osascript', [ '-e', 'clipboard info' ] )
		return /PNGf|TIFF|JPEG|picture/i.test( result.stdout )

	}

	async saveImage( output?: string ): Promise<{
		path   : string
		bytes  : number
		format : string
	}> {

		if ( !( await this.hasImage() ) ) throw new Error( 'The clipboard does not contain an image.' )
		const target = output
			? output
			: `clipboard-${Date.now()}.png`
		const result = await this.#runImageScript( 'get', target )
		await this.#appendHistory( {
			type      : 'image',
			value     : result.path || target,
			timestamp : new Date().toISOString(),
		} )
		return {
			path   : result.path || target,
			bytes  : result.bytes ?? 0,
			format : result.format ?? 'png',
		}

	}

	async writeImage( path: string ): Promise<{
		path : string
	}> {

		if ( !existsSync( path ) ) throw new Error( `Image not found: ${path}` )
		const result = await this.#runImageScript( 'set', path )
		await this.#appendHistory( {
			type      : 'image',
			value     : result.path || path,
			timestamp : new Date().toISOString(),
		} )
		return { path: result.path || path }

	}

	async history(): Promise<ClipboardHistoryEntry[]> {

		const file = this.historyFile()
		if ( !existsSync( file ) ) return []
		try {

			const raw  = await readFile( file, 'utf8' )
			const data = JSON.parse( raw ) as ClipboardHistoryEntry[]
			return Array.isArray( data ) ? data : []

		}
		catch {

			return []

		}

	}

	async historyClear(): Promise<void> {

		await rm( this.historyFile(), { force: true } )
		await rm( this.imagesDir(), {
			recursive : true,
			force     : true,
		} )

	}

	async historyPick( index: number ): Promise<ClipboardHistoryEntry> {

		const entries = await this.history()
		if ( !entries[index] ) throw new Error( `No clipboard history entry at index ${index}.` )
		const entry = entries[index]
		if ( entry.type === 'text' ) await this.write( entry.value )
		else await this.writeImage( entry.value )
		return entry

	}

	async #appendHistory( entry: ClipboardHistoryEntry ): Promise<void> {

		const entries = await this.history()
		const last    = entries[0]
		if ( last && last.type === entry.type && last.value === entry.value ) return
		entries.unshift( entry )
		const trimmed = entries.slice( 0, HISTORY_LIMIT )
		await ensureDir( joinPath( getHomeDir(), '.umac' ) )
		await writeFs( this.historyFile(), JSON.stringify( trimmed, null, 2 ) + '\n' )

	}

	async record(): Promise<ClipboardHistoryEntry | undefined> {

		if ( await this.hasImage() ) {

			await ensureDir( this.imagesDir() )
			const file                         = joinPath( this.imagesDir(), `clipboard-${Date.now()}.png` )
			const res                          = await this.#runImageScript( 'get', file )
			const entry: ClipboardHistoryEntry = {
				type      : 'image',
				value     : res.path || file,
				timestamp : new Date().toISOString(),
			}
			await this.#appendHistory( entry )
			return entry

		}

		const text = await this.read()
		if ( !text ) return undefined
		const entry: ClipboardHistoryEntry = {
			type      : 'text',
			value     : text,
			timestamp : new Date().toISOString(),
		}
		await this.#appendHistory( entry )
		return entry

	}

	async writeToFile( path: string, data: string | Buffer ) {

		await writeFs( path, data )

	}

	get cwd() {

		return process.cwd()

	}

	async readFile( path: string ) {

		return await readFile( path, 'utf8' )

	}

	async listHistoryFiles() {

		if ( !existsSync( this.imagesDir() ) ) return []
		return await readdir( this.imagesDir() )

	}

}
