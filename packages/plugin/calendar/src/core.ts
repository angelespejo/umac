import {
	escapeAppleScript,
	runAppleScript,
} from '@umac-js/utils'

export type CalendarInfo = {
	name   : string
	color? : string
}

export type CalendarEvent = {
	title    : string
	start    : string
	end      : string
	calendar : string
	location : string
	notes    : string
	allDay   : boolean
}

export type ListEventsOptions = {
	calendar? : string
	from?     : string
	to?       : string
	limit?    : number
}

export type UpcomingEventsOptions = {
	days?  : number
	limit? : number
}

export type AddEventInput = {
	title     : string
	calendar  : string
	start     : string
	end?      : string
	duration? : number
	location? : string
	notes?    : string
	allDay?   : boolean
}

export type RemoveEventsOptions = {
	calendar? : string
	from?     : string
	to?       : string
}

export type DateParts = {
	year   : number
	month  : number
	day    : number
	hour   : number
	minute : number
	second : number
}

const pad = ( value: number ) => String( value ).padStart( 2, '0' )

const formatDateInput = ( date: Date, withTime = false ) => {

	const datePart = `${date.getFullYear()}-${pad( date.getMonth() + 1 )}-${pad( date.getDate() )}`
	if ( !withTime ) return datePart
	return `${datePart} ${pad( date.getHours() )}:${pad( date.getMinutes() )}`

}

/**
 * Parses a date input (`YYYY-MM-DD` or `YYYY-MM-DD HH:mm`) into local date parts.
 *
 * @param   {string}    input      - Date string to parse.
 * @param   {boolean}   [endOfDay] - Use 23:59:59 when no time is provided.
 * @returns {DateParts}            Parsed local date parts.
 */
export const parseDateTimeInput = ( input: string, endOfDay = false ): DateParts => {

	const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/.exec( input.trim() )

	if ( !match )
		throw new Error( `Invalid date "${input}". Use YYYY-MM-DD or "YYYY-MM-DD HH:mm".` )

	const year    = Number( match[1] )
	const month   = Number( match[2] )
	const day     = Number( match[3] )
	const hasTime = match[4] !== undefined
	const hour    = hasTime ? Number( match[4] ) : ( endOfDay ? 23 : 0 )
	const minute  = hasTime ? Number( match[5] ) : ( endOfDay ? 59 : 0 )
	const second  = hasTime ? 0 : ( endOfDay ? 59 : 0 )

	const check = new Date( year, month - 1, day, hour, minute, second )
	if (
		check.getFullYear() !== year
		|| check.getMonth() !== month - 1
		|| check.getDate() !== day
		|| check.getHours() !== hour
		|| check.getMinutes() !== minute
	)
		throw new Error( `Invalid date "${input}". Check the year, month, day and time.` )

	return {
		year,
		month,
		day,
		hour,
		minute,
		second,
	}

}

/**
 * Converts an AppleScript local ISO-like date into a clean ISO string.
 *
 * @param   {string}        value - Date string returned by AppleScript.
 * @returns {string | null}       ISO date or `null` when empty.
 */
export const normalizeIsoDate = ( value: string ): string | null => {

	const trimmed = value.trim()
	if ( !trimmed || trimmed === 'missing value' ) return null

	const date = new Date( trimmed )
	if ( Number.isNaN( date.getTime() ) ) return trimmed
	return date.toISOString()

}

/**
 * Converts an AppleScript RGB color string into a hex color when possible.
 *
 * @param   {string}             value - Raw AppleScript color value.
 * @returns {string | undefined}       Hex color, raw value or `undefined`.
 */
export const parseAppleColor = ( value: string ): string | undefined => {

	const raw = value.trim()
	if ( !raw ) return undefined

	const parts = raw.split( ',' ).map( part => Number( part.trim() ) )
	if ( parts.length === 3 && parts.every( part => Number.isFinite( part ) && part >= 0 && part <= 65535 ) ) {

		const hex = parts
			.map( part => Math.round( part / 257 ).toString( 16 ).padStart( 2, '0' ) )
			.join( '' )
		return `#${hex}`

	}

	return raw

}

const datePartsArgs = ( parts: DateParts ) => [
	parts.year,
	parts.month,
	parts.day,
	parts.hour,
	parts.minute,
	parts.second,
].join( ', ' )

