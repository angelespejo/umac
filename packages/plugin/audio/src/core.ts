import {
	commandExists,
	run,
	runAppleScript,
} from '@umac-js/utils'

export type VolumeSettings = {
	outputVolume : number
	inputVolume  : number | null
	alertVolume  : number | null
	muted        : boolean
}

export type AudioDevice = {
	name          : string
	uid           : string | null
	manufacturer  : string | null
	transport     : string | null
	output        : boolean
	input         : boolean
	defaultOutput : boolean
	defaultInput  : boolean
}

export type AudioDeviceList = {
	devices : AudioDevice[]
	outputs : AudioDevice[]
	inputs  : AudioDevice[]
}

export type AudioStatus = {
	volume        : number
	muted         : boolean
	inputVolume   : number | null
	alertVolume   : number | null
	outputs       : AudioDevice[]
	inputs        : AudioDevice[]
	defaultOutput : AudioDevice | null
}

export type OutputSwitchResult = {
	device : string
	method : 'SwitchAudioSource' | 'CoreAudio'
}

export type PlayerAction = 'play' | 'pause' | 'toggle' | 'next' | 'previous'

export type PlayerActionResult = {
	action : PlayerAction
	player : string
}

export type TrackInfo = {
	player   : string
	state    : string
	title    : string | null
	artist   : string | null
	album    : string | null
	duration : number | null
	position : number | null
}

const SPOTIFY_ACTION_SCRIPT = `
on run argv
	set playerAction to item 1 of argv
	if application "Spotify" is running then
		tell application "Spotify"
			if playerAction is "play" then
				play
			else if playerAction is "pause" then
				pause
			else if playerAction is "toggle" then
				if player state is playing then
					pause
				else
					play
				end if
			else if playerAction is "next" then
				next track
			else if playerAction is "previous" then
				previous track
			end if
		end tell
		return "Spotify"
	else
		error "Spotify is not running."
	end if
end run
`

const MUSIC_ACTION_SCRIPT = `
on run argv
	set playerAction to item 1 of argv
	if application "Music" is running then
		tell application "Music"
			if playerAction is "play" then
				play
			else if playerAction is "pause" then
				pause
			else if playerAction is "toggle" then
				if player state is playing then
					pause
				else
					play
				end if
			else if playerAction is "next" then
				next track
			else if playerAction is "previous" then
				previous track
			end if
		end tell
		return "Music"
	else if playerAction is "play" then
		tell application "Music" to play
		return "Music"
	else
		error "No supported music player is running. Open Music or Spotify first."
	end if
end run
`

const SPOTIFY_NOW_SCRIPT = `
on run argv
	if application "Spotify" is running then
		tell application "Spotify"
			set separatorText to (ASCII character 31)
			set playerStatus to player state as text
			set trackName to name of current track
			set artistName to artist of current track
			set albumName to album of current track
			set durationValue to duration of current track
			set positionValue to player position
			return "Spotify" & separatorText & playerStatus & separatorText & trackName & separatorText & artistName & separatorText & albumName & separatorText & (durationValue as text) & separatorText & (positionValue as text)
		end tell
	else
		error "Spotify is not running."
	end if
end run
`

const MUSIC_NOW_SCRIPT = `
on run argv
	if application "Music" is running then
		tell application "Music"
			set separatorText to (ASCII character 31)
			set playerStatus to player state as text
			set trackName to name of current track
			set artistName to artist of current track
			set albumName to album of current track
			set durationValue to duration of current track
			set positionValue to player position
			return "Music" & separatorText & playerStatus & separatorText & trackName & separatorText & artistName & separatorText & albumName & separatorText & (durationValue as text) & separatorText & (positionValue as text)
		end tell
	else
		error "No supported music player is running."
	end if
end run
`

