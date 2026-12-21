import {
	infoStyle,
	successStyle,
	UmacCommand,
} from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import { Terminal } from './core'

export const CMD = {
	SHELL         : 'shell',
	OPEN          : 'open',
	SHELL_LIST    : 'list',
	SHELL_CHANGE  : 'change',
	SHELL_CURRENT : 'current',
	PROFILES      : 'profiles',
	RUN           : 'run',
	SPLIT         : 'split',
} as const

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			{
				value : CMD.OPEN,
				desc  : 'Open Terminal app',
				meta  : { readOnly: true },
			},
			{
				value : CMD.SHELL,
				desc  : 'Shell functions',
				cmds  : [
					{
						value : CMD.SHELL_LIST,
						desc  : 'List all shells',
					},
					{
						value : CMD.SHELL_CHANGE,
						desc  : 'Change to another shell',
					},
					{
						value : CMD.SHELL_CURRENT,
						desc  : 'Set current shell',
					},
				],
			},
			{
				value : CMD.PROFILES,
				desc  : 'List Terminal profiles',
				meta  : { readOnly: true },
			},
			{
				value      : CMD.RUN,
				posicional : 'command',
				desc       : 'Run a command in a new Terminal window or tab',
				flags      : [
					{
						value : '--tab',
						desc  : 'Open the command in a new tab instead of a new window',
					},
					{
						value : '--window',
						desc  : 'Open the command in a new window (default)',
					},
					{
						value : '--profile <name>',
						desc  : 'Terminal profile to use',
					},
				],
				examples : [
					{
						value : '$0 run "echo hello" --window',
						desc  : 'Run a command in a new Terminal window',
					},
					{
						value : '$0 run "npm test" --tab --profile Pro',
						desc  : 'Run a command in a new tab with a profile',
					},
				],
			},
			{
				value : CMD.SPLIT,
				desc  : 'Split the current Terminal pane',
				flags : [
					{
						value : '--command <command>',
						desc  : 'Command to run in the new split pane',
					},
				],
			},
		],
	},
	fn : async ( {
		argv, getHelp, io,
	} ) => {

		const term = new Terminal()

		if ( argv.existsCmd( CMD.SHELL ) ) {

			if ( argv.existsCmd( CMD.SHELL_CHANGE ) ) {

				const shell = await term.changeShell()
				if ( io.json ) io.data( { shell } )
				else console.log( successStyle( [ 'Terminal shell', 'Changed to ' + shell ] ) )

			}
			else if ( argv.existsCmd( CMD.SHELL_CURRENT ) ) {

				const shell = await term.getCurrentShell()
				if ( io.json ) io.data( { shell } )
				else console.log( infoStyle( [ 'Terminal shell', shell ] ) )

			}
			else if ( argv.existsCmd( CMD.SHELL_LIST ) ) {

				const shells = await term.getShellList()
				if ( io.json ) io.data( { shells } )
				else {

					console.log( infoStyle( [ 'Available shells:', '\n' ] ) )
					shells.forEach( v => console.log( v ) )

				}

			}
			else console.log( getHelp() )

		}
		else if ( argv.existsCmd( CMD.OPEN ) ) {

			await term.open()
			if ( io.json ) io.data( { opened: true } )
			else console.log( successStyle( [ 'Terminal app', 'Successfully opened!' ] ) )

		}
		else if ( argv.existsCmd( CMD.PROFILES ) ) {

			const profiles = await term.getProfiles()
			if ( io.json ) io.data( {
				profiles,
				default : profiles[0] ?? null,
			} )
			else {

				io.log( infoStyle( [ 'Terminal profiles:', profiles.length ? profiles.join( ', ' ) : '(none found)' ] ) )

			}

		}
		else if ( argv.existsCmd( CMD.RUN ) ) {

			const command = argv.getPositionalAfter( CMD.RUN )
			if ( !command ) throw new Error( 'Please specify a command. Example: terminal run "echo hello" --window' )
			const tab     = argv.existsFlag( 'tab' )
			const profile = argv.value( 'profile' ) ?? argv.value( 'p' )
			await term.runCommand( command, {
				mode : tab ? 'tab' : 'window',
				profile,
			} )
			if ( io.json ) io.data( {
				command,
				mode    : tab ? 'tab' : 'window',
				profile : profile ?? null,
			} )
			else io.success( `Command sent to Terminal (${tab ? 'new tab' : 'new window'})` )

		}
		else if ( argv.existsCmd( CMD.SPLIT ) ) {

			const command = argv.value( 'command' )
			await term.splitPane( { command } )
			if ( io.json ) io.data( {
				split   : true,
				command : command ?? null,
			} )
			else io.success( 'Terminal pane split' )

		}

	},
} )

export default cli
export {
	cli,
	Terminal,
}
