[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/messages/)

# @umac-js/messages

[![npm](https://img.shields.io/npm/v/@umac-js/messages?style=flat-square)](https://www.npmjs.com/package/@umac-js/messages) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/messages/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Read, list and send Messages.app conversations from the terminal.

## ✨ Features

- Open the Messages app.
- Send messages to a phone number, email handle or chat ID.
- List open chats and configured services.
- Read messages from a chat with an optional limit.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac messages --help
```

Or run it without installing:

```bash
npx umac messages --help
```

The standalone `umac-messages` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/messages
# or
pnpm add @umac-js/messages
# or
yarn add @umac-js/messages
# or
bun add @umac-js/messages
```

## 🚀 Quick start

```bash
# Open Messages app
umac messages open
# Send to a buddy by handle
umac messages send -t "angel@pigeonposse.com" -m "Hola!"
# Send to a specific chat by id
umac messages send -t "iMessage;-;angel@pigeonposse.com" -m "Hola!"
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac messages open` | Open the Messages app |
| `umac messages send` | Send a message to a buddy handle or a chat id |
| `umac messages list` | List the currently open chats |
| `umac messages messages` | Read the messages of a chat |
| `umac messages services` | List the services configured in Messages |
| `umac messages export` | Export a chat conversation as Markdown or JSON |
| `umac messages search` | Search messages in the Messages database |
| `umac messages attachments` | List (and optionally save) attachments of a chat |

## 🧩 Library

```ts
import { Messages } from '@umac-js/messages'

const messages = new Messages()

const services = await messages.getServices()
const chats    = await messages.get()
const history  = await messages.getMessages( chats[0].id, { limit: 10 } )

await messages.send( 'angel@pigeonposse.com', 'Hello from umac!' )
await messages.open()
```

See the [library reference](https://umac.pigeonposse.com/plugins/messages/library) for the full API.

## ⚙️ Requirements

- macOS with Messages configured.
- Automation permission for Messages.app.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/messages/)
- [CLI reference](https://umac.pigeonposse.com/plugins/messages/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/messages/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
