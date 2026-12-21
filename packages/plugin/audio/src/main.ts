import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	Audio,
	AudioDevices,
	MediaPlayer,
	VolumeControl,
	type AudioDevice,
	type AudioDeviceList,
	type AudioStatus,
	type TrackInfo,
	type VolumeSettings,
} from './core'

export const CMD = {
	VOLUME   : 'volume',
	MUTE     : 'mute',
	UP       : 'up',
	DOWN     : 'down',
	STATUS   : 'status',
	DEVICES  : 'devices',
	OUTPUT   : 'output',
	PLAY     : 'play',
	PAUSE    : 'pause',
	TOGGLE   : 'toggle',
	NEXT     : 'next',
	PREVIOUS : 'previous',
	NOW      : 'now',
} as const

const parseNumber = ( value: string, label: string ): number => {

	const num = Number( value.trim().replace( /%$/, '' ) )
	if ( !Number.isFinite( num ) ) throw new Error( `Invalid ${label}: ${value}` )
	return num

}

const parseMute = ( value: string ): boolean => {

	const normalized = value.trim().toLowerCase()
	if ( [
		'on',
		'true',
		'1',
		'yes',
	].includes( normalized ) ) return true
	if ( [
		'off',
		'false',
		'0',
		'no',
	].includes( normalized ) ) return false

	throw new Error( `Invalid mute value: ${value}. Use on or off.` )

}

const formatVolume = ( settings: VolumeSettings ): string => {

	const parts = [ `Volume: ${settings.outputVolume}%`, `muted: ${settings.muted ? 'on' : 'off'}` ]
	if ( settings.inputVolume !== null ) parts.push( `input: ${settings.inputVolume}%` )
	if ( settings.alertVolume !== null ) parts.push( `alert: ${settings.alertVolume}%` )
	return parts.join( ' | ' )

}

const formatDevice = ( device: AudioDevice ): string => {

	const tags = [
		device.output ? 'output' : null,
		device.input ? 'input' : null,
		device.defaultOutput ? 'default output' : null,
		device.defaultInput ? 'default input' : null,
		device.transport ? device.transport : null,
	].filter( Boolean )

	return `  - ${device.name}${tags.length ? ` (${tags.join( ', ' )})` : ''}`

}

const formatDevices = ( list: AudioDeviceList ): string => {

	const lines = [ 'Output devices:' ]
	if ( !list.outputs.length ) lines.push( '  (none)' )
	for ( const device of list.outputs ) lines.push( formatDevice( device ) )

	lines.push( '', 'Input devices:' )
	if ( !list.inputs.length ) lines.push( '  (none)' )
	for ( const device of list.inputs ) lines.push( formatDevice( device ) )

	return lines.join( '\n' )

}

const formatStatus = ( status: AudioStatus ): string => {

	const lines = [
		`Volume: ${status.volume}%`,
		`Muted: ${status.muted ? 'on' : 'off'}`,
		`Default output: ${status.defaultOutput?.name ?? 'unknown'}`,
		'Outputs:',
	]

	if ( !status.outputs.length ) lines.push( '  (none)' )
	for ( const device of status.outputs ) lines.push( formatDevice( device ) )

	lines.push( 'Inputs:' )
	if ( !status.inputs.length ) lines.push( '  (none)' )
	for ( const device of status.inputs ) lines.push( formatDevice( device ) )

	return lines.join( '\n' )

}

