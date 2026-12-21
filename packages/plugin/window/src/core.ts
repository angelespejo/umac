import {
	runAppleScript,
	runJXACode,
} from '@umac-js/utils'

export type WindowBounds = {
	x      : number
	y      : number
	width  : number
	height : number
}

export type WindowInfo = {
	title     : string
	bounds    : WindowBounds | null
	minimized : boolean
}

export type AppWindows = {
	app     : string
	pid     : number
	windows : WindowInfo[]
}

export type ActiveWindow = {
	app    : string
	pid    : number
	window : WindowInfo | null
}

export type TileMode = 'left' | 'right' | 'top' | 'bottom' | 'fullscreen'

export type WindowTargetOptions = {
	title? : string
}

export type WindowFocusResult = {
	app     : string
	title   : string | null
	focused : true
}

export type WindowBoundsResult = {
	app    : string
	title  : string | null
	bounds : WindowBounds
}

export type WindowMoveResult = {
	app   : string
	title : string | null
	x     : number
	y     : number
}

export type WindowResizeResult = {
	app    : string
	title  : string | null
	width  : number
	height : number
}

export type WindowMinimizeResult = {
	app       : string
	title     : string | null
	minimized : true
}

export type WindowTileResult = {
	app    : string
	title  : string | null
	mode   : TileMode
	bounds : WindowBounds
}

const ACCESSIBILITY_HINT = 'Grant Accessibility access to your terminal in System Settings > Privacy & Security > Accessibility.'

const LIST_SCRIPT = `function() {
	var se = Application( 'System Events' );
	var procs = se.applicationProcesses.whose( { backgroundOnly: false } )();
	return procs.map( function( proc ) {
		var windows = [];
		try {
			windows = proc.windows().map( function( win ) {
				var bounds = null;
				try {
					var pos = win.position();
					var size = win.size();
					bounds = { x: pos[0], y: pos[1], width: size[0], height: size[1] };
				} catch ( e ) {}
				var title = '';
				try { title = win.title(); } catch ( e ) {}
				var minimized = false;
				try { minimized = win.attribute( 'AXMinimized' ).value(); } catch ( e ) {}
				return { title: title, bounds: bounds, minimized: Boolean( minimized ) };
			} );
		} catch ( e ) {}
		return { app: proc.name(), pid: proc.unixId(), windows: windows };
	} );
}`

const ACTIVE_SCRIPT = `function() {
	var se = Application( 'System Events' );
	var procs = se.applicationProcesses.whose( { frontmost: true } )();
	if ( !procs.length ) return null;
	var proc = procs[0];
	var window = null;
	try {
		var windows = proc.windows();
		if ( windows.length ) {
			var win = windows[0];
			var bounds = null;
			try {
				var pos = win.position();
				var size = win.size();
				bounds = { x: pos[0], y: pos[1], width: size[0], height: size[1] };
			} catch ( e ) {}
			var title = '';
			try { title = win.title(); } catch ( e ) {}
			var minimized = false;
			try { minimized = win.attribute( 'AXMinimized' ).value(); } catch ( e ) {}
			window = { title: title, bounds: bounds, minimized: Boolean( minimized ) };
		}
	} catch ( e ) {}
	return { app: proc.name(), pid: proc.unixId(), window: window };
}`

const SCREEN_SCRIPT = `function() {
	ObjC.import( 'AppKit' );
	var screen = $.NSScreen.mainScreen;
	var frame = screen.frame;
	var visible = screen.visibleFrame;
	return {
		x: Math.round( Number( visible.origin.x ) ),
		y: Math.round( Number( frame.size.height - visible.origin.y - visible.size.height ) ),
		width: Math.round( Number( visible.size.width ) ),
		height: Math.round( Number( visible.size.height ) ),
	};
}`