const APPLE_SCRIPT_HELPERS = `
on pad2( n )
	if n < 10 then return "0" & ( n as string )
	return n as string
end pad2

on pad4( n )
	if n < 10 then return "000" & ( n as string )
	if n < 100 then return "00" & ( n as string )
	if n < 1000 then return "0" & ( n as string )
	return n as string
end pad4

on makeDate( y, m, d, hh, mm, ss )
	set theDate to current date
	set day of theDate to 1
	set year of theDate to y
	set month of theDate to m
	set day of theDate to d
	set time of theDate to ( hh * 3600 + mm * 60 + ss )
	return theDate
end makeDate

on isoDate( theDate )
	set y to year of theDate as integer
	set m to month of theDate as integer
	set d to day of theDate as integer
	set hh to hours of theDate
	set mm to minutes of theDate
	set ss to seconds of theDate
	return ( my pad4( y ) ) & "-" & ( my pad2( m ) ) & "-" & ( my pad2( d ) ) & "T" & ( my pad2( hh ) ) & ":" & ( my pad2( mm ) ) & ":" & ( my pad2( ss ) )
end isoDate

on cleanText( value )
	set t to value as string
	set oldDelims to AppleScript's text item delimiters
	set AppleScript's text item delimiters to "|||"
	set parts to text items of t
	set AppleScript's text item delimiters to "| | |"
	set t to parts as string
	set AppleScript's text item delimiters to "&&&"
	set parts to text items of t
	set AppleScript's text item delimiters to "& & &"
	set t to parts as string
	set AppleScript's text item delimiters to oldDelims
	return t
end cleanText

on eventData( ev, calName )
	tell application "Calendar"
		set evTitle to ""
		set evLocation to ""
		set evNotes to ""
		set evAllDay to "false"
		set evStart to ""
		set evEnd to ""
		try
			set evTitle to summary of ev as string
		end try
		try
			set evLocation to location of ev as string
		end try
		try
			set evNotes to description of ev as string
		end try
		try
			set evAllDay to ( allday event of ev ) as string
		end try
		try
			set evStart to my isoDate( start date of ev )
		end try
		try
			set evEnd to my isoDate( end date of ev )
		end try
		return my cleanText( evTitle ) & "|||" & evStart & "|||" & evEnd & "|||" & my cleanText( calName ) & "|||" & my cleanText( evLocation ) & "|||" & my cleanText( evNotes ) & "|||" & evAllDay
	end tell
end eventData
`

const parseRecords = ( raw: string ): string[][] => {

	if ( !raw.trim() ) return []

	return raw
		.split( '&&&' )
		.filter( record => record.trim().length > 0 )
		.map( record => record.split( '|||' ) )

}

const parseEvent = ( fields: string[] ): CalendarEvent => ( {
	title    : fields[0] ?? '',
	start    : normalizeIsoDate( fields[1] ?? '' ) ?? '',
	end      : normalizeIsoDate( fields[2] ?? '' ) ?? '',
	calendar : fields[3] ?? '',
	location : fields[4] ?? '',
	notes    : fields[5] ?? '',
	allDay   : ( fields[6] ?? '' ).trim().toLowerCase() === 'true',
} )

const validatePositiveInteger = ( value: number | undefined, name: string ): number | undefined => {

	if ( value === undefined ) return undefined
	if ( !Number.isInteger( value ) || value < 1 )
		throw new Error( `${name} must be a positive integer.` )
	return value

}

const calendarSelectionScript = ( calendar?: string ) => {

	if ( !calendar ) return 'set targetCalendars to every calendar'

	const escaped = escapeAppleScript( calendar )
	return `try
		set targetCalendars to { first calendar whose name is "${escaped}" }
	on error
		error "Calendar not found: ${escaped}" number -2700
	end try`

}

const permissionError = ( error: unknown ) => {

	const message = error instanceof Error ? error.message : String( error )
	if ( /-1743|not authori[sz]ed|not allowed|automation|access denied|permission/i.test( message ) ) {

		return new Error(
			`Permission denied to control Calendar. Open System Settings > Privacy & Security > Automation and allow your terminal to control Calendar. (${message})`,
		)

	}

	return error instanceof Error ? error : new Error( message )

}

export class Calendar {

	protected async _executeAppleScript( script: string ): Promise<string> {

		try {

			return await runAppleScript( script )

		}
		catch ( error ) {

			throw permissionError( error )

		}

	}

