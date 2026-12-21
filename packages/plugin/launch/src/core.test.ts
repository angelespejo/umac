import { homedir } from 'node:os'
import { join }    from 'node:path'
import {
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const mocks = vi.hoisted( () => ( {
	run            : vi.fn(),
	readdir        : vi.fn(),
	readFile       : vi.fn(),
	runAppleScript : vi.fn(),
} ) )

vi.mock( '@umac-js/utils', async importOriginal => {

	const actual = await importOriginal<typeof import( '@umac-js/utils' )>()
	return {
		...actual,
		...mocks,
	}

} )

vi.mock( 'node:fs/promises', async importOriginal => {

	const actual = await importOriginal<typeof import( 'node:fs/promises' )>()
	return {
		...actual,
		readdir  : mocks.readdir,
		readFile : mocks.readFile,
	}

} )

const {
	Launch,
	parseLaunchctlList,
	parsePlist,
} = await import( './core' )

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

const userDir    = join( homedir(), 'Library', 'LaunchAgents' )
const agentPath  = join( userDir, 'com.example.agent.plist' )
const daemonPath = '/Library/LaunchDaemons/com.example.daemon.plist'

const agentPlist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>com.example.agent</string>
	<key>ProgramArguments</key>
	<array>
		<string>/usr/bin/env</string>
		<string>node</string>
		<string>/tmp/agent.js</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
	<key>StartInterval</key>
	<integer>300</integer>
	<key>StartCalendarInterval</key>
	<array>
		<dict>
			<key>Hour</key>
			<integer>9</integer>
			<key>Minute</key>
			<integer>30</integer>
		</dict>
	</array>
	<key>StandardOutPath</key>
	<string>/tmp/agent.out.log</string>
	<key>StandardErrorPath</key>
	<string>/tmp/agent.err.log</string>
</dict>
</plist>`

const daemonPlist = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>com.example.daemon</string>
	<key>Program</key>
	<string>/usr/local/bin/daemon</string>
	<key>RunAtLoad</key>
	<false/>
	<key>StartCalendarInterval</key>
	<dict>
		<key>Weekday</key>
		<integer>1</integer>
		<key>Hour</key>
		<integer>3</integer>
	</dict>
</dict>
</plist>`

const launchctlOutput = `PID\tStatus\tLabel
123\t0\tcom.example.agent
-\t1\tcom.example.other`

const setupUserFs = ( options: { loaded?: boolean } = {} ) => {

	mocks.readdir.mockImplementation( async ( dir: string ) => {

		if ( dir === userDir ) return [ 'com.example.agent.plist', 'not-a-plist.txt' ]
		const error = new Error( 'ENOENT' ) as NodeJS.ErrnoException
		error.code  = 'ENOENT'
		throw error

	} )
	mocks.readFile.mockImplementation( async ( path: string ) => {

		if ( path === agentPath ) return agentPlist
		throw new Error( `unexpected read ${path}` )

	} )
	mocks.run.mockImplementation( async ( _bin: string, args: string[] = [] ) => {

		if ( args[0] === 'list' ) return ok( options.loaded === false ? 'PID\tStatus\tLabel' : launchctlOutput )
		return ok( '' )

	} )

}

beforeEach( () => {

	mocks.run.mockReset()
	mocks.readdir.mockReset()
	mocks.readFile.mockReset()
	mocks.runAppleScript.mockReset()

} )

describe( 'parseLaunchctlList', () => {

	it( 'parses pid, status and labels', () => {

		const result = parseLaunchctlList( launchctlOutput )

		expect( result.get( 'com.example.agent' ) ).toEqual( {
			pid          : 123,
			lastExitCode : 0,
		} )
		expect( result.get( 'com.example.other' ) ).toEqual( {
			pid          : null,
			lastExitCode : 1,
		} )

	} )

} )

describe( 'parsePlist', () => {

	it( 'parses label, arguments, schedules and logs', () => {

		const agent = parsePlist( agentPlist, agentPath, 'user', parseLaunchctlList( launchctlOutput ) )

		expect( agent ).toMatchObject( {
			label            : 'com.example.agent',
			path             : agentPath,
			scope            : 'user',
			programArguments : [
				'/usr/bin/env',
				'node',
				'/tmp/agent.js',
			],
			runAtLoad             : true,
			startInterval         : 300,
			startCalendarInterval : [
				{
					Hour   : 9,
					Minute : 30,
				},
			],
			standardOutPath   : '/tmp/agent.out.log',
			standardErrorPath : '/tmp/agent.err.log',
			loaded            : true,
			pid               : 123,
			lastExitCode      : 0,
		} )

	} )

	it( 'parses single calendar interval dict and Program fallback', () => {

		const agent = parsePlist( daemonPlist, daemonPath, 'system' )

		expect( agent.label ).toBe( 'com.example.daemon' )
		expect( agent.programArguments ).toEqual( [ '/usr/local/bin/daemon' ] )
		expect( agent.runAtLoad ).toBe( false )
		expect( agent.startCalendarInterval ).toEqual( {
			Weekday : 1,
			Hour    : 3,
		} )
		expect( agent.loaded ).toBe( false )

	} )

	it( 'falls back to the file name when Label is missing', () => {

		const agent = parsePlist( '<plist><dict></dict></plist>', '/tmp/com.fallback.plist' )

		expect( agent.label ).toBe( 'com.fallback' )
		expect( agent.programArguments ).toEqual( [] )

	} )

} )

describe( 'Launch', () => {

	it( 'lists user agents combined with launchctl status', async () => {

		setupUserFs()

		const result = await new Launch().list( 'user' )

		expect( result ).toHaveLength( 1 )
		expect( result[0] ).toMatchObject( {
			label  : 'com.example.agent',
			loaded : true,
			pid    : 123,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'launchctl', [ 'list' ] )
		expect( mocks.readdir ).toHaveBeenCalledWith( userDir )

	} )

	it( 'validates scope', async () => {

		await expect( new Launch().list( 'bad' as never ) ).rejects.toThrow( 'Invalid scope' )
		expect( mocks.run ).not.toHaveBeenCalled()

	} )

	it( 'returns info and status for a label', async () => {

		setupUserFs()

		const launch = new Launch()
		const info   = await launch.info( 'com.example.agent' )
		expect( info.label ).toBe( 'com.example.agent' )
		expect( info.path ).toBe( agentPath )

		const status = await launch.status( 'com.example.agent' )
		expect( status ).toEqual( {
			label        : 'com.example.agent',
			path         : agentPath,
			loaded       : true,
			pid          : 123,
			lastExitCode : 0,
		} )

	} )

	it( 'returns status for a loaded label without a plist', async () => {

		mocks.run.mockResolvedValue( ok( launchctlOutput ) )
		mocks.readdir.mockResolvedValue( [] )

		const status = await new Launch().status( 'com.example.other' )

		expect( status ).toEqual( {
			label        : 'com.example.other',
			path         : null,
			loaded       : true,
			pid          : null,
			lastExitCode : 1,
		} )

	} )

	it( 'throws for unknown jobs', async () => {

		setupUserFs()
		await expect( new Launch().info( 'com.missing' ) ).rejects.toThrow( 'not found' )

	} )

	it( 'loads a user agent with launchctl bootstrap', async () => {

		setupUserFs()

		const result = await new Launch().load( 'com.example.agent' )
		const uid    = typeof process.getuid === 'function' ? process.getuid() : 0

		expect( result ).toMatchObject( {
			label        : 'com.example.agent',
			action       : 'load',
			domain       : `gui/${uid}`,
			requiresSudo : false,
			fallback     : false,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'launchctl', [
			'bootstrap',
			`gui/${uid}`,
			agentPath,
		] )

	} )

	it( 'falls back to launchctl load -w when bootstrap fails', async () => {

		setupUserFs()
		mocks.run.mockImplementation( async ( _bin: string, args: string[] = [] ) => {

			if ( args[0] === 'list' ) return ok( launchctlOutput )
			if ( args[0] === 'bootstrap' ) return fail( 'Bootstrap failed' )
			if ( args[0] === 'load' ) return ok( '' )
			return fail( 'unexpected' )

		} )

		const result = await new Launch().load( 'com.example.agent' )

		expect( result.fallback ).toBe( true )
		expect( mocks.run ).toHaveBeenCalledWith( 'launchctl', [
			'load',
			'-w',
			agentPath,
		] )

	} )

	it( 'throws a clear error when both load methods fail', async () => {

		setupUserFs()
		mocks.run.mockImplementation( async ( _bin: string, args: string[] = [] ) => {

			if ( args[0] === 'list' ) return ok( launchctlOutput )
			return fail( 'not permitted' )

		} )

		await expect( new Launch().load( 'com.example.agent' ) ).rejects.toThrow( 'Could not load com.example.agent' )

	} )

	it( 'unloads, starts and stops jobs with launchctl commands', async () => {

		setupUserFs()
		const launch = new Launch()
		const uid    = typeof process.getuid === 'function' ? process.getuid() : 0
		const target = `gui/${uid}/com.example.agent`

		const unloaded = await launch.unload( 'com.example.agent' )
		expect( unloaded.action ).toBe( 'unload' )
		expect( mocks.run ).toHaveBeenCalledWith( 'launchctl', [ 'bootout', target ] )

		await launch.start( 'com.example.agent' )
		expect( mocks.run ).toHaveBeenCalledWith( 'launchctl', [
			'kickstart',
			'-k',
			target,
		] )

		await launch.stop( 'com.example.agent' )
		expect( mocks.run ).toHaveBeenCalledWith( 'launchctl', [
			'kill',
			'SIGTERM',
			target,
		] )

	} )

	it( 'uses sudo and the system domain for LaunchDaemons', async () => {

		mocks.run.mockImplementation( async ( bin: string, args: string[] = [] ) => {

			if ( bin === 'launchctl' && args[0] === 'list' ) return ok( '' )
			return ok( '' )

		} )
		mocks.readdir.mockImplementation( async ( dir: string ) => {

			if ( dir === '/Library/LaunchDaemons' ) return [ 'com.example.daemon.plist' ]
			if ( dir === userDir || dir === '/Library/LaunchAgents' ) return []
			const error = new Error( 'ENOENT' ) as NodeJS.ErrnoException
			error.code  = 'ENOENT'
			throw error

		} )
		mocks.readFile.mockImplementation( async ( path: string ) => {

			if ( path === daemonPath ) return daemonPlist
			throw new Error( `unexpected read ${path}` )

		} )

		const launch = new Launch()
		const result = await launch.load( daemonPath )

		expect( result ).toMatchObject( {
			label        : 'com.example.daemon',
			domain       : 'system',
			requiresSudo : true,
		} )
		expect( mocks.run ).toHaveBeenCalledWith( 'sudo', [
			'launchctl',
			'bootstrap',
			'system',
			daemonPath,
		] )

		await launch.start( 'com.example.daemon' )
		expect( mocks.run ).toHaveBeenCalledWith( 'sudo', [
			'launchctl',
			'kickstart',
			'-k',
			'system/com.example.daemon',
		] )

	} )

	it( 'reads configured logs and handles missing log files', async () => {

		setupUserFs()
		mocks.readFile.mockImplementation( async ( path: string ) => {

			if ( path === agentPath ) return agentPlist
			if ( path === '/tmp/agent.out.log' ) return 'line 1\nline 2\nline 3\n'
			const error = new Error( 'ENOENT' ) as NodeJS.ErrnoException
			error.code  = 'ENOENT'
			throw error

		} )

		const logs = await new Launch().logs( 'com.example.agent', 2 )

		expect( logs.stdout ).toEqual( {
			path   : '/tmp/agent.out.log',
			exists : true,
			lines  : [ 'line 2', 'line 3' ],
		} )
		expect( logs.stderr ).toEqual( {
			path   : '/tmp/agent.err.log',
			exists : false,
			lines  : [],
		} )

		await expect( new Launch().logs( 'com.example.agent', 0 ) ).rejects.toThrow( 'positive integer' )

	} )

} )