const FOCUS_SCRIPT = `on run argv
	set appName to item 1 of argv
	set winTitle to item 2 of argv
	tell application "System Events"
		set targetProc to first application process whose name is appName
		set frontmost of targetProc to true
		if winTitle is not "" then
			set targetWindow to first window of targetProc whose title is winTitle
			perform action "AXRaise" of targetWindow
		else
			try
				perform action "AXRaise" of front window of targetProc
			end try
		end if
	end tell
end run`

const MOVE_SCRIPT = `on run argv
	set appName to item 1 of argv
	set xPos to ( item 2 of argv ) as integer
	set yPos to ( item 3 of argv ) as integer
	set winTitle to item 4 of argv
	tell application "System Events"
		set targetProc to first application process whose name is appName
		set targetWindow to my getWindow( targetProc, winTitle )
		set position of targetWindow to { xPos, yPos }
	end tell
end run
on getWindow( targetProc, winTitle )
	tell application "System Events"
		if winTitle is "" then
			return front window of targetProc
		else
			return first window of targetProc whose title is winTitle
		end if
	end tell
end getWindow`

const RESIZE_SCRIPT = `on run argv
	set appName to item 1 of argv
	set winWidth to ( item 2 of argv ) as integer
	set winHeight to ( item 3 of argv ) as integer
	set winTitle to item 4 of argv
	tell application "System Events"
		set targetProc to first application process whose name is appName
		set targetWindow to my getWindow( targetProc, winTitle )
		set size of targetWindow to { winWidth, winHeight }
	end tell
end run
on getWindow( targetProc, winTitle )
	tell application "System Events"
		if winTitle is "" then
			return front window of targetProc
		else
			return first window of targetProc whose title is winTitle
		end if
	end tell
end getWindow`

const BOUNDS_SCRIPT = `on run argv
	set appName to item 1 of argv
	set xPos to ( item 2 of argv ) as integer
	set yPos to ( item 3 of argv ) as integer
	set winWidth to ( item 4 of argv ) as integer
	set winHeight to ( item 5 of argv ) as integer
	set winTitle to item 6 of argv
	tell application "System Events"
		set targetProc to first application process whose name is appName
		set targetWindow to my getWindow( targetProc, winTitle )
		set position of targetWindow to { xPos, yPos }
		set size of targetWindow to { winWidth, winHeight }
	end tell
end run
on getWindow( targetProc, winTitle )
	tell application "System Events"
		if winTitle is "" then
			return front window of targetProc
		else
			return first window of targetProc whose title is winTitle
		end if
	end tell
end getWindow`

const MINIMIZE_SCRIPT = `on run argv
	set appName to item 1 of argv
	set winTitle to item 2 of argv
	tell application "System Events"
		set targetProc to first application process whose name is appName
		set targetWindow to my getWindow( targetProc, winTitle )
		set value of attribute "AXMinimized" of targetWindow to true
	end tell
end run
on getWindow( targetProc, winTitle )
	tell application "System Events"
		if winTitle is "" then
			return front window of targetProc
		else
			return first window of targetProc whose title is winTitle
		end if
	end tell
end getWindow`

const runJxa = async <T>(
	fn : string,
	args: unknown[] = [],
): Promise<T> => {

	const code = [
		`var __args = ${JSON.stringify( args )};`,
		`var __out = (${fn}).apply( null, __args );`,
		'JSON.stringify( { result: __out } );',
	].join( '\n' )

	return await runJXACode( code ) as T

}

/**
 * Adds a clear Accessibility hint to System Events permission errors.
 *
 * @param   {unknown} error - Original error.
 * @returns {Error}         Normalized error.
 */
export const enhanceWindowError = ( error: unknown ): Error => {

	const message = error instanceof Error ? error.message : String( error )

	if ( message.includes( ACCESSIBILITY_HINT ) ) return new Error( message )

	if ( /(?:-1719|assistive|accessibility|not allowed|not authorized)/i.test( message ) )
		return new Error( `${message}\n${ACCESSIBILITY_HINT}` )

	return error instanceof Error ? error : new Error( message )

}