const formatTrack = ( track: TrackInfo ): string => {

	const lines = [
		`Player: ${track.player}`,
		`State: ${track.state}`,
		`Title: ${track.title ?? 'unknown'}`,
		`Artist: ${track.artist ?? 'unknown'}`,
		`Album: ${track.album ?? 'unknown'}`,
	]
	if ( track.position !== null ) lines.push( `Position: ${track.position}s` )
	if ( track.duration !== null ) lines.push( `Duration: ${track.duration}s` )
	return lines.join( '\n' )

}

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value      : CMD.VOLUME,
				posicional : '[value]',
				desc       : 'Get or set the output volume (0-100)',
				examples   : [
					{
						value : '$0 volume',
						desc  : 'Show the current output volume',
					},
					{
						value : '$0 volume 50',
						desc  : 'Set the output volume to 50%',
					},
				],
			},
			{
				value      : CMD.MUTE,
				posicional : '[on|off]',
				desc       : 'Get or set the output mute state',
				examples   : [
					{
						value : '$0 mute',
						desc  : 'Show the current mute state',
					},
					{
						value : '$0 mute on',
						desc  : 'Mute the audio output',
					},
					{
						value : '$0 mute off',
						desc  : 'Unmute the audio output',
					},
				],
			},
			{
				value      : CMD.UP,
				posicional : '[step]',
				desc       : 'Increase the output volume (default step 10)',
				examples   : [
					{
						value : '$0 up 5',
						desc  : 'Increase the volume by 5 percentage points',
					},
				],
			},
			{
				value      : CMD.DOWN,
				posicional : '[step]',
				desc       : 'Decrease the output volume (default step 10)',
				examples   : [
					{
						value : '$0 down 5',
						desc  : 'Decrease the volume by 5 percentage points',
					},
				],
			},
			{
				value    : CMD.STATUS,
				desc     : 'Show volume, mute state and audio devices',
				examples : [
					{
						value : '$0 status --json',
						desc  : 'Show the audio status as JSON',
					},
				],
			},
			{
				value    : CMD.DEVICES,
				desc     : 'List audio input and output devices',
				examples : [
					{
						value : '$0 devices',
						desc  : 'List audio devices',
					},
				],
			},
			{
				value      : CMD.OUTPUT,
				posicional : '[name]',
				desc       : 'Show or switch the default audio output device',
				examples   : [
					{
						value : '$0 output',
						desc  : 'Show the current output device',
					},
					{
						value : '$0 output "External Headphones"',
						desc  : 'Switch the output to External Headphones',
					},
				],
			},
			{
				value    : CMD.PLAY,
				desc     : 'Play or resume in Spotify or Music',
				examples : [
					{
						value : '$0 play',
						desc  : 'Resume playback',
					},
				],
			},
			{
				value    : CMD.PAUSE,
				desc     : 'Pause playback in Spotify or Music',
				examples : [
					{
						value : '$0 pause',
						desc  : 'Pause playback',
					},
				],
			},
			{
				value    : CMD.TOGGLE,
				desc     : 'Toggle play/pause in Spotify or Music',
				examples : [
					{
						value : '$0 toggle',
						desc  : 'Toggle playback',
					},
				],
			},
			{
				value    : CMD.NEXT,
				desc     : 'Skip to the next track',
				examples : [
					{
						value : '$0 next',
						desc  : 'Next track',
					},
				],
			},
			{
				value    : CMD.PREVIOUS,
				desc     : 'Go back to the previous track',
				examples : [
					{
						value : '$0 previous',
						desc  : 'Previous track',
					},
				],
			},
			{
				value    : CMD.NOW,
				desc     : 'Show the currently playing track',
				examples : [
					{
						value : '$0 now',
						desc  : 'Show current track information',
					},
					{
						value : '$0 now --json',
						desc  : 'Show current track information as JSON',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, io, getHelp,
	} ) => {

		const audio = new Audio()

		if ( argv.existsCmd( CMD.VOLUME ) ) {

			const values = argv.getCmdValues( CMD.VOLUME ) || []
			const value  = values[0]
			const result = value !== undefined
				? await audio.volume.set( parseNumber( value, 'volume' ) )
				: await audio.volume.get()

			if ( io.json ) io.data( result )
			else io.out( formatVolume( result ) )
			return

		}

		if ( argv.existsCmd( CMD.MUTE ) ) {

			const values = argv.getCmdValues( CMD.MUTE ) || []
			const value  = values[0]

			if ( value !== undefined ) {

				const result = await audio.volume.setMuted( parseMute( value ) )
				if ( io.json ) io.data( result )
				else io.out( formatVolume( result ) )
				return

			}

			const muted = await audio.volume.isMuted()
			if ( io.json ) io.data( { muted } )
			else io.out( `Muted: ${muted ? 'on' : 'off'}` )
			return

		}

		if ( argv.existsCmd( CMD.UP ) || argv.existsCmd( CMD.DOWN ) ) {

			const isUp   = argv.existsCmd( CMD.UP )
			const cmd    = isUp ? CMD.UP : CMD.DOWN
			const values = argv.getCmdValues( cmd ) || []
			const value  = values[0]
			const step   = value !== undefined ? parseNumber( value, 'step' ) : 10
			const result = isUp
				? await audio.volume.up( step )
				: await audio.volume.down( step )

			if ( io.json ) io.data( result )
			else io.out( formatVolume( result ) )
			return

		}

		if ( argv.existsCmd( CMD.STATUS ) ) {

			const result = await audio.status()
			if ( io.json ) io.data( result )
			else io.out( formatStatus( result ) )
			return

		}

		if ( argv.existsCmd( CMD.DEVICES ) ) {

			const result = await audio.devices.list()
			if ( io.json ) io.data( result )
			else io.out( formatDevices( result ) )
			return

		}

		if ( argv.existsCmd( CMD.OUTPUT ) ) {

			const values = argv.getCmdValues( CMD.OUTPUT ) || []
			const name   = values.join( ' ' ).trim()

			if ( name ) {

				const result = await audio.devices.setOutput( name )
				if ( io.json ) io.data( result )
				else io.success( `Audio output switched to ${result.device} (${result.method})` )
				return

			}

			const list    = await audio.devices.list()
			const current = list.outputs.find( device => device.defaultOutput ) || list.outputs[0] || null
			const result  = {
				defaultOutput : current?.name ?? null,
				outputs       : list.outputs,
			}

			if ( io.json ) io.data( result )
			else {

				io.out( `Default output: ${current?.name ?? 'unknown'}` )
				for ( const device of list.outputs ) io.out( formatDevice( device ) )

			}
			return

		}

		if ( argv.existsCmd( CMD.PLAY ) ) {

			const result = await audio.player.play()
			if ( io.json ) io.data( result )
			else io.success( `Play requested (${result.player})` )
			return

		}

		if ( argv.existsCmd( CMD.PAUSE ) ) {

			const result = await audio.player.pause()
			if ( io.json ) io.data( result )
			else io.success( `Pause requested (${result.player})` )
			return

		}

		if ( argv.existsCmd( CMD.TOGGLE ) ) {

			const result = await audio.player.toggle()
			if ( io.json ) io.data( result )
			else io.success( `Play/pause toggled (${result.player})` )
			return

		}

		if ( argv.existsCmd( CMD.NEXT ) ) {

			const result = await audio.player.next()
			if ( io.json ) io.data( result )
			else io.success( `Next track requested (${result.player})` )
			return

		}

		if ( argv.existsCmd( CMD.PREVIOUS ) ) {

			const result = await audio.player.previous()
			if ( io.json ) io.data( result )
			else io.success( `Previous track requested (${result.player})` )
			return

		}

		if ( argv.existsCmd( CMD.NOW ) ) {

			const result = await audio.player.now()
			if ( io.json ) io.data( result )
			else io.out( formatTrack( result ) )
			return

		}

		io.out( getHelp() )

	},
} )

export default cli

export {
	Audio,
	AudioDevices,
	cli,
	MediaPlayer,
	VolumeControl,
}

export type {
	AudioDevice,
	AudioDeviceList,
	AudioStatus,
	OutputSwitchResult,
	PlayerAction,
	PlayerActionResult,
	TrackInfo,
	VolumeSettings,
} from './core'
