[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/)

# @umac-js/repo-config

[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE)

> Internal build and TypeScript configuration shared by the umac monorepo packages.

This package is private and not published to npm.

## Contents

- `tsconfig.json`: base TypeScript configuration for packages.
- `build.config.js`: shared `unbuild` configuration.

## Usage

```json
{
	"extends": "./node_modules/@umac-js/repo-config/tsconfig.json"
}
```

```ts
import { config } from '@umac-js/repo-config/unbuild'
import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig( { ...config } )
```

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
