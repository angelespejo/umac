# @umac-js/display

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

- [`6f1de2f`](https://github.com/angelespejo/umac/commit/6f1de2feccb48d75e7465282c5b6e42a4c7af713) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add display plugin, documentation site and generated READMEs

  - New `@umac-js/display` plugin (`umac display`, alias `disp`) with native display brightness and keyboard backlight control (`brightness`, `keyboard`, `list`) and a typed `Display` library API.
  - New private `@umac-js/docs` package that dynamically collects `docs/` folders, builds a VitePress site at `https://umac.pigeonposse.com`, and deploys it to Cloudflare Workers from GitHub Actions on `main`.
  - Per-plugin documentation folders (`docs/index.md`, `docs/cli.md`, `docs/library.md`), workspace guide in `docs/`, core CLI and utils docs, and auto-generated CLI references from `helpOpts`.
  - Concise, user-focused generated READMEs for the root project, CLI, utils and every plugin, including Homebrew tap installation instructions. READMEs are committed and verified by `pnpm docs:check`.
  - Replaced the old Predocs README generation and updated docs workflow.

### Patch Changes

- Updated dependencies []:
  - @umac-js/utils@3.2.0
