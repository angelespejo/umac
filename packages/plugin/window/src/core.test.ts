import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	runAppleScript : vi.fn(),
	runJXACode     : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	WindowManager,
	enhanceWindowError,
	getTileBounds,
} = await import( './core' )

beforeEach( () => {

	mocks.runAppleScript.mockReset()
	mocks.runJXACode.mockReset()

} )

describe( 'getTileBounds', () => {

	const screen = {
		x      : 0,
		y      : 25,
		width  : 1000,
		height : 700,
	}

	it( 'calculates each tile mode', () => {

		expect( getTileBounds( screen, 'left' ) ).toEqual( {
			x      : 0,
			y      : 25,
			width  : 500,
			height : 700,
		} )
		expect( getTileBounds( screen, 'right' ) ).toEqual( {
			x      : 500,
			y      : 25,
			width  : 500,
			height : 700,
		} )
		expect( getTileBounds( screen, 'top' ) ).toEqual( {
			x      : 0,
			y      : 25,
			width  : 1000,
			height : 350,
		} )
		expect( getTileBounds( screen, 'bottom' ) ).toEqual( {
			x      : 0,
			y      : 375,
			width  : 1000,
			height : 350,
		} )
		expect( getTileBounds( screen, 'fullscreen' ) ).toEqual( screen )

	} )

	it( 'rejects invalid modes', () => {

		expect( () => getTileBounds( screen, 'diagonal' as 'left' ) ).toThrow( 'Invalid tile mode' )

	} )

} )

describe( 'WindowManager', () => {

	it( 'lists application windows through JXA', async () => {

		const apps = [
			{
				app     : 'Finder',
				pid     : 12,
				windows : [
					{
						title  : 'Downloads',
						bounds : {
							x      : 10,
							y      : 20,
							width  : 800,
							height : 600,
						},
						minimized : false,
					},
				],
			},
		]
		mocks.runJXACode.mockResolvedValue( apps )

		const result = await new WindowManager().list()

		expect( result ).toEqual( apps )
		expect( mocks.runJXACode ).toHaveBeenCalledTimes( 1 )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( 'System Events' )

	} )

	it( 'gets the active window', async () => {

		const active = {
			app    : 'Safari',
			pid    : 99,
			window : {
				title     : 'Example',
				bounds    : null,
				minimized : false,
			},
		}
		mocks.runJXACode.mockResolvedValue( active )

		const result = await new WindowManager().active()

		expect( result ).toEqual( active )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( 'frontmost' )

	} )

	it( 'focuses an application or a titled window', async () => {

		mocks.runAppleScript.mockResolvedValue( '' )

		const result = await new WindowManager().focus( 'Safari', 'Docs' )

		expect( result ).toEqual( {
			app     : 'Safari',
			title   : 'Docs',
			focused : true,
		} )
		expect( mocks.runAppleScript ).toHaveBeenCalledTimes( 1 )
		const [ script, args ] = mocks.runAppleScript.mock.calls[0]
		expect( script ).toContain( 'AXRaise' )
		expect( args ).toEqual( [ 'Safari', 'Docs' ] )

	} )

	it( 'moves, resizes and minimizes windows', async () => {

		mocks.runAppleScript.mockResolvedValue( '' )
		const wm = new WindowManager()

		const moved = await wm.move( 'Safari', 10.6, 20, { title: 'Docs' } )
		expect( moved ).toEqual( {
			app   : 'Safari',
			title : 'Docs',
			x     : 11,
			y     : 20,
		} )
		expect( mocks.runAppleScript.mock.calls[0][1] ).toEqual( [
			'Safari',
			'11',
			'20',
			'Docs',
		] )
		expect( mocks.runAppleScript.mock.calls[0][0] ).toContain( 'set position' )

		const resized = await wm.resize( 'Safari', 1200, 800 )
		expect( resized ).toEqual( {
			app    : 'Safari',
			title  : null,
			width  : 1200,
			height : 800,
		} )
		expect( mocks.runAppleScript.mock.calls[1][1] ).toEqual( [
			'Safari',
			'1200',
			'800',
			'',
		] )
		expect( mocks.runAppleScript.mock.calls[1][0] ).toContain( 'set size' )

		const minimized = await wm.minimize( 'Safari' )
		expect( minimized ).toEqual( {
			app       : 'Safari',
			title     : null,
			minimized : true,
		} )
		expect( mocks.runAppleScript.mock.calls[2][1] ).toEqual( [ 'Safari', '' ] )
		expect( mocks.runAppleScript.mock.calls[2][0] ).toContain( 'AXMinimized' )

	} )

	it( 'tiles and maximizes windows using the visible screen bounds', async () => {

		const screen = {
			x      : 0,
			y      : 25,
			width  : 1000,
			height : 700,
		}
		mocks.runJXACode.mockResolvedValue( screen )
		mocks.runAppleScript.mockResolvedValue( '' )
		const wm = new WindowManager()

		const tiled = await wm.tile( 'Safari', 'left' )
		expect( tiled ).toEqual( {
			app    : 'Safari',
			title  : null,
			mode   : 'left',
			bounds : {
				x      : 0,
				y      : 25,
				width  : 500,
				height : 700,
			},
		} )
		expect( mocks.runJXACode.mock.calls[0][0] ).toContain( 'NSScreen' )
		expect( mocks.runAppleScript.mock.calls[0][1] ).toEqual( [
			'Safari',
			'0',
			'25',
			'500',
			'700',
			'',
		] )

		const maximized = await wm.maximize( 'Safari', { title: 'Docs' } )
		expect( maximized ).toEqual( {
			app    : 'Safari',
			title  : 'Docs',
			mode   : 'fullscreen',
			bounds : screen,
		} )
		expect( mocks.runAppleScript.mock.calls[1][1] ).toEqual( [
			'Safari',
			'0',
			'25',
			'1000',
			'700',
			'Docs',
		] )

	} )

	it( 'validates arguments before running scripts', async () => {

		const wm = new WindowManager()

		await expect( wm.focus( ' ' ) ).rejects.toThrow( 'application name' )
		await expect( wm.move( 'Safari', Number.NaN, 0 ) ).rejects.toThrow( 'finite number' )
		await expect( wm.resize( 'Safari', 0, 100 ) ).rejects.toThrow( 'positive number' )
		await expect( wm.tile( 'Safari', 'diagonal' as 'left' ) ).rejects.toThrow( 'Invalid tile mode' )
		expect( mocks.runAppleScript ).not.toHaveBeenCalled()
		expect( mocks.runJXACode ).not.toHaveBeenCalled()

	} )

	it( 'adds an Accessibility hint to System Events permission errors', async () => {

		mocks.runAppleScript.mockRejectedValue( new Error( 'osascript is not allowed assistive access. (-1719)' ) )

		await expect( new WindowManager().focus( 'Safari' ) ).rejects.toThrow( 'Accessibility access' )
		expect( enhanceWindowError( new Error( 'plain error' ) ).message ).toBe( 'plain error' )

	} )

} )
