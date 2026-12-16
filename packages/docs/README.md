[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/)

# @umac-js/docs

[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/)

> Private documentation site and README generator for umac.

Source documentation lives in:

- `docs/`: general documentation (guide, home page, assets).
- `packages/plugin/<plugin>/docs/`: plugin documentation.
- `packages/umac/docs/`: core CLI documentation.
- `packages/utils/docs/`: utilities library documentation.

This package dynamically discovers all of those folders, stages them for VitePress and generates the READMEs of every package.

## Commands

```bash
pnpm docs:dev       # sync docs and start VitePress dev server
pnpm docs:build     # sync docs and build the static site
pnpm docs:preview   # preview the built site
pnpm docs:readmes   # regenerate all READMEs
pnpm docs:check     # validate docs and check READMEs are up to date
pnpm docs:deploy    # deploy to Cloudflare Workers (umac.pigeonposse.com)
```

## Layout

- `scripts/sync-docs.mjs`: discovers and stages Markdown docs, injects CLI references and writes the VitePress manifest.
- `scripts/build-readmes.mjs`: generates concise READMEs from package metadata, docs and CLI definitions.
- `scripts/check-docs.mjs`: validates docs structure, links and generated READMEs.
- `.vitepress/`: VitePress configuration and theme.

## Deployment

The site is deployed to Cloudflare Workers Static Assets as `umac-docs` at `https://umac.pigeonposse.com` by the `docs` GitHub Actions workflow on every push to `main`.

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