const validateApp = ( app: string ): string => {

	const value = app.trim()
	if ( !value ) throw new Error( 'Please specify an application name.' )
	return value

}

const validateTitle = ( title?: string ): string => title?.trim() || ''

const validateCoordinate = ( value: number, name: string ): number => {

	if ( !Number.isFinite( value ) ) throw new Error( `${name} must be a finite number.` )
	return Math.round( value )

}

const validateSize = ( value: number, name: string ): number => {

	if ( !Number.isFinite( value ) || value <= 0 ) throw new Error( `${name} must be a positive number.` )
	return Math.round( value )

}

/**
 * Calculates window bounds for a tile mode inside the visible screen area.
 *
 * @param   {WindowBounds} screen - Visible screen bounds.
 * @param   {TileMode}     mode   - Tile mode.
 * @returns {WindowBounds}        Target window bounds.
 */
export const getTileBounds = (
	screen: WindowBounds,
	mode: TileMode,
): WindowBounds => {

	const halfWidth  = Math.floor( screen.width / 2 )
	const halfHeight = Math.floor( screen.height / 2 )

	if ( mode === 'left' ) return {
		x      : screen.x,
		y      : screen.y,
		width  : halfWidth,
		height : screen.height,
	}
	if ( mode === 'right' ) return {
		x      : screen.x + halfWidth,
		y      : screen.y,
		width  : screen.width - halfWidth,
		height : screen.height,
	}
	if ( mode === 'top' ) return {
		x      : screen.x,
		y      : screen.y,
		width  : screen.width,
		height : halfHeight,
	}
	if ( mode === 'bottom' ) return {
		x      : screen.x,
		y      : screen.y + halfHeight,
		width  : screen.width,
		height : screen.height - halfHeight,
	}
	if ( mode === 'fullscreen' ) return { ...screen }

	throw new Error( `Invalid tile mode: ${String( mode )}. Use left, right, top, bottom or fullscreen.` )

}

export class WindowManager {

	async #execute<T>( fn: () => Promise<T> ): Promise<T> {

