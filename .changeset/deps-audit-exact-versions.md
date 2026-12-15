---
'umac': minor
'@umac-js/repo-config': minor
'@umac-js/utils': minor
'@umac-js/app': minor
'@umac-js/appearance': minor
'@umac-js/cache': minor
'@umac-js/desktop': minor
'@umac-js/disk': minor
'@umac-js/doctor': minor
'@umac-js/finder': minor
'@umac-js/image': minor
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

# Harden dependencies, audit installs and synchronize package versions

- Pin every dependency and override to an exact version and enforce it in `pnpm test`.
- Run `pnpm audit --audit-level=high` before development installs and in CI.
- Update direct dependencies and transitive overrides, reaching zero known vulnerabilities.
- Replace `@jxa/run` with a local implementation based on the shared `run` helper.
- Configure changesets `fixed` group so all workspace packages always share the same version.
- Prepare GitHub Actions for npm Trusted Publishing (OIDC).
