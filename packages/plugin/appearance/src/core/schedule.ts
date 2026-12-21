import {
	agentPlistPath,
	createScheduleAgent,
	parseTime,
	removeScheduleAgent,
} from '@umac-js/utils'
import { existsSync } from 'node:fs'

import { DarkMode } from './dark'

export const SCHEDULE_ON = 'appearance.darkmode.on'
export const SCHEDULE_OFF = 'appearance.darkmode.off'

export class DarkModeSchedule {

	async set( start: string, end: string ) {

		const from = parseTime( start )
		const to   = parseTime( end )

		const on  = await createScheduleAgent( {
			label : SCHEDULE_ON,
			args  : [
				'appearance',
				'dark-mode',
				'--enable',
			],
			intervals : [
				{
					Hour   : from.hour,
					Minute : from.minute,
				},
			],
		} )
		const off = await createScheduleAgent( {
			label : SCHEDULE_OFF,
			args  : [
				'appearance',
				'dark-mode',
				'--disable',
			],
			intervals : [
				{
					Hour   : to.hour,
					Minute : to.minute,
				},
			],
		} )

		return {
			enabled : true,
			start,
			end,
			agents  : [ on, off ],
		}

	}

	async remove() {

		const agents = await Promise.all( [ removeScheduleAgent( SCHEDULE_ON ), removeScheduleAgent( SCHEDULE_OFF ) ] )
		return {
			enabled : false,
			agents,
		}

	}

	status() {

		const enabled = existsSync( agentPlistPath( SCHEDULE_ON ) ) || existsSync( agentPlistPath( SCHEDULE_OFF ) )
		return {
			enabled,
			plistOn  : agentPlistPath( SCHEDULE_ON ),
			plistOff : agentPlistPath( SCHEDULE_OFF ),
		}

	}

	async apply( enabled: boolean ) {

		if ( enabled ) return await new DarkMode().enable()
		return await new DarkMode().disable()

	}

}

export class Wallpaper {

	async list(): Promise<string[]> {

		const { run } = await import( '@umac-js/utils' )
		const dir     = '/System/Library/Desktop Pictures'
		const result  = await run( 'ls', [ '-1', dir ] )
		if ( result.failed ) return []
		return result.stdout.split( '\n' ).map( line => line.trim() ).filter( Boolean )

	}

	async set( image: string ) {

		const { run } = await import( '@umac-js/utils' )
		const script  = `ObjC.import('AppKit');
function run(argv) {
	var path = argv[0];
	var url = $.NSURL.fileURLWithPath(path);
	var screens = $.NSScreen.screens;
	var ws = $.NSWorkspace.sharedWorkspace;
	var count = Number(screens.count);
	var okAll = [];
	for (var i = 0; i < count; i++) {
		var screen = screens.objectAtIndex(i);
		var ok = ws.setDesktopImageURLForScreenOptionsError(url, screen, $(), null);
		okAll.push(!!ok);
	}
	return JSON.stringify({ ok: okAll.every(Boolean), screens: count });
}`
		const result = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			script,
			'--',
			image,
		] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not set the wallpaper.' )
		const parsed = JSON.parse( result.stdout.trim() || '{}' )
		if ( !parsed.ok ) throw new Error( `Could not set wallpaper "${image}".` )
		return {
			wallpaper : image,
			screens   : parsed.screens,
		}

	}

	async setDynamic() {

		const list = await this.list()
		const pick = list.find( item => /\.dynamic\.heic$/i.test( item ) ) || list.find( item => /\.heic$/i.test( item ) )
		if ( !pick ) throw new Error( 'No dynamic wallpaper found in /System/Library/Desktop Pictures.' )
		return await this.set( `/System/Library/Desktop Pictures/${pick}` )

	}

	async current() {

		const { run } = await import( '@umac-js/utils' )
		const script  = `ObjC.import('AppKit');
function run() {
	var ws = $.NSWorkspace.sharedWorkspace;
	var screen = $.NSScreen.mainScreen;
	var url = ws.desktopImageURLForScreen(screen);
	return JSON.stringify({ wallpaper: url ? ObjC.unwrap(url.path) : null });
}`
		const result = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			script,
		] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not read the current wallpaper.' )
		return JSON.parse( result.stdout.trim() || '{}' )

	}

}