const SWITCH_OUTPUT_SCRIPT = `
ObjC.import('Foundation')
function run( argv ) {
	var target = argv[0]
	ObjC.bindFunction( 'AudioObjectGetPropertyDataSize', [ 'int', [ 'uint32', 'uint32', 'void*', 'uint32', 'void*' ] ] )
	ObjC.bindFunction( 'AudioObjectGetPropertyData', [ 'int', [ 'uint32', 'uint32', 'void*', 'uint32', 'void*', 'void*' ] ] )
	ObjC.bindFunction( 'AudioObjectSetPropertyData', [ 'int', [ 'uint32', 'uint32', 'void*', 'uint32', 'uint32', 'void*' ] ] )
	var system = 1
	var global = 0x676c6f62
	var element = 0
	var deviceSelector = 0x64657623
	var defaultOutputSelector = 0x644f7574
	var nameSelector = 0x6c6e616d
	var addr = $.NSMutableData.dataWithLength( 12 )
	var bytes = addr.mutableBytes
	function put32( offset, value ) {
		bytes[offset] = ( value >>> 24 ) & 255
		bytes[offset + 1] = ( value >>> 16 ) & 255
		bytes[offset + 2] = ( value >>> 8 ) & 255
		bytes[offset + 3] = value & 255
	}
	function makeAddress( selector, scope ) {
		put32( 0, selector )
		put32( 4, scope )
		put32( 8, element )
		return addr
	}
	var size = Ref()
	var status = $.AudioObjectGetPropertyDataSize( system, makeAddress( deviceSelector, global ), 0, null, size )
	if ( status !== 0 ) throw new Error( 'CoreAudio unavailable (status ' + status + ')' )
	var count = Number( size[0] ) / 4
	if ( !count ) throw new Error( 'No audio devices found' )
	var devicesData = $.NSMutableData.dataWithLength( Number( size[0] ) )
	status = $.AudioObjectGetPropertyData( system, makeAddress( deviceSelector, global ), 0, null, Number( size[0] ), devicesData.mutableBytes )
	if ( status !== 0 ) throw new Error( 'Could not enumerate audio devices (status ' + status + ')' )
	var selected = null
	for ( var i = 0; i < count; i++ ) {
		var deviceId = devicesData.mutableBytes.readUInt32 ? devicesData.mutableBytes.readUInt32( i * 4 ) : null
		if ( deviceId === null ) break
		var nameData = $.NSMutableData.dataWithLength( 8 )
		var nameSize = Ref( 8 )
		var got = $.AudioObjectGetPropertyData( deviceId, makeAddress( nameSelector, global ), 0, null, nameSize, nameData )
		if ( got === 0 ) {
			var cfName = nameData.mutableBytes.readPointer ? nameData.mutableBytes.readPointer( 0 ) : null
			var name = cfName ? ObjC.unwrap( $.CFBridgingRelease( cfName ) ) : null
			if ( name && name.toLowerCase() === target.toLowerCase() ) selected = deviceId
		}
	}
	if ( selected === null ) throw new Error( 'Audio output device not found: ' + target )
	var outData = $.NSMutableData.dataWithLength( 4 )
	put32( 0, selected )
	status = $.AudioObjectSetPropertyData( system, makeAddress( defaultOutputSelector, global ), 0, null, 4, outData.mutableBytes )
	if ( status !== 0 ) throw new Error( 'CoreAudio could not switch output (status ' + status + ')' )
	return JSON.stringify( { output: target } )
}
`

const validateVolume = ( value: number ): number => {

	if ( typeof value !== 'number' || !Number.isFinite( value ) || value < 0 || value > 100 )
		throw new Error( 'Volume must be a number between 0 and 100.' )

	return Math.round( value )

}

const validateStep = ( value: number ): number => {

	if ( typeof value !== 'number' || !Number.isFinite( value ) || value < 0 )
		throw new Error( 'Step must be a non-negative number.' )

	return Math.round( value )

}

const parseVolumeSettings = ( raw: string ): VolumeSettings => {

	const volumeMatch = raw.match( /output volume:\s*(\d+)/i )
	if ( !volumeMatch ) throw new Error( `Could not parse volume settings: ${raw.trim()}` )

	const inputMatch = raw.match( /input volume:\s*(\d+)/i )
	const alertMatch = raw.match( /alert volume:\s*(\d+)/i )
	const mutedMatch = raw.match( /output muted:\s*(true|false)/i )

	return {
		outputVolume : Number( volumeMatch[1] ),
		inputVolume  : inputMatch ? Number( inputMatch[1] ) : null,
		alertVolume  : alertMatch ? Number( alertMatch[1] ) : null,
		muted        : mutedMatch ? mutedMatch[1].toLowerCase() === 'true' : false,
	}

}

