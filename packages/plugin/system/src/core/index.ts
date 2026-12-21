import { Core } from './core'
import {
	KeepAwake,
	Uptime,
} from './extra'
import { Info }        from './info'
import { Monitor }     from './monitor'
import { Power }       from './power'
import { Sleep }       from './sleep'
import { Temperature } from './temperature'

export {
	Info,
	Monitor,
	Power,
	Sleep,
	Core,
	Temperature,
	Uptime,
	KeepAwake,
}
export type {
	CpuInfo,
	DiskActivityInfo,
	DiskDeviceInfo,
	LoadAverage,
	MemoryInfo,
	MemoryPages,
	MemoryPressureInfo,
	MemoryPressureLevel,
	NetworkActivityInfo,
	NetworkInterfaceInfo,
	ProcessCounts,
	ProcessInfo,
	ProcessOptions,
	ProcessSort,
	SnapshotOptions,
	SwapInfo,
	SystemSnapshot,
} from './monitor'
export class System extends Core {

	sleep       = new Sleep()
	info        = new Info()
	monitor     = new Monitor()
	power       = new Power()
	temperature = new Temperature()
	uptime      = new Uptime()
	keepAwake   = new KeepAwake()

}
