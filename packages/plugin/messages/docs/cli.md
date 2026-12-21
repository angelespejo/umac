---
title: CLI
description: "Read, list and send Messages.app conversations from the terminal."
order: 2
pageClass: plugin-page
---

![umac banner](/banner-cli.png)

# Messages CLI

`@umac-js/messages` provides the `umac messages` command. Installing the package from npm also includes the standalone `umac-messages` binary.

## Installation

```bash
brew tap angelespejo/umac
brew install umac
# or run without installing
npx umac messages --help
```

<!-- @umac:cli -->

## Notes

Chat IDs can be used as targets for `send` and `messages`. Run `list --res=json` to inspect chats and their IDs.

New commands read the local Messages database: `export <chat-id> --format md|json -o <file|->`, `search <query> [--chat] [--from] [--to] [--limit]` and `attachments <chat-id> [--save <dir>]`.
