# @umac-js/interacting

## 3.0.0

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

## 2.2.7

### Patch Changes

- Add browser default to open plugin

- Updated dependencies []:
  - @umac-js/utils@2.2.7

## 2.2.6

### Patch Changes

- Fix issues, add functions to utils plugin

- Updated dependencies []:
  - @umac-js/utils@2.2.6

## 2.2.5

### Patch Changes

- Remove console log from plugin

- Updated dependencies []:
  - @umac-js/utils@2.2.5

## 2.2.4

### Patch Changes

- fix utils and core errors

- Updated dependencies []:
  - @umac-js/utils@2.2.4

## 2.2.3

### Patch Changes

- [`1685660`](https://github.com/angelespejo/umac/commit/1685660bbbf4ed64a9c394ba788c21c19268f463) Thanks [@angelespejo](https://github.com/angelespejo)! - verify version in npm

- Updated dependencies [[`1685660`](https://github.com/angelespejo/umac/commit/1685660bbbf4ed64a9c394ba788c21c19268f463)]:
  - @umac-js/utils@2.2.3

## 2.2.2

### Patch Changes

- up docs

- Updated dependencies []:
  - @umac-js/utils@2.2.2

## 2.2.1

### Patch Changes

- add documentation

- Updated dependencies []:
  - @umac-js/utils@2.2.1

## 2.2.0

### Minor Changes

- Release version 2.2.0

## 2.1.0

### Minor Changes

- add feats: siri, keyboard, info, screen

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@2.1.0

## 2.0.9

### Patch Changes

- sleep status when is not defined return true

- Updated dependencies []:
  - @umac-js/utils@2.0.9

## 2.0.8

### Patch Changes

- add sleep and sleep-now methods

- Updated dependencies []:
  - @umac-js/utils@2.0.8

## 2.0.7

### Patch Changes

- fix binaries build

- Updated dependencies []:
  - @umac-js/utils@2.0.7

## 2.0.6

### Patch Changes

- add update notifier to umac bin

- Updated dependencies []:
  - @umac-js/utils@2.0.6

## 2.0.5

### Patch Changes

- update deps, lint code

- Updated dependencies []:
  - @umac-js/utils@2.0.5

## 2.0.4

### Patch Changes

- add license file

- Updated dependencies []:
  - @umac-js/utils@2.0.4

## 2.0.3

### Patch Changes

- fix help output

- Updated dependencies []:
  - @umac-js/utils@2.0.3

## 2.0.2

### Patch Changes

- fix dep issue

- Updated dependencies []:
  - @umac-js/utils@2.0.2

## 2.0.1

### Patch Changes

- update first js version (v2)

- Updated dependencies []:
  - @umac-js/utils@2.0.1