const parseBooleanValue = ( value: unknown ): boolean => {

	if ( typeof value === 'boolean' ) return value
	if ( typeof value === 'number' ) return value > 0
	if ( typeof value !== 'string' ) return false

	const normalized = value.trim().toLowerCase()
	if ( !normalized ) return false
	if ( [
		'no',
		'false',
		'0',
		'none',
		'off',
		'spaudio_no',
		'attrib_no',
	].includes( normalized ) ) return false

	const numeric = Number( normalized )
	if ( Number.isFinite( numeric ) ) return numeric > 0

	return true

}

const asRecord = ( value: unknown ): Record<string, unknown> | null => {

	if ( !value || typeof value !== 'object' || Array.isArray( value ) ) return null
	return value as Record<string, unknown>

}

const asString = ( value: unknown ): string | null => {

	if ( typeof value === 'string' && value.trim() ) return value.trim()
	if ( typeof value === 'number' ) return String( value )
	return null

}

const parseAudioDeviceNode = ( value: unknown ): AudioDevice | null => {

	const node = asRecord( value )
	if ( !node ) return null

	const name = asString( node._name ) || asString( node.coreaudio_device_name )
	if ( !name ) return null

	const output = parseBooleanValue( node.coreaudio_device_output )
		|| parseBooleanValue( node.coreaudio_device_output_channels )
		|| node.coreaudio_output_source !== undefined
		|| parseBooleanValue( node.coreaudio_default_audio_output_device )

	const input = parseBooleanValue( node.coreaudio_device_input )
		|| parseBooleanValue( node.coreaudio_device_input_channels )
		|| node.coreaudio_input_source !== undefined
		|| parseBooleanValue( node.coreaudio_default_audio_input_device )

	if ( !output && !input ) return null

	const defaultOutput = parseBooleanValue( node.coreaudio_default_audio_output_device )

	return {
		name,
		uid          : asString( node.coreaudio_device_uid ) || asString( node._uid ) || asString( node.coreaudio_device_identifier ),
		manufacturer : asString( node.coreaudio_device_manufacturer ) || asString( node._manufacturer ),
		transport    : asString( node.coreaudio_device_transport ),
		output,
		input,
		defaultOutput,
		defaultInput : parseBooleanValue( node.coreaudio_default_audio_input_device ),
	}

}

/**
 * Parses the JSON output of `system_profiler SPAudioDataType -json`.
 *
 * @param   {unknown}         data - Parsed profiler JSON.
 * @returns {AudioDeviceList}      Devices grouped by direction.
 */
export const parseAudioDevices = ( data: unknown ): AudioDeviceList => {

	const root    = asRecord( data )
	const raw     = root?.SPAudioDataType
	const entries = Array.isArray( raw )
		? raw
		: raw
			? [ raw ]
			: []

	const devices: AudioDevice[] = []

	const addDevice = ( device: AudioDevice ) => {

		const duplicate = devices.find( d => d.name === device.name && d.output === device.output && d.input === device.input )
		if ( duplicate ) {

			duplicate.defaultOutput = duplicate.defaultOutput || device.defaultOutput
			duplicate.defaultInput  = duplicate.defaultInput || device.defaultInput
			return

		}

		devices.push( device )

	}

	const visit = ( value: unknown ) => {

		const entry = asRecord( value )
		if ( !entry ) return

		const items = entry._items
		if ( Array.isArray( items ) && items.length ) {

			for ( const item of items ) visit( item )
			return

		}

		const nested = entry.spaudio_audio_output || entry.spaudio_audio_input
		if ( Array.isArray( nested ) && nested.length ) {

			for ( const item of nested ) visit( item )
			return

		}

		const device = parseAudioDeviceNode( entry )
		if ( device ) addDevice( device )

	}

	for ( const entry of entries ) visit( entry )

	return {
		devices,
		outputs : devices.filter( device => device.output ),
		inputs  : devices.filter( device => device.input ),
	}

}

