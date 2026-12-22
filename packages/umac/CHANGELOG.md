# umac

## 3.3.2

### Patch Changes

- Fix nested command help examples inheriting the plugin command prefix (for example `umac network port ...`).

- Updated dependencies []:
  - @umac-js/app@3.3.2
  - @umac-js/appearance@3.3.2
  - @umac-js/audio@3.3.2
  - @umac-js/bluetooth@3.3.2
  - @umac-js/cache@3.3.2
  - @umac-js/calendar@3.3.2
  - @umac-js/defaults@3.3.2
  - @umac-js/desktop@3.3.2
  - @umac-js/disk@3.3.2
  - @umac-js/display@3.3.2
  - @umac-js/doctor@3.3.2
  - @umac-js/files@3.3.2
  - @umac-js/finder@3.3.2
  - @umac-js/fonts@3.3.2
  - @umac-js/image@3.3.2
  - @umac-js/interacting@3.3.2
  - @umac-js/launch@3.3.2
  - @umac-js/messages@3.3.2
  - @umac-js/network@3.3.2
  - @umac-js/notes@3.3.2
  - @umac-js/open@3.3.2
  - @umac-js/pdf@3.3.2
  - @umac-js/print@3.3.2
  - @umac-js/reminders@3.3.2
  - @umac-js/run@3.3.2
  - @umac-js/shortcuts@3.3.2
  - @umac-js/speech@3.3.2
  - @umac-js/spotlight@3.3.2
  - @umac-js/system@3.3.2
  - @umac-js/terminal@3.3.2
  - @umac-js/utils@3.3.2
  - @umac-js/video@3.3.2
  - @umac-js/window@3.3.2
  - @umac-js/workflow@3.3.2

## 3.3.1

### Patch Changes

- Restore the release workflow to a macOS ARM64 runner so binarium builds both arm64 and x64 binaries; add a workflow regression test and AGENTS release rules.

- Updated dependencies []:
  - @umac-js/app@3.3.1
  - @umac-js/appearance@3.3.1
  - @umac-js/audio@3.3.1
  - @umac-js/bluetooth@3.3.1
  - @umac-js/cache@3.3.1
  - @umac-js/calendar@3.3.1
  - @umac-js/defaults@3.3.1
  - @umac-js/desktop@3.3.1
  - @umac-js/disk@3.3.1
  - @umac-js/display@3.3.1
  - @umac-js/doctor@3.3.1
  - @umac-js/files@3.3.1
  - @umac-js/finder@3.3.1
  - @umac-js/fonts@3.3.1
  - @umac-js/image@3.3.1
  - @umac-js/interacting@3.3.1
  - @umac-js/launch@3.3.1
  - @umac-js/messages@3.3.1
  - @umac-js/network@3.3.1
  - @umac-js/notes@3.3.1
  - @umac-js/open@3.3.1
  - @umac-js/pdf@3.3.1
  - @umac-js/print@3.3.1
  - @umac-js/reminders@3.3.1
  - @umac-js/run@3.3.1
  - @umac-js/shortcuts@3.3.1
  - @umac-js/speech@3.3.1
  - @umac-js/spotlight@3.3.1
  - @umac-js/system@3.3.1
  - @umac-js/terminal@3.3.1
  - @umac-js/utils@3.3.1
  - @umac-js/video@3.3.1
  - @umac-js/window@3.3.1
  - @umac-js/workflow@3.3.1

## 3.3.0

### Minor Changes

- Add new plugins (audio, bluetooth, calendar, defaults, files, fonts, launch, network, print, reminders, speech, video, window), expand existing plugins (display, image, finder, interacting, appearance, system, terminal, notes, messages, pdf) and add schema, completions, piping and MCP support.

### Patch Changes

