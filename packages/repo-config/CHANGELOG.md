# @umac-js/repo-config

## 3.3.2

## 3.3.1

## 3.3.0

## 3.2.1

## 3.2.0

## 3.1.1

### Patch Changes

- [`bcb30f9`](https://github.com/angelespejo/umac/commit/bcb30f978156e898edfba93bf1fb054323abedf0) Thanks [@angelespejo](https://github.com/angelespejo)! - # Patch release

  Synchronize all packages at the next patch version and include internal tooling script updates.

## 3.1.0

### Minor Changes

- [#4](https://github.com/angelespejo/umac/pull/4) [`7d9b60d`](https://github.com/angelespejo/umac/commit/7d9b60d1ee0773b56efc0a1a761a2e6efdda6aee) Thanks [@angelespejo](https://github.com/angelespejo)! - # Harden dependencies, audit installs and synchronize package versions

  - Pin every dependency and override to an exact version and enforce it in `pnpm test`.
  - Run `pnpm audit --audit-level=high` before development installs and in CI.
  - Update direct dependencies and transitive overrides, reaching zero known vulnerabilities.
  - Replace `@jxa/run` with a local implementation based on the shared `run` helper.
  - Configure changesets `fixed` group so all workspace packages always share the same version.
  - Prepare GitHub Actions for npm Trusted Publishing (OIDC).

## 2.2.7

### Patch Changes

- Add browser default to open plugin

## 2.2.6

### Patch Changes

- Fix issues, add functions to utils plugin

## 2.2.5

### Patch Changes

- Remove console log from plugin

## 2.2.4

### Patch Changes

- fix utils and core errors

## 2.2.3

### Patch Changes

- [`1685660`](https://github.com/angelespejo/umac/commit/1685660bbbf4ed64a9c394ba788c21c19268f463) Thanks [@angelespejo](https://github.com/angelespejo)! - verify version in npm

## 2.2.2

### Patch Changes

- up docs

## 2.2.1

### Patch Changes

- add documentation

## 2.2.0

### Minor Changes

- Release version 2.2.0

## 2.1.0

### Minor Changes

- add feats: siri, keyboard, info, screen

## 2.0.9

### Patch Changes

- sleep status when is not defined return true

## 2.0.8

### Patch Changes

- add sleep and sleep-now methods

## 2.0.7

### Patch Changes

- fix binaries build

## 2.0.6

### Patch Changes

- add update notifier to umac bin

## 2.0.5

### Patch Changes

- update deps, lint code

## 2.0.4

### Patch Changes

- add license file

## 2.0.3

### Patch Changes

- fix help output

## 2.0.2

### Patch Changes

- fix dep issue