const parseNowPlayingCli = ( output: string ): TrackInfo => {

	const trimmed = output.trim()

	try {

		const parsed = JSON.parse( trimmed ) as Record<string, unknown>
		if ( parsed && typeof parsed === 'object' && !Array.isArray( parsed ) ) {

			const rate     = Number( parsed.playbackRate ?? parsed.playback_rate ?? 0 )
			const duration = parsed.duration !== undefined ? Number( parsed.duration ) : null
			const position = parsed.elapsedTime !== undefined
				? Number( parsed.elapsedTime )
				: parsed.position !== undefined
					? Number( parsed.position )
					: null

			return {
				player   : 'nowplaying-cli',
				state    : rate > 0 ? 'playing' : 'paused',
				title    : asString( parsed.title ),
				artist   : asString( parsed.artist ),
				album    : asString( parsed.album ),
				duration : duration !== null && Number.isFinite( duration ) ? duration : null,
				position : position !== null && Number.isFinite( position ) ? position : null,
			}

		}

	}
	catch {
		// Ignore invalid JSON and fall back to line parsing.
	}

	const values: Record<string, string> = {}
	const lines                          = trimmed.split( /\r?\n/ ).map( line => line.trim() ).filter( Boolean )

	for ( const line of lines ) {

		const separator = line.indexOf( ' = ' )
		if ( separator !== -1 ) {

			values[line.slice( 0, separator ).trim().toLowerCase()] = line.slice( separator + 3 ).trim()
			continue

		}

		values[line.split( ':' )[0].trim().toLowerCase()] = line.slice( line.indexOf( ':' ) + 1 ).trim()

	}

	const numeric = ( value: string | undefined ): number | null => {

		if ( value === undefined ) return null
		const num = Number( value )
		return Number.isFinite( num ) ? num : null

	}

	const rate  = numeric( values.playbackrate ?? values.playback_rate ?? values.rate )
	const title = values.title || ( !Object.keys( values ).length ? lines[0] : null )

	return {
		player   : 'nowplaying-cli',
		state    : rate !== null ? ( rate > 0 ? 'playing' : 'paused' ) : ( values.state ?? 'unknown' ),
		title    : title || null,
		artist   : values.artist || null,
		album    : values.album || null,
		duration : numeric( values.duration ),
		position : numeric( values.elapsedtime ?? values.elapsed_time ?? values.position ),
	}

}

export class VolumeControl {

	/**
	 * Reads the current output, input and alert volumes.
	 *
	 * @returns {Promise<VolumeSettings>} Parsed system volume settings.
	 */
	async get(): Promise<VolumeSettings> {

		const raw = await runAppleScript( 'get volume settings' )
		return parseVolumeSettings( raw )

	}

	/**
	 * Sets the output volume as a percentage (0-100).
	 *
	 * @param   {number}                  value - Output volume percentage.
	 * @returns {Promise<VolumeSettings>}       Updated volume settings.
	 */
	async set( value: number ): Promise<VolumeSettings> {

		const volume = validateVolume( value )
		await runAppleScript( `set volume output volume ${volume}` )
		return this.get()

	}

	/**
	 * Reads whether audio output is muted.
	 *
	 * @returns {Promise<boolean>} Muted state.
	 */
	async isMuted(): Promise<boolean> {

		const settings = await this.get()
		return settings.muted

	}

	/**
	 * Enables or disables output mute.
	 *
	 * @param   {boolean}                 muted - Desired mute state.
	 * @returns {Promise<VolumeSettings>}       Updated volume settings.
	 */
	async setMuted( muted: boolean ): Promise<VolumeSettings> {

		await runAppleScript( `set volume output muted ${muted ? 'true' : 'false'}` )
		return this.get()

	}

	/**
	 * Increases the output volume by a step without exceeding 100.
	 *
	 * @param   {number}                  [step] - Step in percentage points (default 10).
	 * @returns {Promise<VolumeSettings>}        Updated volume settings.
	 */
	async up( step = 10 ): Promise<VolumeSettings> {

		const increment = validateStep( step )
		const current   = await this.get()
		const next      = Math.min( 100, current.outputVolume + increment )
		return this.set( next )

	}