	/**
	 * Lists all available calendars with their name and color when available.
	 *
	 * @returns {Promise<CalendarInfo[]>} Available calendars.
	 */
	async calendars(): Promise<CalendarInfo[]> {

		const script = `${APPLE_SCRIPT_HELPERS}
set output to ""
tell application "Calendar"
	repeat with cal in calendars
		set calName to name of cal
		set calColor to ""
		try
			set calColor to ( color of cal ) as string
		end try
		set output to output & ( my cleanText( calName ) ) & "|||" & calColor & "&&&"
	end repeat
end tell
return output`

		const raw = await this._executeAppleScript( script )
		return parseRecords( raw ).map( fields => {

			const color = parseAppleColor( fields[1] ?? '' )
			return color
				? {
					name : fields[0] ?? '',
					color,
				}
				: { name: fields[0] ?? '' }

		} )

	}

	/**
	 * Lists events in a date range, optionally filtered by calendar.
	 *
	 * @param   {ListEventsOptions}        [options] - Date range, calendar and limit options.
	 * @returns {Promise<CalendarEvent[]>}           Matching events sorted by start date.
	 */
	async list( options: ListEventsOptions = {} ): Promise<CalendarEvent[]> {

		const limit = validatePositiveInteger( options.limit, 'Limit' )

		const now       = new Date()
		const fromInput = options.from ?? formatDateInput( now )
		const toDate    = new Date( now.getFullYear(), now.getMonth(), now.getDate() + 7 )
		const toInput   = options.to ?? formatDateInput( toDate )

		const fromParts = parseDateTimeInput( fromInput, false )
		const toParts   = parseDateTimeInput( toInput, true )

		const script = `${APPLE_SCRIPT_HELPERS}
set fromD to my makeDate( ${datePartsArgs( fromParts )} )
set toD to my makeDate( ${datePartsArgs( toParts )} )
set output to ""
tell application "Calendar"
	${calendarSelectionScript( options.calendar )}
	repeat with cal in targetCalendars
		set calName to name of cal
		set evs to ( every event of cal whose ( start date is greater than or equal to fromD ) and ( start date is less than or equal to toD ) )
		repeat with ev in evs
			set output to output & ( my eventData( ev, calName ) ) & "&&&"
		end repeat
	end repeat
end tell
return output`

		const raw    = await this._executeAppleScript( script )
		const events = parseRecords( raw ).map( parseEvent )
		events.sort( ( a, b ) => a.start.localeCompare( b.start ) )
		return limit ? events.slice( 0, limit ) : events

	}

	/**
	 * Lists upcoming events from now until a number of days ahead.
	 *
	 * @param   {UpcomingEventsOptions}    [options] - Days ahead and limit options.
	 * @returns {Promise<CalendarEvent[]>}           Upcoming events sorted by start date.
	 */
	async upcoming( options: UpcomingEventsOptions = {} ): Promise<CalendarEvent[]> {

		const days  = options.days ?? 7
		const limit = options.limit ?? 10

		if ( !Number.isInteger( days ) || days < 1 )
			throw new Error( 'Days must be a positive integer.' )
		validatePositiveInteger( limit, 'Limit' )

		const now    = new Date()
		const toDate = new Date( now.getFullYear(), now.getMonth(), now.getDate() + days, now.getHours(), now.getMinutes() )

		return this.list( {
			from : formatDateInput( now, true ),
			to   : formatDateInput( toDate, true ),
			limit,
		} )

	}