- Updated dependencies []:
  - @umac-js/app@3.3.0
  - @umac-js/appearance@3.3.0
  - @umac-js/audio@3.3.0
  - @umac-js/bluetooth@3.3.0
  - @umac-js/cache@3.3.0
  - @umac-js/calendar@3.3.0
  - @umac-js/defaults@3.3.0
  - @umac-js/desktop@3.3.0
  - @umac-js/disk@3.3.0
  - @umac-js/display@3.3.0
  - @umac-js/doctor@3.3.0
  - @umac-js/files@3.3.0
  - @umac-js/finder@3.3.0
  - @umac-js/fonts@3.3.0
  - @umac-js/image@3.3.0
  - @umac-js/interacting@3.3.0
  - @umac-js/launch@3.3.0
  - @umac-js/messages@3.3.0
  - @umac-js/network@3.3.0
  - @umac-js/notes@3.3.0
  - @umac-js/open@3.3.0
  - @umac-js/pdf@3.3.0
  - @umac-js/print@3.3.0
  - @umac-js/reminders@3.3.0
  - @umac-js/run@3.3.0
  - @umac-js/shortcuts@3.3.0
  - @umac-js/speech@3.3.0
  - @umac-js/spotlight@3.3.0
  - @umac-js/system@3.3.0
  - @umac-js/terminal@3.3.0
  - @umac-js/utils@3.3.0
  - @umac-js/video@3.3.0
  - @umac-js/window@3.3.0
  - @umac-js/workflow@3.3.0

## 3.2.1

### Patch Changes

