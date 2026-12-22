# umac agent notes

## Release / GitHub Actions rules

- **The release workflow (`check.yml`) MUST run on a macOS ARM64 runner** (`runs-on: macos-latest`, `macos-14` or `macos-15`; all are ARM64).
- **Never change it to an Intel runner** such as `macos-15-intel` / `macos-*-large`. On Intel runners `binarium` does not produce the ARM build, so the GitHub release is left without `umac-macos-arm64.zip`.
- After every release, verify that the GitHub release has **both** binaries:
  - `umac-macos-arm64.zip`
  - `umac-macos-x64.zip`
- This rule is enforced by `packages/umac/src/workflow.test.ts` (run with `pnpm test:unit`). Do not bypass or relax that test.
- The release flow is: add changeset → bump with Changesets → push to `main` → run the `check.yml` workflow manually (`workflow_dispatch`). It publishes npm packages, creates the GitHub tag/release, uploads binaries and updates the Homebrew tap.

## Project conventions

- Every plugin lives in `packages/plugin/<slug>` with `src/main.ts`, `src/core.ts`, `src/bin.ts`, `src/const.ts`, `package.json`, and `docs/{index,cli,library}.md`.
- Register new plugins in `packages/umac/src/main.ts`, `packages/umac/package.json`, and `packages/docs/scripts/shared.mjs`.
- After CLI/docs changes run `pnpm docs:readmes` and `pnpm docs:check`.
- New npm packages need an initial publish plus Trusted Publishing configured with `node .dovenv/scripts/bootstrap-packages.mjs` before the Changesets OIDC release can publish future versions.
