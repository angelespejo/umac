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

const {
	Monitor,
	parseHumanBytes,
	parseIostat,
	parseMemoryPressure,
	parseNetstat,
	parseProcessList,
	parseSwapUsage,
	parseTopHeader,
	parseVmStat,
	withNetworkRates,
} = await import( './monitor' )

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

const TOP_OUTPUT = `Processes: 780 total, 3 running, 777 sleeping, 3835 threads
2026/12/16 04:43:55
Load Avg: 1.82, 5.11, 6.60
CPU usage: 5.58% user, 16.50% sys, 77.91% idle
SharedLibs: 591M resident, 128M data, 103M linkedit.
MemRegions: 595880 total, 4035M resident, 251M private, 1669M shared.
PhysMem: 14G used (1840M wired, 4472M compressor), 1106M unused.
VM: 401T vsize, 57G framework vsize, 65141(0) swapins, 94716(0) swapouts.
Networks: packets: 120391322/22G in, 119724939/23G out.
Disks: 10449614/282G read, 9994115/168G written.`

const VM_STAT_OUTPUT = `Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages free:                                    67558.
Pages active:                                 269004.
Pages inactive:                               267041.
Pages speculative:                              3489.
Pages throttled:                                   0.
Pages wired down:                             117760.
Pages purgeable:                               14577.
"Translation faults":                      581403119.
Pages copy-on-write:                        15986744.
Pages zero filled:                         624236842.
Pages reactivated:                           33791505.
Pages purged:                                 7937867.
File-backed pages:                            161900.
Anonymous pages:                              377634.
Pages stored in compressor:                   597340.
Pages occupied by compressor:                 286221.
Decompressions:                             20589501.
Compressions:                                28551883.
Pageins:                                    20359532.
Pageouts:                                      64871.`

const MEMORY_PRESSURE_OUTPUT = `Swapins: 65141
Swapouts: 94716

System-wide memory free percentage: 59%
`

const SWAP_OUTPUT = 'vm.swapusage: total = 1024.00M  used = 96.06M  free = 927.94M  (encrypted)'

const PS_OUTPUT = `16623 59657  60.3  1.8 307344 2002810880 S       01:24:36 /Applications/Visual Studio Code.app/Contents/Frameworks/Code Helper (Renderer).app/Contents/MacOS/Code Helper (Renderer)
  414     1  18.4  0.5  83648 490046000 Ss   09-01:06:41 /System/Library/PrivateFrameworks/SkyLight.framework/Resources/WindowServer
52017     1  11.5  2.7 457024 540674000 S    01-09:51:45 /Applications/Brave Browser.app/Contents/MacOS/Brave Browser
15927 59766   4.3  2.1 351952 499176384 S+           01:37:58 opencode`

const NETSTAT_OUTPUT = `Name       Mtu   Network       Address            Ipkts Ierrs     Ibytes    Opkts Oerrs     Obytes  Coll
lo0        16384 <Link#1>                      104662966     0 9002373959 104662966     0 9002373959     0
en0        1500  <Link#11>   02:00:00:00:00:00 15716283     0 14606341182 15064175     0 16092003368     0
en0        1500  192.168.1     192.168.1.143   15716283     - 14606341182 15064175     - 16092003368     -
utun0      1380  <Link#15>                            0     0          0      179     0        34048     0`

const IOSTAT_OUTPUT = `              disk0 
    KB/t  tps  MB/s 
   23.08   26  0.59 
    8.00    2  0.02`

const SYSCTL_RESPONSES: Record<string, string> = {
	'hw.memsize'    : '17179869184',
	'vm.swapusage'  : SWAP_OUTPUT,
	'kern.boottime' : '{ sec = 1717986918, usec = 0 } Wed Jun  9 10:00:00 2024',
}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

		if ( bin === 'top' ) return ok( TOP_OUTPUT )
		if ( bin === 'vm_stat' ) return ok( VM_STAT_OUTPUT )
		if ( bin === 'memory_pressure' ) return ok( MEMORY_PRESSURE_OUTPUT )
		if ( bin === 'ps' ) return ok( PS_OUTPUT )
		if ( bin === 'netstat' ) return ok( NETSTAT_OUTPUT )
		if ( bin === 'iostat' ) return ok( IOSTAT_OUTPUT )
		if ( bin === 'sysctl' ) {

			const key = args[args.length - 1]
			if ( key && SYSCTL_RESPONSES[key] ) return ok( SYSCTL_RESPONSES[key] )
			return fail( `unknown sysctl key ${key}` )

		}
		return fail( `unexpected command: ${bin} ${args.join( ' ' )}` )

	} )

} )