- [`767c1a5`](https://github.com/angelespejo/umac/commit/767c1a553934c04cef74a4fc5cea6c8ca37a4ad5) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add native PDF plugin

  - New `@umac-js/pdf` plugin (`umac pdf` and standalone `umac-pdf`) built on public Apple frameworks: PDFKit, CoreGraphics, AppKit, ImageIO and Vision, with no external dependencies.
  - Commands: `info`, `text` (with `--ocr`/`--ocr-all` Vision OCR), `search`, `outline`, `metadata`, `merge`, `split`, `extract` (render pages to PNG/JPEG), `rotate`, `from-images`, `optimize`, `watermark` (text/image, opacity, rotation, tiling), `encrypt` (passwords and granular permissions) and `decrypt`.
  - Common flags: `--password`, `--pages` (1-based inclusive ranges), `-o/--output` and `--json`. Atomic writes keep originals safe when overwriting.
  - New typed `Pdf` library API with exported options/results types.
  - Documentation pages, generated README and registration in the `umac` CLI and docs site.

- Updated dependencies [[`767c1a5`](https://github.com/angelespejo/umac/commit/767c1a553934c04cef74a4fc5cea6c8ca37a4ad5)]:
  - @umac-js/pdf@3.2.1
  - @umac-js/app@3.2.1
  - @umac-js/appearance@3.2.1
  - @umac-js/cache@3.2.1
  - @umac-js/desktop@3.2.1
  - @umac-js/disk@3.2.1
  - @umac-js/display@3.2.1
  - @umac-js/doctor@3.2.1
  - @umac-js/finder@3.2.1
  - @umac-js/image@3.2.1
  - @umac-js/interacting@3.2.1
  - @umac-js/messages@3.2.1
  - @umac-js/notes@3.2.1
  - @umac-js/open@3.2.1
  - @umac-js/run@3.2.1
  - @umac-js/shortcuts@3.2.1
  - @umac-js/spotlight@3.2.1
  - @umac-js/system@3.2.1
  - @umac-js/terminal@3.2.1
  - @umac-js/workflow@3.2.1
  - @umac-js/utils@3.2.1

## 3.2.0

### Minor Changes

- [`6f1de2f`](https://github.com/angelespejo/umac/commit/6f1de2feccb48d75e7465282c5b6e42a4c7af713) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add display plugin, documentation site and generated READMEs

  - New `@umac-js/display` plugin (`umac display`, alias `disp`) with native display brightness and keyboard backlight control (`brightness`, `keyboard`, `list`) and a typed `Display` library API.
  - New private `@umac-js/docs` package that dynamically collects `docs/` folders, builds a VitePress site at `https://umac.pigeonposse.com`, and deploys it to Cloudflare Workers from GitHub Actions on `main`.
  - Per-plugin documentation folders (`docs/index.md`, `docs/cli.md`, `docs/library.md`), workspace guide in `docs/`, core CLI and utils docs, and auto-generated CLI references from `helpOpts`.
  - Concise, user-focused generated READMEs for the root project, CLI, utils and every plugin, including Homebrew tap installation instructions. READMEs are committed and verified by `pnpm docs:check`.
  - Replaced the old Predocs README generation and updated docs workflow.

- [`e73c148`](https://github.com/angelespejo/umac/commit/e73c148e774955dde38e65c7d93809bc2eb4648c) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add system monitor utilities

  - New `umac system monitor` command with a one-shot snapshot or live terminal dashboard (`--watch`, `--interval`, `--rows`, `--sort`, `--filter`, `--json`) showing CPU, memory, swap, disk I/O, network traffic and processes like macOS Activity Monitor.
  - New `umac system memory` command with RAM breakdown, swap usage, memory pressure level and VM page counters.
  - New `umac system processes` command sorted by CPU, memory, PID or name with filtering and limits.
  - New typed `Monitor` library API (`snapshot`, `memory`, `swap`, `processes`, `disk`, `network`) exported from `@umac-js/system` and exposed as `System.monitor`.
  - Uses only built-in macOS tools (`top`, `vm_stat`, `memory_pressure`, `sysctl`, `ps`, `iostat`, `netstat`), with no `sudo` or third-party dependencies.
  - Documentation and generated README updated for the new commands and API.

### Patch Changes

- Updated dependencies [[`6f1de2f`](https://github.com/angelespejo/umac/commit/6f1de2feccb48d75e7465282c5b6e42a4c7af713), [`e73c148`](https://github.com/angelespejo/umac/commit/e73c148e774955dde38e65c7d93809bc2eb4648c)]:
  - @umac-js/display@3.2.0
  - @umac-js/system@3.2.0
  - @umac-js/app@3.2.0
  - @umac-js/appearance@3.2.0
  - @umac-js/cache@3.2.0
  - @umac-js/desktop@3.2.0
  - @umac-js/disk@3.2.0
  - @umac-js/doctor@3.2.0
  - @umac-js/finder@3.2.0
  - @umac-js/image@3.2.0
  - @umac-js/interacting@3.2.0
  - @umac-js/messages@3.2.0
  - @umac-js/notes@3.2.0
  - @umac-js/open@3.2.0
  - @umac-js/run@3.2.0
  - @umac-js/shortcuts@3.2.0
  - @umac-js/spotlight@3.2.0
  - @umac-js/terminal@3.2.0
  - @umac-js/workflow@3.2.0
  - @umac-js/utils@3.2.0

## 3.1.1

### Patch Changes

- [`bb541ce`](https://github.com/angelespejo/umac/commit/bb541cedac01a19c8b079a7f8f43245af50cdb43) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add native image utilities to `umac image`

  Expand `@umac-js/image` with offline, native macOS utilities built on Vision, CoreImage, ImageIO, AppKit, `sips` and `iconutil`.

  - `umac image info <input>`: metadata plus optional `--describe`, `--palette`, `--labels`, `--ocr`, `--faces`, `--humans`, `--animals`, `--barcodes`, `--saliency`, `--aesthetics` and `--all` sections.
  - `umac image ocr <input> [output]`: Vision OCR with languages, fast mode, custom words, language detection, line boxes and `.txt` / `.json` output.
  - `umac image detect <type> <input>`: `faces`, `humans`, `animals`, `barcodes`, `saliency`, `document` and `pose` detectors (or `all` / comma-separated lists).
  - `umac image compare <a> <b...>`: pairwise image similarity using Vision feature prints.
  - `umac image convert <input> [output]`: format conversion, quality, resize/fit, crop, rotate, flip, padding, background color and metadata stripping.
  - `umac image blur-faces <input> [output]`: face detection with pixelation or blur for privacy.
  - `umac image qr <text> [output]`: QR code generation with size, margin and error correction level.
  - `umac image icon <input> [output]`: `.icns` generation with `sips` and `iconutil`.
  - Library API extended with matching `Image` methods and exported TypeScript types.
  - Unit tests for palette extraction, analysis normalizers, conversion pipeline and tool wrappers.

- [`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0) Thanks [@angelespejo](https://github.com/angelespejo)! - # Patch release

  Synchronize all packages at the next patch version and include internal tooling script updates.

- Updated dependencies [[`bb541ce`](https://github.com/angelespejo/umac/commit/bb541cedac01a19c8b079a7f8f43245af50cdb43), [`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0)]:
  - @umac-js/image@3.1.1
  - @umac-js/utils@3.1.1
  - @umac-js/app@3.1.1
  - @umac-js/appearance@3.1.1
  - @umac-js/cache@3.1.1
  - @umac-js/desktop@3.1.1
  - @umac-js/disk@3.1.1
  - @umac-js/doctor@3.1.1
  - @umac-js/finder@3.1.1
  - @umac-js/interacting@3.1.1
  - @umac-js/messages@3.1.1
  - @umac-js/notes@3.1.1
  - @umac-js/open@3.1.1
  - @umac-js/run@3.1.1
  - @umac-js/shortcuts@3.1.1
  - @umac-js/spotlight@3.1.1
  - @umac-js/system@3.1.1
  - @umac-js/terminal@3.1.1
  - @umac-js/workflow@3.1.1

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
  - @umac-js/app@3.1.0
  - @umac-js/appearance@3.1.0
  - @umac-js/cache@3.1.0
  - @umac-js/desktop@3.1.0
  - @umac-js/disk@3.1.0
  - @umac-js/doctor@3.1.0
  - @umac-js/finder@3.1.0
  - @umac-js/image@3.1.0
  - @umac-js/interacting@3.1.0
  - @umac-js/messages@3.1.0
  - @umac-js/notes@3.1.0
  - @umac-js/open@3.1.0
  - @umac-js/run@3.1.0
  - @umac-js/shortcuts@3.1.0
  - @umac-js/spotlight@3.1.0
  - @umac-js/system@3.1.0
  - @umac-js/terminal@3.1.0
  - @umac-js/workflow@3.1.0

## 2.4.0

### Minor Changes

- [#2](https://github.com/angelespejo/umac/pull/2) [`b3162d3`](https://github.com/angelespejo/umac/commit/b3162d337e19ce255daede716f0798f344cd663f) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add `umac image remove-bg`

  New `@umac-js/image` plugin with the `image` command (`img` alias) to remove image backgrounds using Apple's Vision framework on macOS 14 (Sonoma) or later.

  - `umac image remove-bg <input> [output]` writes a transparent PNG.
  - By default the output is saved next to the input as `<name>-no-bg.png`.
  - Accepts a positional output path or `-o, --output <path>`.
  - Validates the input image, macOS version and `.png` output extension, and reports readable errors.
  - Supports `--json` output with the resolved input and output paths.

### Patch Changes

- Updated dependencies [[`b3162d3`](https://github.com/angelespejo/umac/commit/b3162d337e19ce255daede716f0798f344cd663f)]:
  - @umac-js/image@2.4.0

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
  - @umac-js/app@3.0.0
  - @umac-js/appearance@3.0.0
  - @umac-js/cache@3.0.0
  - @umac-js/desktop@3.0.0
  - @umac-js/disk@3.0.0
  - @umac-js/doctor@2.3.0
  - @umac-js/finder@3.0.0
  - @umac-js/interacting@3.0.0
  - @umac-js/messages@3.0.0
  - @umac-js/notes@3.0.0
  - @umac-js/open@3.0.0
  - @umac-js/run@3.0.0
  - @umac-js/shortcuts@3.0.0
  - @umac-js/spotlight@3.0.0
  - @umac-js/system@3.0.0
  - @umac-js/terminal@3.0.0
  - @umac-js/workflow@3.0.0

## 2.2.7

### Patch Changes

- Add browser default to open plugin

- Updated dependencies []:
  - @umac-js/open@2.2.7
  - @umac-js/app@2.2.7
  - @umac-js/appearance@2.2.7
  - @umac-js/cache@2.2.7
  - @umac-js/desktop@2.2.7
  - @umac-js/disk@2.2.7
  - @umac-js/finder@2.2.7
  - @umac-js/interacting@2.2.7
  - @umac-js/messages@2.2.7
  - @umac-js/notes@2.2.7
  - @umac-js/run@2.2.7
  - @umac-js/shortcuts@2.2.7
  - @umac-js/spotlight@2.2.7
  - @umac-js/system@2.2.7
  - @umac-js/terminal@2.2.7
  - @umac-js/workflow@2.2.7
  - @umac-js/utils@2.2.7

## 2.2.6

### Patch Changes

- Fix issues, add functions to utils plugin

- Updated dependencies []:
  - @umac-js/workflow@2.2.6
  - @umac-js/cache@2.2.6
  - @umac-js/utils@2.2.6
  - @umac-js/app@2.2.6
  - @umac-js/appearance@2.2.6
  - @umac-js/desktop@2.2.6
  - @umac-js/disk@2.2.6
  - @umac-js/finder@2.2.6
  - @umac-js/interacting@2.2.6
  - @umac-js/messages@2.2.6
  - @umac-js/notes@2.2.6
  - @umac-js/open@2.2.6
  - @umac-js/run@2.2.6
  - @umac-js/shortcuts@2.2.6
  - @umac-js/spotlight@2.2.6
  - @umac-js/system@2.2.6
  - @umac-js/terminal@2.2.6

## 2.2.5

### Patch Changes

- Remove console log from plugin

- Updated dependencies []:
  - @umac-js/notes@2.2.5
  - @umac-js/app@2.2.5
  - @umac-js/appearance@2.2.5
  - @umac-js/cache@2.2.5
  - @umac-js/desktop@2.2.5
  - @umac-js/disk@2.2.5
  - @umac-js/finder@2.2.5
  - @umac-js/interacting@2.2.5
  - @umac-js/messages@2.2.5
  - @umac-js/open@2.2.5
  - @umac-js/run@2.2.5
  - @umac-js/shortcuts@2.2.5
  - @umac-js/spotlight@2.2.5
  - @umac-js/system@2.2.5
  - @umac-js/terminal@2.2.5
  - @umac-js/workflow@2.2.5
  - @umac-js/utils@2.2.5

## 2.2.4

### Patch Changes

- fix utils and core errors

- Updated dependencies []:
  - @umac-js/cache@2.2.4
  - @umac-js/utils@2.2.4
  - @umac-js/app@2.2.4
  - @umac-js/appearance@2.2.4
  - @umac-js/desktop@2.2.4
  - @umac-js/disk@2.2.4
  - @umac-js/finder@2.2.4
  - @umac-js/interacting@2.2.4
  - @umac-js/messages@2.2.4
  - @umac-js/notes@2.2.4
  - @umac-js/open@2.2.4
  - @umac-js/run@2.2.4
  - @umac-js/shortcuts@2.2.4
  - @umac-js/spotlight@2.2.4
  - @umac-js/system@2.2.4
  - @umac-js/terminal@2.2.4
  - @umac-js/workflow@2.2.4

## 2.2.3

### Patch Changes

- [`1685660`](https://github.com/angelespejo/umac/commit/1685660bbbf4ed64a9c394ba788c21c19268f463) Thanks [@angelespejo](https://github.com/angelespejo)! - verify version in npm

- Updated dependencies [[`1685660`](https://github.com/angelespejo/umac/commit/1685660bbbf4ed64a9c394ba788c21c19268f463)]:
  - @umac-js/app@2.2.3
  - @umac-js/appearance@2.2.3
  - @umac-js/cache@2.2.3
  - @umac-js/desktop@2.2.3
  - @umac-js/disk@2.2.3
  - @umac-js/finder@2.2.3
  - @umac-js/interacting@2.2.3
  - @umac-js/messages@2.2.3
  - @umac-js/notes@2.2.3
  - @umac-js/open@2.2.3
  - @umac-js/run@2.2.3
  - @umac-js/shortcuts@2.2.3
  - @umac-js/spotlight@2.2.3
  - @umac-js/system@2.2.3
  - @umac-js/terminal@2.2.3
  - @umac-js/workflow@2.2.3
  - @umac-js/utils@2.2.3

## 2.2.2

### Patch Changes

- up docs

- Updated dependencies []:
  - @umac-js/interacting@2.2.2
  - @umac-js/appearance@2.2.2
  - @umac-js/shortcuts@2.2.2
  - @umac-js/spotlight@2.2.2
  - @umac-js/messages@2.2.2
  - @umac-js/terminal@2.2.2
  - @umac-js/workflow@2.2.2
  - @umac-js/desktop@2.2.2
  - @umac-js/finder@2.2.2
  - @umac-js/system@2.2.2
  - @umac-js/cache@2.2.2
  - @umac-js/notes@2.2.2
  - @umac-js/disk@2.2.2
  - @umac-js/open@2.2.2
  - @umac-js/app@2.2.2
  - @umac-js/run@2.2.2
  - @umac-js/utils@2.2.2

## 2.2.1

### Patch Changes

- add documentation

- Updated dependencies []:
  - @umac-js/interacting@2.2.1
  - @umac-js/appearance@2.2.1
  - @umac-js/shortcuts@2.2.1
  - @umac-js/spotlight@2.2.1
  - @umac-js/messages@2.2.1
  - @umac-js/terminal@2.2.1
  - @umac-js/workflow@2.2.1
  - @umac-js/desktop@2.2.1
  - @umac-js/finder@2.2.1
  - @umac-js/system@2.2.1
  - @umac-js/cache@2.2.1
  - @umac-js/notes@2.2.1
  - @umac-js/disk@2.2.1
  - @umac-js/open@2.2.1
  - @umac-js/app@2.2.1
  - @umac-js/run@2.2.1
  - @umac-js/utils@2.2.1

## 2.2.0

### Minor Changes

- Release version 2.2.0

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@2.2.0
  - @umac-js/app@2.2.0
  - @umac-js/appearance@2.2.0
  - @umac-js/cache@2.2.0
  - @umac-js/desktop@2.2.0
  - @umac-js/disk@2.2.0
  - @umac-js/finder@2.2.0
  - @umac-js/interacting@2.2.0
  - @umac-js/messages@2.2.0
  - @umac-js/notes@2.2.0
  - @umac-js/open@2.2.0
  - @umac-js/run@2.2.0
  - @umac-js/shortcuts@2.2.0
  - @umac-js/spotlight@2.2.0
  - @umac-js/system@2.2.0
  - @umac-js/terminal@2.2.0
  - @umac-js/workflow@2.2.0

## 2.1.0

### Minor Changes

- add feats: siri, keyboard, info, screen

### Patch Changes

- Updated dependencies []:
  - @umac-js/interacting@3.0.0
  - @umac-js/system@3.0.0
  - @umac-js/cache@3.0.0
  - @umac-js/app@3.0.0
  - @umac-js/utils@2.1.0
  - @umac-js/appearance@3.0.0
  - @umac-js/desktop@3.0.0
  - @umac-js/finder@3.0.0
  - @umac-js/open@3.0.0
  - @umac-js/run@3.0.0
  - @umac-js/spotlight@3.0.0
  - @umac-js/terminal@3.0.0
  - @umac-js/workflow@3.0.0

## 2.0.9

### Patch Changes

- sleep status when is not defined return true

- Updated dependencies []:
  - @umac-js/system@2.0.9
  - @umac-js/app@2.0.9
  - @umac-js/appearance@2.0.9
  - @umac-js/cache@2.0.9
  - @umac-js/desktop@2.0.9
  - @umac-js/finder@2.0.9
  - @umac-js/interacting@2.0.9
  - @umac-js/open@2.0.9
  - @umac-js/run@2.0.9
  - @umac-js/spotlight@2.0.9
  - @umac-js/terminal@2.0.9
  - @umac-js/workflow@2.0.9
  - @umac-js/utils@2.0.9

## 2.0.8

### Patch Changes

- add sleep and sleep-now methods

- Updated dependencies []:
  - @umac-js/system@2.0.8
  - @umac-js/utils@2.0.8
  - @umac-js/app@2.0.8
  - @umac-js/appearance@2.0.8
  - @umac-js/cache@2.0.8
  - @umac-js/desktop@2.0.8
  - @umac-js/finder@2.0.8
  - @umac-js/interacting@2.0.8
  - @umac-js/open@2.0.8
  - @umac-js/run@2.0.8
  - @umac-js/spotlight@2.0.8
  - @umac-js/terminal@2.0.8
  - @umac-js/workflow@2.0.8

## 2.0.7

### Patch Changes

- fix binaries build

- Updated dependencies []:
  - @umac-js/cache@2.0.7
  - @umac-js/app@2.0.7
  - @umac-js/appearance@2.0.7
  - @umac-js/desktop@2.0.7
  - @umac-js/finder@2.0.7
  - @umac-js/interacting@2.0.7
  - @umac-js/open@2.0.7
  - @umac-js/run@2.0.7
  - @umac-js/spotlight@2.0.7
  - @umac-js/system@2.0.7
  - @umac-js/terminal@2.0.7
  - @umac-js/workflow@2.0.7
  - @umac-js/utils@2.0.7

## 2.0.6

### Patch Changes

- add update notifier to umac bin

- Updated dependencies []:
  - @umac-js/app@2.0.6
  - @umac-js/appearance@2.0.6
  - @umac-js/cache@2.0.6
  - @umac-js/desktop@2.0.6
  - @umac-js/finder@2.0.6
  - @umac-js/interacting@2.0.6
  - @umac-js/open@2.0.6
  - @umac-js/run@2.0.6
  - @umac-js/spotlight@2.0.6
  - @umac-js/system@2.0.6
  - @umac-js/terminal@2.0.6
  - @umac-js/workflow@2.0.6
  - @umac-js/utils@2.0.6

## 2.0.5

### Patch Changes

- update deps, lint code

- Updated dependencies []:
  - @umac-js/interacting@2.0.5
  - @umac-js/appearance@2.0.5
  - @umac-js/spotlight@2.0.5
  - @umac-js/terminal@2.0.5
  - @umac-js/workflow@2.0.5
  - @umac-js/desktop@2.0.5
  - @umac-js/finder@2.0.5
  - @umac-js/system@2.0.5
  - @umac-js/cache@2.0.5
  - @umac-js/open@2.0.5
  - @umac-js/app@2.0.5
  - @umac-js/run@2.0.5
  - @umac-js/utils@2.0.5

## 2.0.4

### Patch Changes

- add license file

- Updated dependencies []:
  - @umac-js/app@2.0.4
  - @umac-js/appearance@2.0.4
  - @umac-js/cache@2.0.4
  - @umac-js/desktop@2.0.4
  - @umac-js/finder@2.0.4
  - @umac-js/interacting@2.0.4
  - @umac-js/open@2.0.4
  - @umac-js/run@2.0.4
  - @umac-js/spotlight@2.0.4
  - @umac-js/system@2.0.4
  - @umac-js/terminal@2.0.4
  - @umac-js/workflow@2.0.4
  - @umac-js/utils@2.0.4

## 2.0.3

### Patch Changes

- fix help output

- Updated dependencies []:
  - @umac-js/interacting@2.0.3
  - @umac-js/appearance@2.0.3
  - @umac-js/spotlight@2.0.3
  - @umac-js/terminal@2.0.3
  - @umac-js/workflow@2.0.3
  - @umac-js/desktop@2.0.3
  - @umac-js/finder@2.0.3
  - @umac-js/cache@2.0.3
  - @umac-js/open@2.0.3
  - @umac-js/app@2.0.3
  - @umac-js/run@2.0.3
  - @umac-js/utils@2.0.3
  - @umac-js/system@2.0.3

## 2.0.2

### Patch Changes

- fix dep issue

- Updated dependencies []:
  - @umac-js/interacting@2.0.2
  - @umac-js/appearance@2.0.2
  - @umac-js/spotlight@2.0.2
  - @umac-js/terminal@2.0.2
  - @umac-js/workflow@2.0.2
  - @umac-js/desktop@2.0.2
  - @umac-js/finder@2.0.2
  - @umac-js/system@2.0.2
  - @umac-js/cache@2.0.2
  - @umac-js/open@2.0.2
  - @umac-js/app@2.0.2
  - @umac-js/run@2.0.2
  - @umac-js/utils@2.0.2

## 2.0.1

### Patch Changes

- update first js version (v2)

- Updated dependencies []:
  - @umac-js/interacting@2.0.1
  - @umac-js/appearance@2.0.1
  - @umac-js/spotlight@2.0.1
  - @umac-js/terminal@2.0.1
  - @umac-js/workflow@2.0.1
  - @umac-js/desktop@2.0.1
  - @umac-js/finder@2.0.1
  - @umac-js/system@2.0.1
  - @umac-js/cache@2.0.1
  - @umac-js/open@2.0.1
  - @umac-js/app@2.0.1
  - @umac-js/run@2.0.1
  - @umac-js/utils@2.0.1