	/**
	 * Decreases the output volume by a step without going below 0.
	 *
	 * @param   {number}                  [step] - Step in percentage points (default 10).
	 * @returns {Promise<VolumeSettings>}        Updated volume settings.
	 */
	async down( step = 10 ): Promise<VolumeSettings> {

		const decrement = validateStep( step )
		const current   = await this.get()
		const next      = Math.max( 0, current.outputVolume - decrement )
		return this.set( next )

	}

}

export class AudioDevices {

	/**
	 * Lists audio input and output devices via `system_profiler`.
	 *
	 * @returns {Promise<AudioDeviceList>} Parsed audio devices.
	 */
	async list(): Promise<AudioDeviceList> {

		const result = await run( 'system_profiler', [ 'SPAudioDataType', '-json' ] )
		if ( result.failed ) throw new Error( result.stderr.trim() || 'Could not read audio devices.' )

		try {

			return parseAudioDevices( JSON.parse( result.stdout ) )

		}
		catch ( error ) {

			if ( error instanceof SyntaxError ) throw new Error( 'Could not parse audio device information.', { cause: error } )
			throw error

		}

	}

	/**
	 * Switches the default audio output device.
	 *
	 * Uses `SwitchAudioSource` when installed and falls back to a JXA CoreAudio
	 * attempt. Throws a descriptive error when neither path works.
	 *
	 * @param   {string}                      name - Output device name.
	 * @returns {Promise<OutputSwitchResult>}      Result and method used.
	 */
	async setOutput( name: string ): Promise<OutputSwitchResult> {

		const requested = name.trim()
		if ( !requested ) throw new Error( 'Output device name is required.' )

		let target = requested

		try {

			const devices = await this.list()
			const match   = devices.outputs.find( device => device.name.toLowerCase() === requested.toLowerCase() )
			if ( !match ) {

				const available = devices.outputs.map( device => device.name )
				throw new Error(
					`Audio output device not found: ${requested}.${available.length ? ` Available outputs: ${available.join( ', ' )}.` : ''}`,
				)

			}
			target = match.name

		}
		catch ( error ) {

			if ( error instanceof Error && error.message.startsWith( 'Audio output device not found' ) ) throw error

		}

		if ( await commandExists( 'SwitchAudioSource' ) ) {

			const result = await run( 'SwitchAudioSource', [
				'-t',
				'output',
				'-s',
				target,
			] )
			if ( result.failed ) throw new Error( result.stderr.trim() || `Could not switch audio output to ${target}.` )
			return {
				device : target,
				method : 'SwitchAudioSource',
			}

		}

		const jxa = await run( 'osascript', [
			'-l',
			'JavaScript',
			'-e',
			SWITCH_OUTPUT_SCRIPT,
			'--',
			target,
		], { maxBuffer: 1024 * 1024 * 5 } )

		if ( !jxa.failed ) return {
			device : target,
			method : 'CoreAudio',
		}

		throw new Error(
			`Could not switch audio output to "${target}". Install SwitchAudioSource (switchaudio-source) with "brew install switchaudio-osx" to change output devices reliably.`,
		)

	}

}

export class MediaPlayer {

	async #action( action: PlayerAction ): Promise<PlayerActionResult> {

		const errors: unknown[] = []

		try {

			const player = await runAppleScript( SPOTIFY_ACTION_SCRIPT, [ action ] )
			return {
				action,
				player : player || 'Spotify',
			}

		}
		catch ( error ) {

			errors.push( error )

		}

		try {

			const player = await runAppleScript( MUSIC_ACTION_SCRIPT, [ action ] )
			return {
				action,
				player : player || 'Music',
			}

		}
		catch ( error ) {

			errors.push( error )

		}

		if ( await commandExists( 'nowplaying-cli' ) ) {

			const command = action === 'toggle'
				? 'togglePlayPause'
				: action
			const result  = await run( 'nowplaying-cli', [ command ] )
			if ( !result.failed ) return {
				action,
				player : 'nowplaying-cli',
			}

		}

