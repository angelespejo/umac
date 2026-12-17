---
title: Library
description: "TypeScript API for @umac-js/doctor."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Doctor library

## Installation

```bash
npm install @umac-js/doctor
# or
pnpm add @umac-js/doctor
```

```ts
import { Doctor } from '@umac-js/doctor'

const doctor = new Doctor()

const results = await doctor.run()
for ( const check of results ) {

	console.log( check.id, check.status, check.detail )

}
```

## Methods

- `doctor.run( { only?: 'environment' | 'permissions' | 'security' | 'umac' } )`: returns an array of `CheckResult` objects with `id`, `group`, `label`, `status`, `detail`, `hint` and `pane`.

## Related

- [CLI reference](/plugins/doctor/cli)
- [Plugin overview](/plugins/doctor/)
