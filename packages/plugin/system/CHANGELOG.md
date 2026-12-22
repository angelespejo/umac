# @umac-js/system

## 3.3.2

### Patch Changes

- Fix nested command help examples inheriting the plugin command prefix (for example `umac network port ...`).

- Updated dependencies []:
  - @umac-js/utils@3.3.2

## 3.3.1

### Patch Changes

- Restore the release workflow to a macOS ARM64 runner so binarium builds both arm64 and x64 binaries; add a workflow regression test and AGENTS release rules.

- Updated dependencies []:
  - @umac-js/utils@3.3.1

## 3.3.0

### Minor Changes

- Add new plugins (audio, bluetooth, calendar, defaults, files, fonts, launch, network, print, reminders, speech, video, window), expand existing plugins (display, image, finder, interacting, appearance, system, terminal, notes, messages, pdf) and add schema, completions, piping and MCP support.

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@3.3.0

## 3.2.1

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@3.2.1

## 3.2.0

### Minor Changes

- [`e73c148`](https://github.com/angelespejo/umac/commit/e73c148e774955dde38e65c7d93809bc2eb4648c) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add system monitor utilities

  - New `umac system monitor` command with a one-shot snapshot or live terminal dashboard (`--watch`, `--interval`, `--rows`, `--sort`, `--filter`, `--json`) showing CPU, memory, swap, disk I/O, network traffic and processes like macOS Activity Monitor.
  - New `umac system memory` command with RAM breakdown, swap usage, memory pressure level and VM page counters.
  - New `umac system processes` command sorted by CPU, memory, PID or name with filtering and limits.
  - New typed `Monitor` library API (`snapshot`, `memory`, `swap`, `processes`, `disk`, `network`) exported from `@umac-js/system` and exposed as `System.monitor`.
  - Uses only built-in macOS tools (`top`, `vm_stat`, `memory_pressure`, `sysctl`, `ps`, `iostat`, `netstat`), with no `sudo` or third-party dependencies.
  - Documentation and generated README updated for the new commands and API.

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@3.2.0

## 3.1.1

### Patch Changes

- [`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0) Thanks [@angelespejo](https://github.com/angelespejo)! - # Patch release

  Synchronize all packages at the next patch version and include internal tooling script updates.

- Updated dependencies [[`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0)]:
  - @umac-js/utils@3.1.1

## 3.1.0

### Minor Changes

- [#4](https://github.com/angelespejo/umac/pull/4) [`7d9b60d`](https://github.com/angelespejo/umac/commit/7d9b60d1ee0773b56efc0a1a761a2e6efdda6aee) Thanks [@angelespejo](https://github.com/angelespejo)! - # Harden dependencies, audit installs and synchronize package versions

  - Pin every dependency and override to an exact version and enforce it in `pnpm test`.
  - Run `pnpm audit --audit-level=high` before development installs and in CI.
  - Update direct dependencies and transitive overrides, reaching zero known vulnerabilities.
  - Replace `@jxa/run` with a local implementation based on the shared `run` helper.
  - Configure changesets `fixed` group so all workspace packages always share the same version.
  - Prepare GitHub Actions for npm Trusted Publishing (OIDC).

### Patch Changes

- Updated dependencies [[`7d9b60d`](https://github.com/angelespejo/umac/commit/7d9b60d1ee0773b56efc0a1a761a2e6efdda6aee)]:
  - @umac-js/utils@3.1.0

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
