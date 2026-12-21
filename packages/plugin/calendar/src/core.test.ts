import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	runAppleScript : vi.fn(),
	run            : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

const {
	Calendar,
	normalizeIsoDate,
	parseAppleColor,
	parseDateTimeInput,
} = await import( './core' )

beforeEach( () => {

	mocks.runAppleScript.mockReset()
	mocks.run.mockReset()

} )

const iso = ( value: string ) => new Date( value ).toISOString()

const eventRecord = ( overrides: Record<string, string> = {} ) => {

	const fields = {
		title    : 'Meeting',
		start    : '2026-12-21T10:00:00',
		end      : '2026-12-21T11:00:00',
		calendar : 'Work',
		location : '',
		notes    : '',
		allDay   : 'false',
		...overrides,
	}
	return Object.values( fields ).join( '|||' ) + '&&&'

}

describe( 'Calendar helpers', () => {

	it( 'parses date inputs with and without time', () => {

		expect( parseDateTimeInput( '2026-12-21' ) ).toEqual( {
			year   : 2026,
			month  : 12,
			day    : 21,
			hour   : 0,
			minute : 0,
			second : 0,
		} )
		expect( parseDateTimeInput( '2026-12-21', true ) ).toEqual( {
			year   : 2026,
			month  : 12,
			day    : 21,
			hour   : 23,
			minute : 59,
			second : 59,
		} )
		expect( parseDateTimeInput( '2026-12-21 10:30' ) ).toMatchObject( {
			hour   : 10,
			minute : 30,
		} )

	} )

	it( 'rejects invalid dates', () => {

		expect( () => parseDateTimeInput( '21-12-2026' ) ).toThrow( 'Invalid date' )
		expect( () => parseDateTimeInput( '2026-02-31' ) ).toThrow( 'Invalid date' )

	} )

	it( 'normalizes AppleScript dates to ISO', () => {

		expect( normalizeIsoDate( '2026-12-21T10:00:00' ) ).toBe( iso( '2026-12-21T10:00:00' ) )
		expect( normalizeIsoDate( '' ) ).toBeNull()
		expect( normalizeIsoDate( 'missing value' ) ).toBeNull()

	} )

	it( 'parses AppleScript RGB colors to hex', () => {

		expect( parseAppleColor( '65535, 0, 0' ) ).toBe( '#ff0000' )
		expect( parseAppleColor( '0, 32768, 65535' ) ).toBe( '#0080ff' )
		expect( parseAppleColor( '' ) ).toBeUndefined()

	} )

} )