	/**
	 * Creates a new event in a calendar.
	 *
	 * @param   {AddEventInput}          input - Event data.
	 * @returns {Promise<CalendarEvent>}       Created event.
	 */
	async add( input: AddEventInput ): Promise<CalendarEvent> {

		const title    = input.title.trim()
		const calendar = input.calendar.trim()
		if ( !title ) throw new Error( 'Event title is required.' )
		if ( !calendar ) throw new Error( 'Calendar name is required.' )
		if ( !input.start ) throw new Error( 'Start date is required.' )

		const startParts = parseDateTimeInput( input.start )

		if ( input.end && input.duration !== undefined )
			throw new Error( 'Use either end or duration, not both.' )

		if ( input.duration !== undefined && ( !Number.isFinite( input.duration ) || input.duration <= 0 ) )
			throw new Error( 'Duration must be a positive number of minutes.' )

		const allDay = Boolean( input.allDay )
		let endParts: DateParts

		if ( input.end ) {

			endParts = parseDateTimeInput( input.end )

		}
		else {

			const duration  = input.duration ?? ( allDay ? 24 * 60 : 60 )
			const startDate = new Date(
				startParts.year,
				startParts.month - 1,
				startParts.day,
				startParts.hour,
				startParts.minute,
				startParts.second,
			)
			const endDate   = new Date( startDate.getTime() + duration * 60 * 1000 )
			endParts        = {
				year   : endDate.getFullYear(),
				month  : endDate.getMonth() + 1,
				day    : endDate.getDate(),
				hour   : endDate.getHours(),
				minute : endDate.getMinutes(),
				second : endDate.getSeconds(),
			}

		}

		const startDate = new Date( startParts.year, startParts.month - 1, startParts.day, startParts.hour, startParts.minute, startParts.second )
		const endDate   = new Date( endParts.year, endParts.month - 1, endParts.day, endParts.hour, endParts.minute, endParts.second )
		if ( endDate.getTime() <= startDate.getTime() )
			throw new Error( 'End date must be after start date.' )

		const escapedTitle    = escapeAppleScript( title )
		const escapedCalendar = escapeAppleScript( calendar )
		const escapedLocation = escapeAppleScript( input.location ?? '' )
		const escapedNotes    = escapeAppleScript( input.notes ?? '' )

		const script = `${APPLE_SCRIPT_HELPERS}
set targetCalName to "${escapedCalendar}"
set startD to my makeDate( ${datePartsArgs( startParts )} )
set endD to my makeDate( ${datePartsArgs( endParts )} )
tell application "Calendar"
	try
		set targetCal to first calendar whose name is targetCalName
	on error
		error "Calendar not found: " & targetCalName number -2700
	end try
	set newEv to make new event at end of events of targetCal with properties {summary:"${escapedTitle}", start date:startD, end date:endD, location:"${escapedLocation}", description:"${escapedNotes}", allday event:${allDay ? 'true' : 'false'}}
	return my eventData( newEv, targetCalName )
end tell`

		const raw    = await this._executeAppleScript( script )
		const fields = parseRecords( raw )[0]
		if ( !fields ) throw new Error( 'Calendar did not return the created event.' )
		return parseEvent( fields )

	}

	/**
	 * Removes events matching an exact title and optional calendar/date range.
	 *
	 * @param   {string}                   title     - Exact event title to remove.
	 * @param   {RemoveEventsOptions}      [options] - Optional calendar and date range filters.
	 * @returns {Promise<CalendarEvent[]>}           Removed events.
	 */
	async remove( title: string, options: RemoveEventsOptions = {} ): Promise<CalendarEvent[]> {

		const cleanTitle = title.trim()
		if ( !cleanTitle ) throw new Error( 'Event title is required.' )

		const fromParts = options.from ? parseDateTimeInput( options.from, false ) : undefined
		const toParts   = options.to ? parseDateTimeInput( options.to, true ) : undefined

		const conditions = [ `summary is "${escapeAppleScript( cleanTitle )}"` ]
		if ( fromParts ) conditions.push( 'start date is greater than or equal to fromD' )
		if ( toParts ) conditions.push( 'start date is less than or equal to toD' )

		const setupLines = [ fromParts ? `set fromD to my makeDate( ${datePartsArgs( fromParts )} )` : '', toParts ? `set toD to my makeDate( ${datePartsArgs( toParts )} )` : '' ].filter( Boolean ).join( '\n' )

		const where = conditions.map( condition => `( ${condition} )` ).join( ' and ' )

		const script = `${APPLE_SCRIPT_HELPERS}
${setupLines}
set output to ""
tell application "Calendar"
	${calendarSelectionScript( options.calendar )}
	repeat with cal in targetCalendars
		set calName to name of cal
		set evs to ( every event of cal whose ${where} )
		repeat with i from ( count of evs ) to 1 by -1
			set ev to item i of evs
			set output to output & ( my eventData( ev, calName ) ) & "&&&"
			delete ev
		end repeat
	end repeat
end tell
return output`

		const raw     = await this._executeAppleScript( script )
		const removed = parseRecords( raw ).map( parseEvent )
		if ( removed.length === 0 )
			throw new Error( `No events found with title "${cleanTitle}".` )

		return removed

	}

}