		try {

			return await fn()

		}
		catch ( error ) {

			throw enhanceWindowError( error )

		}

	}

	/**
	 * Lists visible application processes and their windows.
	 *
	 * @returns {Promise<AppWindows[]>} Applications with window information.
	 */
	async list(): Promise<AppWindows[]> {

		return await this.#execute( async () => {

			const result = await runJxa<AppWindows[]>( LIST_SCRIPT )
			return Array.isArray( result ) ? result : []

		} )

	}

	/**
	 * Gets the frontmost application and its first window.
	 *
	 * @returns {Promise<ActiveWindow | null>} Active application and window.
	 */
	async active(): Promise<ActiveWindow | null> {

		return await this.#execute( async () => {

			return await runJxa<ActiveWindow | null>( ACTIVE_SCRIPT )

		} )

	}

	/**
	 * Focuses an application or a window matching a title.
	 *
	 * @param   {string}                     app     - Application process name.
	 * @param   {string}                     [title] - Optional window title.
	 * @returns {Promise<WindowFocusResult>}         Focus result.
	 */
	async focus( app: string, title?: string ): Promise<WindowFocusResult> {

		const appName  = validateApp( app )
		const winTitle = validateTitle( title )

		return await this.#execute( async () => {

			await runAppleScript( FOCUS_SCRIPT, [ appName, winTitle ] )
			return {
				app     : appName,
				title   : winTitle || null,
				focused : true,
			}

		} )

	}

	/**
	 * Moves a window to a screen position.
	 *
	 * @param   {string}                    app       - Application process name.
	 * @param   {number}                    x         - Horizontal coordinate.
	 * @param   {number}                    y         - Vertical coordinate.
	 * @param   {WindowTargetOptions}       [options] - Window targeting options.
	 * @returns {Promise<WindowMoveResult>}           Move result.
	 */
	async move(
		app: string,
		x: number,
		y: number,
		options: WindowTargetOptions = {},
	): Promise<WindowMoveResult> {

		const appName  = validateApp( app )
		const xPos     = validateCoordinate( x, 'x' )
		const yPos     = validateCoordinate( y, 'y' )
		const winTitle = validateTitle( options.title )

		return await this.#execute( async () => {

			await runAppleScript( MOVE_SCRIPT, [
				appName,
				String( xPos ),
				String( yPos ),
				winTitle,
			] )
			return {
				app   : appName,
				title : winTitle || null,
				x     : xPos,
				y     : yPos,
			}

		} )

	}

	/**
	 * Resizes a window.
	 *
	 * @param   {string}                      app       - Application process name.
	 * @param   {number}                      width     - New width.
	 * @param   {number}                      height    - New height.
	 * @param   {WindowTargetOptions}         [options] - Window targeting options.
	 * @returns {Promise<WindowResizeResult>}           Resize result.
	 */
	async resize(
		app: string,
		width: number,
		height: number,
		options: WindowTargetOptions = {},
	): Promise<WindowResizeResult> {

		const appName   = validateApp( app )
		const winWidth  = validateSize( width, 'width' )
		const winHeight = validateSize( height, 'height' )
		const winTitle  = validateTitle( options.title )

		return await this.#execute( async () => {

			await runAppleScript( RESIZE_SCRIPT, [
				appName,
				String( winWidth ),
				String( winHeight ),
				winTitle,
			] )
			return {
				app    : appName,
				title  : winTitle || null,
				width  : winWidth,
				height : winHeight,
			}

		} )

	}

	/**
	 * Minimizes a window.
	 *
	 * @param   {string}                        app       - Application process name.
	 * @param   {WindowTargetOptions}           [options] - Window targeting options.
	 * @returns {Promise<WindowMinimizeResult>}           Minimize result.
	 */
	async minimize(
		app: string,
		options: WindowTargetOptions = {},
	): Promise<WindowMinimizeResult> {

		const appName  = validateApp( app )
		const winTitle = validateTitle( options.title )

		return await this.#execute( async () => {

			await runAppleScript( MINIMIZE_SCRIPT, [ appName, winTitle ] )
			return {
				app       : appName,
				title     : winTitle || null,
				minimized : true,
			}

		} )

	}

	/**
	 * Maximizes a window to the visible main screen area.
	 *
	 * @param   {string}                      app       - Application process name.
	 * @param   {WindowTargetOptions}         [options] - Window targeting options.
	 * @returns {Promise<WindowBoundsResult>}           Applied window bounds.
	 */
	async maximize(
		app: string,
		options: WindowTargetOptions = {},
	): Promise<WindowBoundsResult> {

		return await this.tile( app, 'fullscreen', options )

	}

	/**
	 * Tiles a window inside the visible main screen area.
	 *
	 * @param   {string}                    app       - Application process name.
	 * @param   {TileMode}                  mode      - Tile mode.
	 * @param   {WindowTargetOptions}       [options] - Window targeting options.
	 * @returns {Promise<WindowTileResult>}           Applied window bounds.
	 */
	async tile(
		app: string,
		mode: TileMode,
		options: WindowTargetOptions = {},
	): Promise<WindowTileResult> {

		const appName  = validateApp( app )
		const winTitle = validateTitle( options.title )

		if ( ![
			'left',
			'right',
			'top',
			'bottom',
			'fullscreen',
		].includes( mode ) )
			throw new Error( `Invalid tile mode: ${String( mode )}. Use left, right, top, bottom or fullscreen.` )

		return await this.#execute( async () => {

			const screen = await runJxa<WindowBounds>( SCREEN_SCRIPT )
			const bounds = getTileBounds( screen, mode )

			await runAppleScript( BOUNDS_SCRIPT, [
				appName,
				String( bounds.x ),
				String( bounds.y ),
				String( bounds.width ),
				String( bounds.height ),
				winTitle,
			] )

			return {
				app   : appName,
				title : winTitle || null,
				mode,
				bounds,
			}

		} )

	}

}
