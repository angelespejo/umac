---
title: Contributing & development
description: How to develop, test and document umac locally.
order: 5
---

# Contributing & development

umac is a pnpm monorepo written in TypeScript. Packages live under `packages/` (core, utils, docs) and `packages/plugin/` (one folder per plugin).

## Requirements

- macOS
- Node.js >= 20
- pnpm >= 8

## Setup

```bash
pnpm install
pnpm build
pnpm test
```

Useful scripts:

| Script | Description |
| --- | --- |
| `pnpm build` | Build utils, every plugin and the `umac` CLI |
| `pnpm test` | Run checks and unit tests |
| `pnpm test:unit` | Run Vitest only |
| `pnpm lint:eslint` | Lint the repository |
| `pnpm docs:dev` | Sync docs and start the VitePress dev server |
| `pnpm docs:build` | Sync docs and build the static site |
| `pnpm docs:preview` | Preview the production build |
| `pnpm docs:readmes` | Regenerate all README files |
| `pnpm docs:check` | Validate docs and verify READMEs are up to date |
| `pnpm docs:deploy` | Deploy the built site to Cloudflare Workers (`umac.pigeonposse.com`) |

## Documentation workflow

Documentation is stored in Markdown next to the code:

- `docs/`: general guide, installation and home page.
- `packages/plugin/<plugin>/docs/`:
  - `index.md`: overview, features and requirements.
  - `cli.md`: CLI guide with an auto-generated command reference (`<!-- @umac:cli -->`).
  - `library.md`: TypeScript API and examples.
- `packages/umac/docs/`: core CLI docs.
- `packages/utils/docs/`: utils library docs.

The private `@umac-js/docs` package dynamically collects these folders, builds the VitePress site and generates every README. **Docs are written in English.**

After changing CLI definitions or docs, regenerate READMEs and verify everything:

```bash
pnpm docs:readmes
pnpm docs:check
```

READMEs are committed to the repository and CI fails if they are out of date.

## Cloudflare deployment

The documentation site is deployed to **Cloudflare Workers Static Assets** as the `umac-docs` Worker at `https://umac.pigeonposse.com`.

- Configuration: `packages/docs/wrangler.jsonc` (`assets.directory` points to `./.vitepress/dist`; `routes` binds the custom domain).
- Build output: `packages/docs/.vitepress/dist` (VitePress HTML, assets, `sitemap.xml`, `llms.txt`, `llms-full.txt`).
- CI: `.github/workflows/docs.yml` builds and validates on pull requests, and deploys on pushes to `main` or manual `workflow_dispatch` using the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.
- Manual deployment: `pnpm docs:build && pnpm docs:deploy` after authenticating Wrangler (`npx wrangler login` or the two Cloudflare environment variables).

See [Deploy docs to Cloudflare](/guide/deploying-docs) for the full configuration, token requirements, manual workflow and troubleshooting.

## Adding a plugin

1. Create `packages/plugin/<name>/` following the existing plugin structure (`src/main.ts`, `src/bin.ts`, `src/core.ts`, `build.config.ts`, `tsconfig.json`, `package.json`).
2. Register the plugin in `packages/umac/src/main.ts` (`CMD_ID`, optional `CMD_ALIAS`, `PLUGINS`) and add it as a dependency of `packages/umac/package.json`.
3. Add its documentation under `docs/` (`index.md`, `cli.md`, `library.md`), using `<!-- @umac:cli -->` in `cli.md`.
4. Run `pnpm docs:readmes` and `pnpm build`.
5. Add a changeset with `pnpm changeset`.

## Releases

Releases are managed with [Changesets](https://github.com/changesets/changesets). Pushing to `main` triggers the release workflow, publishes npm packages, creates GitHub releases and updates the Homebrew tap.

## License

MIT © [Angelo](https://github.com/angelespejo)
