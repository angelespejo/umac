---
title: Library
description: "TypeScript API for @umac-js/messages."
order: 3
pageClass: plugin-page
---

![umac banner](/banner-javascript.png)

# Messages library

## Installation

```bash
npm install @umac-js/messages
# or
pnpm add @umac-js/messages
```

```ts
import { Messages } from '@umac-js/messages'

const messages = new Messages()

const services = await messages.getServices()
const chats    = await messages.get()
const history  = await messages.getMessages( chats[0].id, { limit: 10 } )

await messages.send( 'angel@pigeonposse.com', 'Hello from umac!' )
await messages.open()
```

## Methods

- `getServices()`, `get(filter?)`, `getMessages(chatId, { limit? })`, `send(target, message, { service? })`, `open()`.

## Related

- [CLI reference](/plugins/messages/cli)
- [Plugin overview](/plugins/messages/)