		const lastError = errors[errors.length - 1]
		if ( lastError instanceof Error ) throw lastError
		throw new Error( 'No supported music player is running. Open Music or Spotify first.' )

	}

	/**
	 * Starts or resumes playback in Spotify or Music.
	 *
	 * @returns {Promise<PlayerActionResult>} Action result.
	 */
	async play(): Promise<PlayerActionResult> {

		return this.#action( 'play' )

	}

	/**
	 * Pauses playback in Spotify or Music.
	 *
	 * @returns {Promise<PlayerActionResult>} Action result.
	 */
	async pause(): Promise<PlayerActionResult> {

		return this.#action( 'pause' )

	}

	/**
	 * Toggles play/pause in Spotify or Music.
	 *
	 * @returns {Promise<PlayerActionResult>} Action result.
	 */
	async toggle(): Promise<PlayerActionResult> {

		return this.#action( 'toggle' )

	}

	/**
	 * Skips to the next track in Spotify or Music.
	 *
	 * @returns {Promise<PlayerActionResult>} Action result.
	 */
	async next(): Promise<PlayerActionResult> {

		return this.#action( 'next' )

	}

	/**
	 * Goes back to the previous track in Spotify or Music.
	 *
	 * @returns {Promise<PlayerActionResult>} Action result.
	 */
	async previous(): Promise<PlayerActionResult> {

		return this.#action( 'previous' )

	}

	/**
	 * Reads the currently playing track from Music, Spotify or `nowplaying-cli`.
	 *
	 * @returns {Promise<TrackInfo>} Current track metadata.
	 */
	async now(): Promise<TrackInfo> {

		const errors: unknown[] = []

		try {

			const raw = await runAppleScript( SPOTIFY_NOW_SCRIPT )
			return this.#parseTrack( raw )

		}
		catch ( error ) {

			errors.push( error )

		}

		try {

			const raw = await runAppleScript( MUSIC_NOW_SCRIPT )
			return this.#parseTrack( raw )

		}
		catch ( error ) {

			errors.push( error )

		}

		if ( await commandExists( 'nowplaying-cli' ) ) {

			const result = await run( 'nowplaying-cli', [
				'get',
				'title',
				'artist',
				'album',
				'duration',
				'elapsedTime',
				'playbackRate',
			] )
			if ( !result.failed ) return parseNowPlayingCli( result.stdout )

		}

		const lastError = errors[errors.length - 1]
		if ( lastError instanceof Error && !lastError.message.includes( 'No supported music player' ) )
			throw lastError

		throw new Error( 'No supported music player is running. Open Music or Spotify, or install nowplaying-cli.' )

	}

	#parseTrack( raw: string ): TrackInfo {

		const parts = raw.split( '\x1f' )

		if ( parts.length < 5 ) throw new Error( 'Could not parse the current track information.' )

		const player   = parts[0].trim()
		const state    = parts[1].trim()
		const duration = parts[5] !== undefined ? Number( parts[5] ) : null
		const position = parts[6] !== undefined ? Number( parts[6] ) : null

		return {
			player,
			state,
			title    : parts[2] || null,
			artist   : parts[3] || null,
			album    : parts[4] || null,
			duration : duration !== null && Number.isFinite( duration )
				? ( player === 'Spotify' && duration > 1000 ? duration / 1000 : duration )
				: null,
			position : position !== null && Number.isFinite( position ) ? position : null,
		}

	}

}

export class Audio {

	volume   = new VolumeControl()
	devices  = new AudioDevices()
	player   = new MediaPlayer()

	/**
	 * Reads volume, mute state and audio devices.
	 *
	 * @returns {Promise<AudioStatus>} Combined audio status.
	 */
	async status(): Promise<AudioStatus> {

		const settings             = await this.volume.get()
		let outputs: AudioDevice[] = [],
			inputs: AudioDevice[]  = []

		try {

			const devices = await this.devices.list()
			outputs       = devices.outputs
			inputs        = devices.inputs

		}
		catch {
			// Device info is best-effort for the combined status.
		}

		const defaultOutput = outputs.find( device => device.defaultOutput ) || null

		return {
			volume      : settings.outputVolume,
			muted       : settings.muted,
			inputVolume : settings.inputVolume,
			alertVolume : settings.alertVolume,
			outputs,
			inputs,
			defaultOutput,
		}

	}

}
