import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( { run: vi.fn() } ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const { Display }        = await import( './core' )
const { DISPLAY_SCRIPT } = await import( './scripts' )

const ok = ( stdout = '' ) => ( {
	code   : 0,
	stdout,
	stderr : '',
	failed : false,
} )

const fail = ( stderr = '', code = 1 ) => ( {
	code,
	stdout : '',
	stderr,
	failed : true,
} )

const displayInfo = {
	index        : 0,
	id           : 1,
	name         : 'Built-in Retina Display',
	main         : true,
	width        : 1710,
	height       : 1107,
	controllable : true,
	brightness   : 0.5,
	percent      : 50,
}

const keyboardInfo = {
	id             : 95158272,
	brightness     : 0.5,
	percent        : 50,
	autoBrightness : true,
}

const lastCall = () => {

	const calls = mocks.run.mock.calls as unknown as [ string, string[] ][]
	const call  = calls[calls.length - 1]

	return {
		bin     : call?.[0],
		args    : call?.[1],
		action  : call?.[1][5],
		options : JSON.parse( call?.[1][6] ?? '{}' ),
	}

}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

		if ( bin !== 'osascript' || args[3] !== DISPLAY_SCRIPT ) return fail( 'unexpected command' )

		const action = args[5]

		if ( action === 'list' ) return ok( JSON.stringify( {
			displays  : [ displayInfo ],
			keyboards : [ keyboardInfo ],
		} ) )
		if ( action === 'brightness:get' || action === 'brightness:set' || action === 'brightness:increase' || action === 'brightness:decrease' ) {

			return ok( JSON.stringify( {
				display    : displayInfo,
				brightness : 0.7,
				percent    : 70,
			} ) )

		}
		if ( action === 'keyboard:get' ) return ok( JSON.stringify( { keyboard: keyboardInfo } ) )
		if ( action === 'keyboard:set' || action === 'keyboard:auto' ) return ok( JSON.stringify( { keyboards: [ keyboardInfo ] } ) )

		return fail( `unknown action ${action}` )

	} )

} )

describe( 'Display', () => {

	it( 'lists displays and keyboards', async () => {

		const result = await new Display().list()

		expect( result ).toEqual( {
			displays  : [ displayInfo ],
			keyboards : [ keyboardInfo ],
		} )
		expect( lastCall().bin ).toBe( 'osascript' )
		expect( lastCall().action ).toBe( 'list' )

	} )

} )

describe( 'Brightness', () => {

	it( 'gets brightness of the main display by default', async () => {

		const result = await new Display().brightness.get()

		expect( result.percent ).toBe( 70 )
		expect( lastCall().action ).toBe( 'brightness:get' )
		expect( lastCall().options ).toEqual( {} )

	} )

	it( 'sets brightness as a fraction and targets a display', async () => {

		await new Display().brightness.set( 70, 1 )

		expect( lastCall().action ).toBe( 'brightness:set' )
		expect( lastCall().options ).toEqual( {
			display : 1,
			value   : 0.7,
		} )

	} )

	it( 'increases and decreases brightness', async () => {

		const display = new Display()

		await display.brightness.increase()
		expect( lastCall().action ).toBe( 'brightness:increase' )
		expect( lastCall().options ).toEqual( { step: 10 } )

		await display.brightness.decrease( 25, 0 )
		expect( lastCall().action ).toBe( 'brightness:decrease' )
		expect( lastCall().options ).toEqual( {
			display : 0,
			step    : 25,
		} )

	} )

	it( 'validates brightness values', async () => {

		const display = new Display()

		await expect( display.brightness.set( 101 ) ).rejects.toThrow( 'between 0 and 100' )
		await expect( display.brightness.set( -1 ) ).rejects.toThrow( 'between 0 and 100' )
		await expect( display.brightness.get( -1 ) ).rejects.toThrow( 'non-negative integer' )
		await expect( display.brightness.increase( -5 ) ).rejects.toThrow( 'non-negative number' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'surfaces readable JXA errors', async () => {

		mocks.run.mockResolvedValue( fail( '/tmp/script.js: execution error: Error: Error: Brightness control is not available for display 0. (-2700)' ) )

		await expect( new Display().brightness.get() ).rejects.toThrow( 'Brightness control is not available for display 0.' )

	} )

} )

describe( 'KeyboardBacklight', () => {

	it( 'gets keyboard brightness', async () => {

		const result = await new Display().keyboard.get()

		expect( result ).toEqual( keyboardInfo )
		expect( lastCall().action ).toBe( 'keyboard:get' )

	} )

	it( 'sets brightness, turns off and turns on', async () => {

		const keyboard = new Display().keyboard

		await keyboard.set( 40, 95158272 )
		expect( lastCall().action ).toBe( 'keyboard:set' )
		expect( lastCall().options ).toEqual( {
			id    : 95158272,
			value : 0.4,
		} )

		await keyboard.off()
		expect( lastCall().options ).toEqual( { value: 0 } )

		await keyboard.on()
		expect( lastCall().options ).toEqual( { value: 1 } )

	} )

	it( 'enables and disables auto brightness', async () => {

		await new Display().keyboard.setAuto( false )

		expect( lastCall().action ).toBe( 'keyboard:auto' )
		expect( lastCall().options ).toEqual( { enabled: false } )

	} )

	it( 'validates keyboard arguments', async () => {

		const keyboard = new Display().keyboard

		await expect( keyboard.set( 150 ) ).rejects.toThrow( 'between 0 and 100' )
		await expect( keyboard.get( 1.5 ) ).rejects.toThrow( 'non-negative integer' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

} )
