# @umac-js/image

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

## 2.4.0

### Minor Changes

- [#2](https://github.com/angelespejo/umac/pull/2) [`b3162d3`](https://github.com/angelespejo/umac/commit/b3162d337e19ce255daede716f0798f344cd663f) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add `umac image remove-bg`

  New `@umac-js/image` plugin with the `image` command (`img` alias) to remove image backgrounds using Apple's Vision framework on macOS 14 (Sonoma) or later.

  - `umac image remove-bg <input> [output]` writes a transparent PNG.
  - By default the output is saved next to the input as `<name>-no-bg.png`.
  - Accepts a positional output path or `-o, --output <path>`.
  - Validates the input image, macOS version and `.png` output extension, and reports readable errors.
  - Supports `--json` output with the resolved input and output paths.
