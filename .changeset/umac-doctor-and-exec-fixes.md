---
'umac': minor
'@umac-js/utils': minor
'@umac-js/app': minor
'@umac-js/appearance': minor
'@umac-js/cache': minor
'@umac-js/desktop': minor
'@umac-js/disk': minor
'@umac-js/doctor': minor
'@umac-js/finder': minor
'@umac-js/interacting': minor
'@umac-js/messages': minor
'@umac-js/notes': minor
'@umac-js/open': minor
'@umac-js/run': minor
'@umac-js/shortcuts': minor
'@umac-js/spotlight': minor
'@umac-js/system': minor
'@umac-js/terminal': minor
'@umac-js/workflow': minor
---

# Fix command execution semantics and add `umac doctor`

Commands are now invoked without a shell (`execFile`) and failures are decided by exit code, not by `stderr`. This fixes `app install` with Homebrew and every other command that writes progress to `stderr`.

- CLI errors now exit with a non-zero code.
- AppleScript is executed through `stdin` and every interpolated value is escaped, preventing broken scripts and injection.
- New argument parser: flag values are no longer treated as commands (`notes list --name open` now lists notes).
- New global flags: `--json`, `--quiet`, `--yes`, `--no-color`.
- New `@umac-js/doctor` package: checks tools, macOS permissions (Automation, Accessibility, Screen Recording, Full Disk Access) and security settings.
- Fixed `app undev --toggle`, `run` process exit codes, `desktop add`, `terminal shell change` and paths with spaces.
- `cache list` and `cache dns` commands.
