# @umac-js/doctor

## 2.3.0

### Minor Changes

- [`1ce32a8`](https://github.com/angelespejo/umac/commit/1ce32a8e55e5a238acc0dd213c930e360b06d096) Thanks [@angelespejo](https://github.com/angelespejo)! - # Fix command execution semantics and add `umac doctor`

  Commands are now invoked without a shell (`execFile`) and failures are decided by exit code, not by `stderr`. This fixes `app install` with Homebrew and every other command that writes progress to `stderr`.

  - CLI errors now exit with a non-zero code.
  - AppleScript is executed through `stdin` and every interpolated value is escaped, preventing broken scripts and injection.
  - New argument parser: flag values are no longer treated as commands (`notes list --name open` now lists notes).
  - New global flags: `--json`, `--quiet`, `--yes`, `--no-color`.
  - New `@umac-js/doctor` package: checks tools, macOS permissions (Automation, Accessibility, Screen Recording, Full Disk Access) and security settings.
  - Fixed `app undev --toggle`, `run` process exit codes, `desktop add`, `terminal shell change` and paths with spaces.
  - `cache list` and `cache dns` commands.

### Patch Changes

- Updated dependencies [[`1ce32a8`](https://github.com/angelespejo/umac/commit/1ce32a8e55e5a238acc0dd213c930e360b06d096)]:
  - @umac-js/utils@2.3.0
