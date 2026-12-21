import {
	run,
	runAppleScript,
	validateHomeDir,
} from '@umac-js/utils'
import { stat } from 'node:fs/promises'

const TAGS_SCRIPT = `ObjC.import('Foundation');
ObjC.import('AppKit');
function run(argv) {
	var path = argv[0];
	var url = $.NSURL.fileURLWithPath(path);
	if (argv.length === 1) {
		var values = url.resourceValuesForKeysError($([$.NSURLTagNamesKey]), null);
		var raw = values ? ObjC.deepUnwrap(values.objectForKey($.NSURLTagNamesKey)) : [];
		return JSON.stringify({ tags: Array.isArray(raw) ? raw : [] });
	}
	var tags = argv.slice(1);
	var ok = url.setResourceValueForKeyError($(tags), $.NSURLTagNamesKey, null);
	if (!ok) throw new Error('Could not set tags');
	return JSON.stringify({ tags: tags });
}`

const TRASH_SCRIPT = `ObjC.import('Foundation');
function run(argv) {
	var results = [];
	for (var i = 0; i < argv.length; i++) {
		var path = argv[i];
		var url = $.NSURL.fileURLWithPath(path);
		var ok = $.NSFileManager.defaultManager.trashItemAtURLResultingItemURLError(url, $(), null);
		results.push({
			path: path,
			ok: !!ok,
			error: ok ? undefined : 'Could not move to trash'
		});
	}
	return JSON.stringify(results);
}`

const runTagsJxa = async <T>( args: string[] ): Promise<T> => {

	const result = await run( 'osascript', [
		'-l',
		'JavaScript',
		'-e',
		TAGS_SCRIPT,
		'--',
		...args,
	] )

	if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not update Finder tags.' )
	return JSON.parse( result.stdout.trim() ) as T

}

export class FinderFiles {

	async isShowingAll(): Promise<boolean> {

		const result = await run( 'defaults', [
			'read',
			'com.apple.finder',
			'AppleShowAllFiles',
		] )

		if ( result.failed ) return false
		return result.stdout.trim() === '1'

	}

	async showAll( value: boolean | 'toggle' ) {

		if ( value === 'toggle' ) value = !( await this.isShowingAll() )

		const result = await run( 'defaults', [
			'write',
			'com.apple.finder',
			'AppleShowAllFiles',
			value ? '1' : '0',
		] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not update the dotfile visibility.' )

		await run( 'killall', [ 'Finder' ] )

		return await this.isShowingAll()

	}

	async reveal( path: string ) {

		const target = validateHomeDir( path )
		const result = await run( 'open', [ '-R', target ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || `Could not reveal "${target}".` )
		return {
			path     : target,
			revealed : true,
		}

	}

	async trash( paths: string[] ) {

		if ( !paths.length ) throw new Error( 'Please specify at least one path to move to the trash.' )
		const targets = paths.map( validateHomeDir )
		const result  = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			TRASH_SCRIPT,
			'--',
			...targets,
		], { maxBuffer: 10 * 1024 * 1024 } )

		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not move items to the trash.' )
		const parsed = JSON.parse( result.stdout.trim() || '[]' ) as {
			path   : string
			ok     : boolean
			error? : string
		}[]
		const failed = parsed.find( item => !item.ok )
		if ( failed ) throw new Error( failed.error || `Could not move "${failed.path}" to the trash.` )
		return parsed.map( item => ( {
			path  : item.path,
			trash : true,
		} ) )

	}

	async getTags( path: string ): Promise<string[]> {

		const target = validateHomeDir( path )
		const result = await runTagsJxa<{ tags : string[]
			error?                                : string }>( [ target ] )
		if ( result.error ) throw new Error( result.error )
		// Finder prefixes tags with a newline marker when set via NSURL.
		return result.tags.map( tag => tag.replace( /^\n+/, '' ) )

	}

	async setTags( path: string, tags: string[] ): Promise<string[]> {

		const target  = validateHomeDir( path )
		const cleaned = tags.map( tag => tag.trim() ).filter( Boolean )
		const result  = await runTagsJxa<{ tags: string[] }>( [ target, ...cleaned ] )
		return result.tags

	}

	async size( path: string ): Promise<{
		path  : string
		bytes : number
		kb    : number
		mb    : number
		type  : 'file' | 'directory'
	}> {

		const target = validateHomeDir( path )
		const info   = await stat( target )
		if ( info.isFile() ) return {
			path  : target,
			bytes : info.size,
			kb    : Math.round( info.size / 1024 * 100 ) / 100,
			mb    : Math.round( info.size / 1024 / 1024 * 100 ) / 100,
			type  : 'file',
		}

		const result = await run( 'du', [ '-sk', target ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || `Could not calculate the size of "${target}".` )
		const kb    = Number( result.stdout.trim().split( /\s+/ )[0] ) || 0
		const bytes = kb * 1024
		return {
			path : target,
			bytes,
			kb   : Math.round( bytes / 1024 * 100 ) / 100,
			mb   : Math.round( bytes / 1024 / 1024 * 100 ) / 100,
			type : 'directory',
		}

	}

}

export class Finder {

	files = new FinderFiles()

	async reload() {

		const result = await run( 'killall', [ 'Finder' ] )
		return result.stdout

	}

	async close() {

		const script = [ 'tell application "Finder" to quit', 'tell application "Finder" to activate' ].join( '\n' )

		return await runAppleScript( script )

	}

	async activeWindow(): Promise<{
		app     : string
		process : string
		title   : string | null
		bounds?  : {
			x      : number
			y      : number
			width  : number
			height : number
		}
	}> {

		const script = `
tell application "System Events"
	set frontApp to first application process whose frontmost is true
	set appName to name of frontApp
	set procName to name of frontApp
	set winTitle to ""
	set winBounds to {}
	if (count of windows of frontApp) > 0 then
		set winTitle to name of front window of frontApp
		set winBounds to position of front window of frontApp & size of front window of frontApp
	end if
	return appName & "|||" & procName & "|||" & winTitle & "|||" & (item 1 of winBounds as string) & "|||" & (item 2 of winBounds as string) & "|||" & (item 3 of winBounds as string) & "|||" & (item 4 of winBounds as string)
end tell`

		const raw       = await runAppleScript( script )
		const parts     = raw.split( '|||' )
		const nums      = parts.slice( 3 ).map( Number )
		const hasBounds = nums.length === 4 && nums.every( Number.isFinite )

		return {
			app     : parts[0] || '',
			process : parts[1] || parts[0] || '',
			title   : parts[2] || null,
			...( hasBounds
				? {
					bounds : {
						x      : nums[0],
						y      : nums[1],
						width  : nums[2],
						height : nums[3],
					},
				}
				: {} ),
		}

	}

	async reveal( path: string ) {

		return await this.files.reveal( path )

	}

	async trash( paths: string[] ) {

		return await this.files.trash( paths )

	}

}