describe( 'parsers', () => {

	it( 'parses human-readable byte sizes', () => {

		expect( parseHumanBytes( '14G' ) ).toBe( 14 * 1024 ** 3 )
		expect( parseHumanBytes( '1840M' ) ).toBe( 1840 * 1024 ** 2 )
		expect( parseHumanBytes( '96.06M' ) ).toBe( Math.round( 96.06 * 1024 ** 2 ) )
		expect( parseHumanBytes( 'oops' ) ).toBeNull()

	} )

	it( 'parses top header values', () => {

		const top = parseTopHeader( TOP_OUTPUT )

		expect( top.cpu ).toEqual( {
			user   : 5.58,
			system : 16.5,
			idle   : 77.91,
			usage  : 22.09,
		} )
		expect( top.loadAverage ).toEqual( {
			one     : 1.82,
			five    : 5.11,
			fifteen : 6.6,
		} )
		expect( top.processCounts ).toEqual( {
			total    : 780,
			running  : 3,
			sleeping : 777,
			threads  : 3835,
		} )
		expect( top.disk.readOps ).toBe( 10449614 )
		expect( top.disk.writeBytes ).toBe( 168 * 1024 ** 3 )

	} )

	it( 'parses vm_stat and memory_pressure', () => {

		const vm = parseVmStat( VM_STAT_OUTPUT )
		expect( vm.pageSize ).toBe( 16384 )
		expect( vm.pages.free ).toBe( 67558 )
		expect( vm.pages.wired ).toBe( 117760 )
		expect( vm.pages.compressor ).toBe( 286221 )

		const pressure = parseMemoryPressure( MEMORY_PRESSURE_OUTPUT )
		expect( pressure ).toMatchObject( {
			freePercent : 59,
			level       : 'normal',
			swapins     : 65141,
			swapouts    : 94716,
		} )

	} )

	it( 'parses swap usage', () => {

		const swap = parseSwapUsage( SWAP_OUTPUT )
		expect( swap.encrypted ).toBe( true )
		expect( swap.usedBytes ).toBe( Math.round( 96.06 * 1024 ** 2 ) )
		expect( swap.totalBytes ).toBe( 1024 * 1024 ** 2 )
		expect( swap.usedPercent ).toBeCloseTo( 9.4, 1 )

	} )

	it( 'parses processes', () => {

		const processes = parseProcessList( PS_OUTPUT )
		expect( processes ).toHaveLength( 4 )
		expect( processes[0] ).toMatchObject( {
			pid        : 16623,
			ppid       : 59657,
			cpuPercent : 60.3,
			memPercent : 1.8,
			rssBytes   : 307344 * 1024,
			state      : 'S',
			elapsed    : '01:24:36',
			name       : 'Code Helper (Renderer)',
		} )

	} )

	it( 'parses netstat link rows and ignores loopback', () => {

		const network = parseNetstat( NETSTAT_OUTPUT )
		expect( network.interfaces.map( item => item.name ) ).toEqual( [ 'en0', 'utun0' ] )
		expect( network.totalBytesIn ).toBe( 14606341182 )
		expect( network.totalBytesOut ).toBe( 16092003368 + 34048 )
		expect( network.interfaces[0].packetsIn ).toBe( 15716283 )

	} )

	it( 'calculates network rates between samples', () => {

		const first  = parseNetstat( NETSTAT_OUTPUT )
		const second = parseNetstat( NETSTAT_OUTPUT.replace( '15716283     0 14606341182 15064175     0 16092003368', '16716283     0 15606341182 15065175     0 17092003368' ) )
		const rates  = withNetworkRates( first, second, 2 )
		const en0    = rates.interfaces.find( item => item.name === 'en0' )

		expect( en0?.rateIn ).toBe( 500_000_000 )
		expect( en0?.rateOut ).toBe( 500_000_000 )
		expect( rates.totalRateIn ).toBe( 500_000_000 )

	} )

	it( 'parses iostat and keeps the latest sample', () => {

		const devices = parseIostat( IOSTAT_OUTPUT )
		expect( devices ).toEqual( [
			{
				device             : 'disk0',
				kbPerTransfer      : 8,
				transfersPerSecond : 2,
				megabytesPerSecond : 0.02,
			},
		] )

	} )

} )

