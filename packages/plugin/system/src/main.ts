import { UmacCommand } from '@umac-js/utils'

import {
	BIN_NAME,
	description,
	HELP_URL,
	version,
} from './const'
import {
	cliHardware,
	cliReboot,
	cliShutdown,
	cliUpdate,
	cliVersion,
	CMD as CoreCMD,
} from './core/core.cli'
import {
	cliKeepAwake,
	cliUptime,
} from './core/extra.cli'
import { cliInfo } from './core/info.cli'
import {
	cliMemory,
	cliMonitor,
	cliProcesses,
} from './core/monitor.cli'
import { cliPower } from './core/power.cli'
import {
	cliSleep,
	cliSleepNow,
} from './core/sleep.cli'
import { cliTemperature } from './core/temperature.cli'

export * from './core'

const cli = new UmacCommand( {
	description,
	version,
	name     : BIN_NAME,
	helpURL  : HELP_URL,
	helpOpts : {
		cmds : [
			cliReboot.cmd,
			cliShutdown.cmd,
			cliUpdate.cmd,
			cliVersion.cmd,
			cliSleepNow.cmd,
			cliSleep.cmd,
			cliInfo.cmd,
			cliMonitor.cmd,
			cliMemory.cmd,
			cliProcesses.cmd,
			cliPower.cmd,
			cliTemperature.cmd,
			cliHardware.cmd,
			cliUptime.cmd,
			cliKeepAwake.cmd,
		],
	},
	fn : async data => {

		const {
			argv, getHelp,
		} = data

		if ( CoreCMD.REBOOT.some( v => argv.existsCmd( v ) ) )
			await cliReboot.fn( data )
		else if ( CoreCMD.SHUTDOWN.some( v => argv.existsCmd( v ) ) )
			await cliShutdown.fn( data )
		else if ( CoreCMD.UPDATE.some( v => argv.existsCmd( v ) ) )
			await cliUpdate.fn( data )
		else if ( CoreCMD.VERSION.some( v => argv.existsCmd( v ) ) )
			await cliVersion.fn( data )
		else if ( argv.existsCmd( cliSleepNow.cmd.value ) )
			await cliSleepNow.fn( data )
		else if ( argv.existsCmd( cliSleep.cmd.value ) )
			await cliSleep.fn( data )
		else if ( argv.existsCmd( cliInfo.cmd.value ) )
			await cliInfo.fn( data )
		else if ( argv.existsCmd( cliMonitor.cmd.value ) )
			await cliMonitor.fn( data )
		else if ( argv.existsCmd( cliMemory.cmd.value ) )
			await cliMemory.fn( data )
		else if ( argv.existsCmd( cliProcesses.cmd.value ) )
			await cliProcesses.fn( data )
		else if ( argv.existsCmd( cliPower.cmd.value ) )
			await cliPower.fn( data )
		else if ( argv.existsCmd( cliTemperature.cmd.value ) )
			await cliTemperature.fn( data )
		else if ( argv.existsCmd( cliHardware.cmd.value ) )
			await cliHardware.fn( data )
		else if ( argv.existsCmd( cliUptime.cmd.value ) )
			await cliUptime.fn( data )
		else if ( argv.existsCmd( cliKeepAwake.cmd.value ) )
			await cliKeepAwake.fn( data )
		else console.log( getHelp() )

	},
} )

export default cli
export {
	cli,
}
