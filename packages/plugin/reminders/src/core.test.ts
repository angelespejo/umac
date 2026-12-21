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
	Reminders,
	normalizeIsoDate,
	parseDateTimeInput,
} = await import( './core' )

beforeEach( () => {

	mocks.runAppleScript.mockReset()
	mocks.run.mockReset()

} )

const iso = ( value: string ) => new Date( value ).toISOString()

const reminderRecord = ( overrides: Record<string, string> = {} ) => {

	const fields = {
		id        : 'R1',
		name      : 'Buy milk',
		list      : 'Home',
		completed : 'false',
		due       : '2026-12-21T18:00:00',
		priority  : '5',
		notes     : 'Semi-skimmed',
		...overrides,
	}
	return Object.values( fields ).join( '|||' ) + '&&&'

}

describe( 'Reminders helpers', () => {

	it( 'parses date inputs and rejects invalid dates', () => {

		expect( parseDateTimeInput( '2026-12-21' ) ).toMatchObject( {
			year  : 2026,
			month : 12,
			day   : 21,
			hour  : 0,
		} )
		expect( parseDateTimeInput( '2026-12-21', true ) ).toMatchObject( {
			hour   : 23,
			minute : 59,
			second : 59,
		} )
		expect( () => parseDateTimeInput( '2026-02-31' ) ).toThrow( 'Invalid date' )

	} )

	it( 'normalizes AppleScript dates to ISO', () => {

		expect( normalizeIsoDate( '2026-12-21T18:00:00' ) ).toBe( iso( '2026-12-21T18:00:00' ) )
		expect( normalizeIsoDate( '' ) ).toBeNull()

	} )

} )

describe( 'Reminders', () => {

	it( 'lists reminder lists', async () => {

		mocks.runAppleScript.mockResolvedValue( 'L1|||Home|||3&&&L2|||Work|||5&&&' )

		const result = await new Reminders().lists()

		expect( result ).toEqual( [
			{
				id    : 'L1',
				name  : 'Home',
				count : 3,
			},
			{
				id    : 'L2',
				name  : 'Work',
				count : 5,
			},
		] )

	} )

	it( 'lists reminders with filters and parses fields', async () => {

		mocks.runAppleScript.mockResolvedValue( reminderRecord() )

		const result = await new Reminders().list( {
			list   : 'Home',
			filter : 'pending',
			from   : '2026-12-21',
			to     : '2026-12-21',
		} )

		expect( result ).toEqual( [
			{
				id        : 'R1',
				name      : 'Buy milk',
				list      : 'Home',
				completed : false,
				dueDate   : iso( '2026-12-21T18:00:00' ),
				priority  : 5,
				notes     : 'Semi-skimmed',
			},
		] )

		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'first list whose name is "Home"' )
		expect( script ).toContain( 'dueVal is greater than or equal to fromD' )
		expect( script ).toContain( 'if "pending" is "pending" and isCompleted then set includeIt to false' )

	} )

	it( 'handles completed and all filters', async () => {

		mocks.runAppleScript.mockResolvedValue( reminderRecord( { completed: 'true' } ) )

		const completed = await new Reminders().list( { filter: 'completed' } )
		expect( completed[0].completed ).toBe( true )
		let script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'set targetLists to every list' )

		await new Reminders().list( { filter: 'all' } )
		script = mocks.runAppleScript.mock.calls[1][0] as string
		expect( script ).toContain( 'if "all" is "completed"' )
		expect( script ).not.toContain( 'set dueOk to false' )

		await expect( new Reminders().list( { filter: 'bad' as never } ) ).rejects.toThrow( 'Invalid filter' )

	} )

	it( 'escapes user values in AppleScript', async () => {

		mocks.runAppleScript.mockResolvedValue( '' )

		await new Reminders().list( { list: 'X" & (do shell script "id") & "' } )

		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).not.toContain( 'first list whose name is "X" &' )
		expect( script ).toContain( '\\"' )

	} )

	it( 'creates reminders with due date, notes and priority', async () => {

		mocks.runAppleScript.mockResolvedValue( reminderRecord() )

		const result = await new Reminders().add( {
			title    : 'Buy milk',
			list     : 'Home',
			due      : '2026-12-21 18:00',
			notes    : 'Semi-skimmed',
			priority : 5,
		} )

		expect( result.name ).toBe( 'Buy milk' )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'name:"Buy milk"' )
		expect( script ).toContain( 'priority:5' )
		expect( script ).toContain( 'my makeDate( 2026, 12, 21, 18, 0, 0 )' )

	} )

	it( 'defaults to the Reminders list and validates priority', async () => {

		const reminders = new Reminders()

		await expect( reminders.add( {
			title    : 'Test',
			priority : 10,
		} ) ).rejects.toThrow( 'between 0 and 9' )
		await expect( reminders.add( { title: '' } ) ).rejects.toThrow( 'title' )
		expect( mocks.runAppleScript ).not.toHaveBeenCalled()

		mocks.runAppleScript.mockResolvedValue( reminderRecord( {
			list  : 'Reminders',
			due   : '',
			notes : '',
		} ) )

		await reminders.add( { title: 'Test' } )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'set targetListName to "Reminders"' )
		expect( script ).not.toContain( 'set due date of newR' )

	} )

	it( 'completes a reminder', async () => {

		mocks.runAppleScript.mockResolvedValue( reminderRecord( { completed: 'true' } ) )

		const result = await new Reminders().complete( 'Buy milk', { list: 'Home' } )

		expect( result.completed ).toBe( true )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'first reminder of l whose ( name is "Buy milk" ) and ( completed is false )' )
		expect( script ).toContain( 'set completed of matched to true' )

	} )

	it( 'removes a reminder', async () => {

		mocks.runAppleScript.mockResolvedValue( reminderRecord() )

		const result = await new Reminders().remove( 'Buy milk', { list: 'Home' } )

		expect( result.name ).toBe( 'Buy milk' )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'delete matched' )

		await expect( new Reminders().remove( '  ' ) ).rejects.toThrow( 'title' )

	} )

	it( 'searches reminders by name', async () => {

		mocks.runAppleScript.mockResolvedValue( reminderRecord() )

		const result = await new Reminders().search( 'milk' )

		expect( result ).toHaveLength( 1 )
		const script = mocks.runAppleScript.mock.calls[0][0] as string
		expect( script ).toContain( 'whose name contains "milk"' )

		await expect( new Reminders().search( ' ' ) ).rejects.toThrow( 'query' )

	} )

	it( 'surfaces permission errors clearly', async () => {

		mocks.runAppleScript.mockRejectedValue(
			new Error( 'execution error: Not authorized to send Apple events to Reminders. (-1743)' ),
		)

		await expect( new Reminders().lists() ).rejects.toThrow( /Permission denied to control Reminders/ )

	} )

} )