describe( 'Monitor', () => {

	it( 'returns memory information', async () => {

		const memory = await new Monitor().memory()

		expect( memory.totalBytes ).toBe( 17179869184 )
		expect( memory.usedBytes ).toBe( 14 * 1024 ** 3 )
		expect( memory.pressure.level ).toBe( 'normal' )
		expect( memory.pages.active ).toBe( 269004 )
		expect( mocks.run ).toHaveBeenCalledWith( 'vm_stat', [], expect.objectContaining( { env: expect.objectContaining( { LC_ALL: 'C' } ) } ) )

	} )

	it( 'returns swap information', async () => {

		const swap = await new Monitor().swap()
		expect( swap.encrypted ).toBe( true )

	} )

	it( 'sorts and filters processes', async () => {

		const monitor = new Monitor()
		const byMem   = await monitor.processes( {
			sort  : 'mem',
			limit : 2,
		} )
		const brave   = await monitor.processes( { filter: 'brave' } )

		expect( byMem.map( proc => proc.name ) ).toEqual( [ 'Brave Browser', 'opencode' ] )
		expect( brave ).toHaveLength( 1 )
		expect( brave[0].pid ).toBe( 52017 )

	} )

	it( 'validates process options', async () => {

		const monitor = new Monitor()
		await expect( monitor.processes( { sort: 'nope' as never } ) ).rejects.toThrow( 'Invalid sort option' )
		await expect( monitor.processes( { limit: 0 } ) ).rejects.toThrow( 'positive integer' )

	} )

	it( 'returns disk activity', async () => {

		const disk = await new Monitor().disk()
		expect( disk.readOps ).toBe( 10449614 )
		expect( disk.devices ).toHaveLength( 1 )
		expect( disk.devices[0].device ).toBe( 'disk0' )

	} )

	it( 'returns network activity with optional rates', async () => {

		const monitor = new Monitor()
		const network = await monitor.network()
		const next    = await monitor.network( network, 2 )

		expect( network.interfaces ).toHaveLength( 2 )
		expect( next.totalRateIn ).toBe( 0 )

	} )

	it( 'returns a complete snapshot', async () => {

		const snapshot = await new Monitor().snapshot( {
			limit  : 2,
			sort   : 'cpu',
			filter : 'opencode',
		} )

		expect( snapshot ).toMatchObject( {
			cpu : {
				user   : 5.58,
				system : 16.5,
				idle   : 77.91,
			},
			loadAverage : {
				one     : 1.82,
				five    : 5.11,
				fifteen : 6.6,
			},
			processCounts : {
				total    : 780,
				running  : 3,
				sleeping : 777,
				threads  : 3835,
			},
		} )
		expect( snapshot.memory.pressure.freePercent ).toBe( 59 )
		expect( snapshot.swap.encrypted ).toBe( true )
		expect( snapshot.disk.devices[0].device ).toBe( 'disk0' )
		expect( snapshot.network.interfaces[0].name ).toBe( 'en0' )
		expect( snapshot.processes ).toHaveLength( 1 )
		expect( snapshot.processes[0].command ).toBe( 'opencode' )
		expect( snapshot.uptimeSeconds ).toBeGreaterThanOrEqual( 0 )

	} )

	it( 'surfaces command errors', async () => {

		mocks.run.mockResolvedValue( fail( 'command failed' ) )
		await expect( new Monitor().memory() ).rejects.toThrow( 'command failed' )

	} )

} )
