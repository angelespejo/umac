---
title: Library reference
description: API overview for @umac-js/utils.
order: 2
---

# @umac-js/utils library

```ts
import {
	Argv,
	UmacCommand,
	run,
	runJXA,
	runAppleScript,
	createIO,
	infoStyle,
} from '@umac-js/utils'
```

## Command framework

- `UmacCommand`: wraps a command with name, description, help options, global flags (`--json`, `--quiet`, `--yes`, `--no-color`, `--debug`) and error handling.
- `Argv`: parses raw CLI arguments into positionals and flags.

```ts
import { Argv, GLOBAL_BOOLEAN_FLAGS, UmacCommand } from '@umac-js/utils'

const cli = new UmacCommand( {
	name        : 'my-tool',
	description : 'My macOS tool',
	version     : '1.0.0',
	helpOpts    : {
		cmds : [ {
			value : 'hello',
			desc  : 'Say hello',
		} ],
	},
	fn : async ( { argv, io } ) => {

		const args = new Argv( argv.args, GLOBAL_BOOLEAN_FLAGS )
		if ( io.json ) io.data( { hello: true } )
		else io.success( 'Hello!' )

	},
} )

await cli.run()
```

## Process execution

- `run( bin, args, options? )`: runs a binary without a shell and returns `{ code, stdout, stderr, failed }`.
- `runOk( bin, args, options? )`: same as `run` but throws on non-zero exit codes.
- `sh( cmd, options? )` / `shOk( cmd, options? )`: runs through `/bin/sh -c`.
- `runInteractive( bin, args )`: inherits stdio for interactive tools such as `sudo`.
- `commandExists( bin )`: checks whether a binary is available in `PATH`.

```ts
import { run, runOk } from '@umac-js/utils'

const result = await run( 'sw_vers', [ '-productVersion' ] )
console.log( result.stdout.trim() )

const listing = await runOk( 'ls', [ '-la' ] )
```

## Apple automation

- `runJXA( fn, ...args )` / `runJXACode( code )`: execute JavaScript for Automation via `osascript -l JavaScript`.
- `runAppleScript( script )` / `runOsaScript( script )`: execute AppleScript.

```ts
import { runJXA } from '@umac-js/utils'

const version = await runJXA( () => {

	return $.NSProcessInfo.processInfo.operatingSystemVersionString.js

} )
```

## Filesystem & system

- Path helpers: `validateHomeDir`, `getHomeDir`, `getDirName`, `getBaseName`, `getExtName`, `joinPath`, `arePathsEqual`, `isPath`.
- File helpers: `existsFile`, `existsPath`, `isDirectory`, `ensureDir`, `readFile`, `writeFile`, `removeDir`, `removeFile`, `copyFile`.
- System helpers: `getPlatform`, `getArch`, `getTempDir`, `PATH`, `formatBytes`, `getStringType`.

## Output & styling

- `createIO( { json, quiet, yes } )` returns `data`, `out`, `log`, `success`, `warn`, `error` and `confirm`.
- Styles: `bold`, `dim`, `underline`, `color`, `infoStyle`, `successStyle`, `warnStyle`, `errorStyle`, `liStyle`, `helpStyle`.

```ts
import { createIO, infoStyle } from '@umac-js/utils'

const io = createIO( { json: false } )
io.out( infoStyle( [ 'Status:', 'ready' ] ) )
```

## Related

- [Utils overview](/utils/)
- [Contributing](/guide/contributing)