describe( 'Calendar', () => {

	it( 'lists calendars with colors', async () => {

		mocks.runAppleScript.mockResolvedValue( 'Work|||65535, 0, 0&&&Home|||&&&' )

		const result = await new Calendar().calendars()

		expect( result ).toEqual( [
			{
				name  : 'Work',
				color : '#ff0000',
			},
			{ name: 'Home' },
		] )
		expect( mocks.runAppleScript ).toHaveBeenCalledOnce()

	} )

	it( 'lists events sorted by start date and parses fields', async () => {

		mocks.runAppleScript.mockResolvedValue(
			eventRecord( {
				title    : 'Later',
				start    : '2026-12-21T12:00:00',
				end      : '2026-12-21T13:00:00',
				location : 'Office',
				notes    : 'Bring notes',
			} )
			+ eventRecord( {
				title  : 'Earlier',
				start  : '2026-12-21T09:00:00',
				end    : '2026-12-21T10:00:00',
				allDay : 'true',
			} ),
		)

		const result = await new Calendar().list( {
			calendar : 'Work',
			from     : '2026-12-21',
			to       : '2026-12-21',
			limit    : 1,
		} )

		expect( result ).toHaveLength( 1 )
		expect( result[0] ).toEqual( {
			title    : 'Earlier',
			start    : iso( '2026-12-21T09:00:00' ),
			end      : iso( '2026-12-21T10:00:00' ),
			calendar : 'Work',
			location : '',
			notes    : '',
			allDay   : true,
		} )

		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'first calendar whose name is "Work"' )
		expect( script ).toContain( 'my makeDate( 2026, 12, 21, 0, 0, 0 )' )
		expect( script ).toContain( 'my makeDate( 2026, 12, 21, 23, 59, 59 )' )

	} )

	it( 'escapes calendar names in AppleScript', async () => {

		mocks.runAppleScript.mockResolvedValue( '' )

		await new Calendar().list( { calendar: 'X" & (do shell script "id") & "' } )

		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).not.toContain( 'first calendar whose name is "X" &' )
		expect( script ).toContain( '\\"' )

	} )

	it( 'validates limits and date ranges', async () => {

		const calendar = new Calendar()

		await expect( calendar.list( { limit: 0 } ) ).rejects.toThrow( 'positive integer' )
		await expect( calendar.list( { from: 'bad' } ) ).rejects.toThrow( 'Invalid date' )
		await expect( calendar.upcoming( { days: 0 } ) ).rejects.toThrow( 'positive integer' )
		expect( mocks.runAppleScript ).not.toHaveBeenCalled()

	} )

	it( 'lists upcoming events using current time range', async () => {

		mocks.runAppleScript.mockResolvedValue( eventRecord() )

		const result = await new Calendar().upcoming( {
			days  : 3,
			limit : 5,
		} )

		expect( result ).toHaveLength( 1 )
		expect( result[0].title ).toBe( 'Meeting' )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'every event of cal whose' )

	} )

	it( 'creates events with duration and all-day flag', async () => {

		mocks.runAppleScript.mockResolvedValue(
			'Team meeting|||2026-12-21T10:00:00|||2026-12-21T10:30:00|||Work|||Office|||Weekly sync|||false&&&',
		)

		const result = await new Calendar().add( {
			title    : 'Team meeting',
			calendar : 'Work',
			start    : '2026-12-21 10:00',
			duration : 30,
			location : 'Office',
			notes    : 'Weekly sync',
		} )

		expect( result.title ).toBe( 'Team meeting' )
		expect( result.location ).toBe( 'Office' )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'summary:"Team meeting"' )
		expect( script ).toContain( 'my makeDate( 2026, 12, 21, 10, 0, 0 )' )
		expect( script ).toContain( 'my makeDate( 2026, 12, 21, 10, 30, 0 )' )
		expect( script ).toContain( 'allday event:false' )

	} )

	it( 'validates add input', async () => {

		const calendar = new Calendar()

		await expect( calendar.add( {
			title    : '',
			calendar : 'Work',
			start    : '2026-12-21 10:00',
		} ) ).rejects.toThrow( 'title' )
		await expect( calendar.add( {
			title    : 'Meeting',
			calendar : 'Work',
			start    : '2026-12-21 10:00',
			end      : '2026-12-21 11:00',
			duration : 30,
		} ) ).rejects.toThrow( 'not both' )
		await expect( calendar.add( {
			title    : 'Meeting',
			calendar : 'Work',
			start    : '2026-12-21 10:00',
			end      : '2026-12-21 09:00',
		} ) ).rejects.toThrow( 'after start' )
		expect( mocks.runAppleScript ).not.toHaveBeenCalled()

	} )

	it( 'removes matching events and fails when none match', async () => {

		const calendar = new Calendar()

		mocks.runAppleScript.mockResolvedValue( eventRecord( {
			title : 'Old meeting',
			start : '2026-12-20T10:00:00',
			end   : '2026-12-20T11:00:00',
		} ) )

		const removed = await calendar.remove( 'Old meeting', {
			calendar : 'Work',
			from     : '2026-12-20',
			to       : '2026-12-20',
		} )
		expect( removed ).toHaveLength( 1 )
		expect( removed[0].title ).toBe( 'Old meeting' )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'delete ev' )
		expect( script ).toContain( 'summary is "Old meeting"' )

		mocks.runAppleScript.mockResolvedValue( '' )
		await expect( calendar.remove( 'Missing' ) ).rejects.toThrow( 'No events found' )

	} )

	it( 'surfaces permission errors clearly', async () => {

		mocks.runAppleScript.mockRejectedValue(
			new Error( 'execution error: Not authorized to send Apple events to Calendar. (-1743)' ),
		)

		await expect( new Calendar().calendars() ).rejects.toThrow( /Permission denied to control Calendar/ )

	} )

} )
