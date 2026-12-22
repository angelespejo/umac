---
title: Deploy docs to Cloudflare
description: Build the VitePress documentation site and deploy it to Cloudflare Workers Static Assets.
order: 6
---

# Deploy docs to Cloudflare

The documentation site ([umac.pigeonposse.com](https://umac.pigeonposse.com)) is a static VitePress build deployed to **Cloudflare Workers Static Assets** with Wrangler. There is no Worker script: Cloudflare serves the generated files from `packages/docs/.vitepress/dist`.

## How it works

| Piece | Location | Purpose |
| --- | --- | --- |
| VitePress site | `packages/docs/.vitepress/` | Theme, navigation, local search and `llms.txt` generation |
| Source docs | `docs/`, `packages/umac/docs/`, `packages/plugin/*/docs/`, `packages/utils/docs/` | Markdown sources collected by `sync-docs.mjs` |
| Build output | `packages/docs/.vitepress/dist/` | Static HTML, assets, `sitemap.xml`, `llms.txt`, `llms-full.txt` |
| Worker config | `packages/docs/wrangler.jsonc` | Cloudflare Worker name, static assets directory and custom domain route |
| CI workflow | `.github/workflows/docs.yml` | Builds and deploys on pushes to `main` and manual runs |

The Cloudflare Worker is named `umac-docs` and is bound to the custom domain `umac.pigeonposse.com`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "umac-docs",
  "compatibility_date": "2026-12-16",
  "assets": {
    "directory": "./.vitepress/dist",
    "not_found_handling": "404-page"
  },
  "routes": [
    {
      "pattern": "umac.pigeonposse.com",
      "custom_domain": true
    }
  ]
}
```

- `assets.directory` is relative to `packages/docs`; the site must be built before deploying.
- `not_found_handling: "404-page"` serves VitePress's generated `404.html` for unknown paths.
- `routes[].custom_domain` attaches the apex subdomain via Cloudflare Workers Custom Domains. The `pigeonposse.com` zone must be active in the same Cloudflare account.

## Local workflow

Build and validate the documentation locally:

```bash
# Sync Markdown sources, generate CLI references and build the site
pnpm docs:build

# Preview the production build
pnpm docs:preview

# Regenerate READMEs and verify docs/links
pnpm docs:readmes
pnpm docs:check
```

`pnpm docs:build` runs `scripts/sync-docs.mjs` first. That script:

1. Discovers plugins, guide pages, core docs and docs assets.
2. Replaces `<!-- @umac:cli -->` placeholders and `<!-- @umac:cli:<plugin> -->` references.
3. Copies the staged docs into `packages/docs/src` (ignored by git) and regenerates the VitePress manifest.
4. Runs VitePress and the `llms.txt` plugin to produce `llms.txt`, `llms-full.txt`, sitemap and static pages in `packages/docs/.vitepress/dist`.

## Manual deployment

Authenticate Wrangler once on your machine:

```bash
npx wrangler login
```

Then deploy the built site:

```bash
pnpm docs:build
pnpm docs:deploy
```

`pnpm docs:deploy` runs Wrangler from `packages/docs` using `wrangler.jsonc`. To authenticate in CI or non-interactive shells without `wrangler login`, set:

```bash
export CLOUDFLARE_API_TOKEN="<token>"
export CLOUDFLARE_ACCOUNT_ID="<account-id>"
pnpm docs:deploy
```

The API token needs permission to deploy Workers in the target account (for example a token scoped to **Workers Scripts: Edit** and read access to the account). Use a token scoped to the single Cloudflare account that owns `umac-docs`.

## Automatic deployment from GitHub Actions

`.github/workflows/docs.yml` runs on:

- Pushes to `main` touching docs, plugin CLI entrypoints, the docs package, `package.json`, `pnpm-lock.yaml` or the workflow itself.
- Pull requests with the same path filters (build and check only; no deploy).
- Manual `workflow_dispatch`.

The job runs on `ubuntu-latest`:

1. Installs pnpm and dependencies (`pnpm install --frozen-lockfile --ignore-scripts`).
2. Builds utils, plugins and the `umac` CLI so CLI help examples are current.
3. Runs `pnpm docs:build`.
4. Runs `pnpm docs:check`.
5. On non-PR events runs `pnpm docs:deploy` with the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Concurrency is grouped per workflow and ref; in-progress runs on the same ref are cancelled. To trigger a deploy manually:

```bash
gh workflow run docs.yml --ref main
gh run list --workflow docs.yml --limit 1
gh run watch <run-id> --exit-status
```

## Verifying a deployment

After the workflow succeeds:

```bash
curl -sI https://umac.pigeonposse.com/ | head -n 1
curl -s https://umac.pigeonposse.com/llms.txt | head
```

Also check the new pages in a browser, for example:

- `https://umac.pigeonposse.com/cli/mcp`
- `https://umac.pigeonposse.com/guide/deploying-docs`
- `https://umac.pigeonposse.com/plugins/`

## Troubleshooting

| Problem | Cause / fix |
| --- | --- |
| Deploy fails with `wrangler: not found` | Wrangler is a devDependency. Run scripts through pnpm (`pnpm docs:deploy`) instead of calling Wrangler directly outside the workspace. |
| Cloudflare authentication error (`10000` / `Authentication error`) | Check `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The token must be allowed to edit Workers in that account. |
| Site deploys but the domain returns 404 or is not attached | Confirm `umac.pigeonposse.com` is listed in **Workers & Pages → umac-docs → Settings → Domains & Routes** and that the `pigeonposse.com` zone is active in the same Cloudflare account. |
| Pages show old content | Make sure `pnpm docs:build` ran before `pnpm docs:deploy`. `pnpm docs:deploy` does not rebuild the site. Check the deployment in **Workers & Pages → umac-docs → Deployments** and roll back if needed. |
| New docs page is missing after build | Verify the Markdown lives in one of the discovered directories (`docs/`, `packages/umac/docs/`, `packages/utils/docs/`, `packages/plugin/*/docs/`) and run `pnpm docs:build` again. |
| `llms.txt` is missing | It is generated by `vitepress-plugin-llmstxt` during `vitepress build`; deploy only the output of `pnpm docs:build`. |
