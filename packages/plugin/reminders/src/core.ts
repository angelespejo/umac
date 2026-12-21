import {
	escapeAppleScript,
	runAppleScript,
} from '@umac-js/utils'

export type ReminderList = {
	id    : string
	name  : string
	count : number
}

export type Reminder = {
	id        : string
	name      : string
	list      : string
	completed : boolean
	dueDate   : string | null
	priority  : number
	notes     : string
}

export type ReminderFilter = 'all' | 'completed' | 'pending'

export type ListRemindersOptions = {
	list?   : string
	filter? : ReminderFilter
	from?   : string
	to?     : string
}

export type AddReminderInput = {
	title     : string
	list?     : string
	due?      : string
	notes?    : string
	priority? : number
}

export type ReminderTargetOptions = {
	list? : string
}

export type DateParts = {
	year   : number
	month  : number
	day    : number
	hour   : number
	minute : number
	second : number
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

on reminderData( r, lName )
	tell application "Reminders"
		set rId to ""
		try
			set rId to id of r as string
		end try
		set rName to ""
		try
			set rName to name of r as string
		end try
		set rCompleted to "false"
		try
			set rCompleted to ( completed of r ) as string
		end try
		set rDue to ""
		try
			set dueVal to due date of r
			if dueVal is not missing value then set rDue to my isoDate( dueVal )
		end try
		set rNotes to ""
		try
			set bodyVal to body of r
			if bodyVal is not missing value then set rNotes to bodyVal as string
		end try
		set rPriority to 0
		try
			set rPriority to priority of r as integer
		end try
		return my cleanText( rId ) & "|||" & my cleanText( rName ) & "|||" & my cleanText( lName ) & "|||" & rCompleted & "|||" & rDue & "|||" & rPriority & "|||" & my cleanText( rNotes )
	end tell
end reminderData
`

const parseRecords = ( raw: string ): string[][] => {

	if ( !raw.trim() ) return []

	return raw
		.split( '&&&' )
		.filter( record => record.trim().length > 0 )
		.map( record => record.split( '|||' ) )

}

const parseReminder = ( fields: string[] ): Reminder => ( {
	id        : fields[0] ?? '',
	name      : fields[1] ?? '',
	list      : fields[2] ?? '',
	completed : ( fields[3] ?? '' ).trim().toLowerCase() === 'true',
	dueDate   : normalizeIsoDate( fields[4] ?? '' ),
	priority  : Number.isFinite( Number( fields[5] ) ) ? Number( fields[5] ) : 0,
	notes     : fields[6] ?? '',
} )

const parseList = ( fields: string[] ): ReminderList => ( {
	id    : fields[0] ?? '',
	name  : fields[1] ?? '',
	count : Number.isFinite( Number( fields[2] ) ) ? Number( fields[2] ) : 0,
} )

const listSelectionScript = ( list?: string ) => {

	if ( !list ) return 'set targetLists to every list'

	const escaped = escapeAppleScript( list )
	return `try
		set targetLists to { first list whose name is "${escaped}" }
	on error
		error "Reminders list not found: ${escaped}" number -2700
	end try`

}

const permissionError = ( error: unknown ) => {

	const message = error instanceof Error ? error.message : String( error )
	if ( /-1743|not authori[sz]ed|not allowed|automation|access denied|permission/i.test( message ) ) {

		return new Error(
			`Permission denied to control Reminders. Open System Settings > Privacy & Security > Automation and allow your terminal to control Reminders. (${message})`,
		)

	}

	return error instanceof Error ? error : new Error( message )

}

export class Reminders {

	protected async _executeAppleScript( script: string ): Promise<string> {

		try {

			return await runAppleScript( script )

		}
		catch ( error ) {

			throw permissionError( error )

		}

	}

	/**
	 * Lists all reminder lists with their id, name and reminder count.
	 *
	 * @returns {Promise<ReminderList[]>} Available reminder lists.
	 */
	async lists(): Promise<ReminderList[]> {

		const script = `${APPLE_SCRIPT_HELPERS}
set output to ""
tell application "Reminders"
	repeat with l in lists
		set lName to name of l
		set lId to ""
		try
			set lId to id of l as string
		end try
		set cCount to 0
		try
			set cCount to count of reminders of l
		end try
		set output to output & ( my cleanText( lId ) ) & "|||" & ( my cleanText( lName ) ) & "|||" & cCount & "&&&"
	end repeat
end tell
return output`

		const raw = await this._executeAppleScript( script )
		return parseRecords( raw ).map( parseList )

	}

	/**
	 * Lists reminders with optional list, completion and due date filters.
	 *
	 * @param   {ListRemindersOptions} [options] - Filter options.
	 * @returns {Promise<Reminder[]>}            Matching reminders.
	 */
	async list( options: ListRemindersOptions = {} ): Promise<Reminder[]> {

		const filter = options.filter ?? 'pending'
		if ( ![
			'all',
			'completed',
			'pending',
		].includes( filter ) )
			throw new Error( `Invalid filter "${filter}". Use all, completed or pending.` )

		const fromParts = options.from ? parseDateTimeInput( options.from, false ) : undefined
		const toParts   = options.to ? parseDateTimeInput( options.to, true ) : undefined

		const setupLines = [ fromParts ? `set fromD to my makeDate( ${datePartsArgs( fromParts )} )` : '', toParts ? `set toD to my makeDate( ${datePartsArgs( toParts )} )` : '' ].filter( Boolean ).join( '\n' )

		let dueCondition = ''
		if ( fromParts && toParts ) dueCondition = 'dueVal is greater than or equal to fromD and dueVal is less than or equal to toD'
		else if ( fromParts ) dueCondition = 'dueVal is greater than or equal to fromD'
		else if ( toParts ) dueCondition = 'dueVal is less than or equal to toD'

		const rangeBlock = dueCondition
			? `if includeIt then
			set dueOk to false
			try
				set dueVal to due date of r
				if dueVal is not missing value then
					if ${dueCondition} then set dueOk to true
				end if
			end try
			if not dueOk then set includeIt to false
		end if`
			: ''

		const script = `${APPLE_SCRIPT_HELPERS}
${setupLines}
set output to ""
tell application "Reminders"
	${listSelectionScript( options.list )}
	repeat with l in targetLists
		set lName to name of l
		repeat with r in ( every reminder of l )
			set includeIt to true
			set isCompleted to false
			try
				set isCompleted to completed of r as boolean
			end try
			if "${filter}" is "completed" and not isCompleted then set includeIt to false
			if "${filter}" is "pending" and isCompleted then set includeIt to false
			${rangeBlock}
			if includeIt then
				set output to output & ( my reminderData( r, lName ) ) & "&&&"
			end if
		end repeat
	end repeat
end tell
return output`

		const raw = await this._executeAppleScript( script )
		return parseRecords( raw ).map( parseReminder )

	}

	/**
	 * Creates a new reminder in a list.
	 *
	 * @param   {AddReminderInput}  input - Reminder data.
	 * @returns {Promise<Reminder>}       Created reminder.
	 */
	async add( input: AddReminderInput ): Promise<Reminder> {

		const title    = input.title.trim()
		const listName = input.list?.trim() || 'Reminders'
		const priority = input.priority ?? 0
		const notes    = input.notes ?? ''

		if ( !title ) throw new Error( 'Reminder title is required.' )
		if ( !Number.isInteger( priority ) || priority < 0 || priority > 9 )
			throw new Error( 'Priority must be an integer between 0 and 9.' )

		const dueParts = input.due ? parseDateTimeInput( input.due, false ) : undefined

		const escapedTitle = escapeAppleScript( title )
		const escapedList  = escapeAppleScript( listName )
		const escapedNotes = escapeAppleScript( notes )

		const dueLine = dueParts
			? `set due date of newR to my makeDate( ${datePartsArgs( dueParts )} )`
			: ''

		const script = `${APPLE_SCRIPT_HELPERS}
set targetListName to "${escapedList}"
tell application "Reminders"
	try
		set targetList to first list whose name is targetListName
	on error
		error "Reminders list not found: " & targetListName number -2700
	end try
	set newR to make new reminder at end of reminders of targetList with properties {name:"${escapedTitle}", body:"${escapedNotes}", priority:${priority}}
	${dueLine}
	return my reminderData( newR, targetListName )
end tell`

		const raw    = await this._executeAppleScript( script )
		const fields = parseRecords( raw )[0]
		if ( !fields ) throw new Error( 'Reminders did not return the created reminder.' )
		return parseReminder( fields )

	}

	/**
	 * Marks the first incomplete reminder matching a title as completed.
	 *
	 * @param   {string}                title     - Exact reminder title.
	 * @param   {ReminderTargetOptions} [options] - Optional list filter.
	 * @returns {Promise<Reminder>}               Updated reminder.
	 */
	async complete( title: string, options: ReminderTargetOptions = {} ): Promise<Reminder> {

		const cleanTitle = title.trim()
		if ( !cleanTitle ) throw new Error( 'Reminder title is required.' )

		const escapedTitle = escapeAppleScript( cleanTitle )

		const script = `${APPLE_SCRIPT_HELPERS}
set output to ""
set matched to missing value
set matchedListName to ""
tell application "Reminders"
	${listSelectionScript( options.list )}
	repeat with l in targetLists
		if matched is missing value then
			try
				set candidate to first reminder of l whose ( name is "${escapedTitle}" ) and ( completed is false )
				set matched to candidate
				set matchedListName to name of l
			end try
		end if
	end repeat
	if matched is missing value then error "Reminder not found or already completed: ${escapedTitle}" number -2700
	set completed of matched to true
	return my reminderData( matched, matchedListName )
end tell`

		const raw    = await this._executeAppleScript( script )
		const fields = parseRecords( raw )[0]
		if ( !fields ) throw new Error( 'Reminders did not return the completed reminder.' )
		return parseReminder( fields )

	}

	/**
	 * Removes the first reminder matching an exact title.
	 *
	 * @param   {string}                title     - Exact reminder title.
	 * @param   {ReminderTargetOptions} [options] - Optional list filter.
	 * @returns {Promise<Reminder>}               Removed reminder.
	 */
	async remove( title: string, options: ReminderTargetOptions = {} ): Promise<Reminder> {

		const cleanTitle = title.trim()
		if ( !cleanTitle ) throw new Error( 'Reminder title is required.' )

		const escapedTitle = escapeAppleScript( cleanTitle )

		const script = `${APPLE_SCRIPT_HELPERS}
set output to ""
set matched to missing value
set matchedListName to ""
tell application "Reminders"
	${listSelectionScript( options.list )}
	repeat with l in targetLists
		if matched is missing value then
			try
				set candidate to first reminder of l whose name is "${escapedTitle}"
				set matched to candidate
				set matchedListName to name of l
			end try
		end if
	end repeat
	if matched is missing value then error "Reminder not found: ${escapedTitle}" number -2700
	set output to my reminderData( matched, matchedListName )
	delete matched
end tell
return output`

		const raw    = await this._executeAppleScript( script )
		const fields = parseRecords( raw )[0]
		if ( !fields ) throw new Error( 'Reminders did not return the removed reminder.' )
		return parseReminder( fields )

	}

	/**
	 * Searches reminders whose name contains a query string.
	 *
	 * @param   {string}                query     - Text to search in reminder names.
	 * @param   {ReminderTargetOptions} [options] - Optional list filter.
	 * @returns {Promise<Reminder[]>}             Matching reminders.
	 */
	async search( query: string, options: ReminderTargetOptions = {} ): Promise<Reminder[]> {

		const cleanQuery = query.trim()
		if ( !cleanQuery ) throw new Error( 'Search query is required.' )

		const escapedQuery = escapeAppleScript( cleanQuery )

		const script = `${APPLE_SCRIPT_HELPERS}
set output to ""
tell application "Reminders"
	${listSelectionScript( options.list )}
	repeat with l in targetLists
		set lName to name of l
		set matches to ( every reminder of l whose name contains "${escapedQuery}" )
		repeat with r in matches
			set output to output & ( my reminderData( r, lName ) ) & "&&&"
		end repeat
	end repeat
end tell
return output`

		const raw = await this._executeAppleScript( script )
		return parseRecords( raw ).map( parseReminder )

	}

}
