[![umac banner](https://raw.githubusercontent.com/angelespejo/umac/main/docs/public/banner.png)](https://umac.pigeonposse.com/plugins/notes/)

# @umac-js/notes

[![npm](https://img.shields.io/npm/v/@umac-js/notes?style=flat-square)](https://www.npmjs.com/package/@umac-js/notes) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/angelespejo/umac/blob/main/LICENSE) [![Docs](https://img.shields.io/badge/docs-umac.pigeonposse.com-2563eb?style=flat-square)](https://umac.pigeonposse.com/plugins/notes/) [![macOS](https://img.shields.io/badge/platform-macOS-black?style=flat-square&logo=apple)]()

> Create, read, move, rename and remove Apple Notes and folders.

## ✨ Features

- Open and focus existing notes or create new notes.
- Create notes and nested folders, remove, move and rename them.
- List notes with metadata and content preview.
- Check whether notes or folders exist.

## 📦 Installation

### CLI (all plugins)

```bash
brew tap angelespejo/umac
brew install umac
umac notes --help
```

Or run it without installing:

```bash
npx umac notes --help
```

The standalone `umac-notes` binary is also available when installing this package from npm.

### Library

```bash
npm install @umac-js/notes
# or
pnpm add @umac-js/notes
# or
yarn add @umac-js/notes
# or
bun add @umac-js/notes
```

## 🚀 Quick start

```bash
# Open Apple Notes app
umac notes open
# Open a note named "Ideas"
umac notes open "Ideas"
# Open note inside folder path
umac notes open "Work" "Projects" "Ideas"
```

## 📋 Commands

| Command | Description |
| --- | --- |
| `umac notes open` | Open Apple Notes app or focus a specific note |
| `umac notes open-new` | Create and focus a new blank note or a titled note in a folder path |
| `umac notes add` | Create a new note (creates parent folders if missing) |
| `umac notes remove` | Remove a note by title or path |
| `umac notes add-folder` | Create a new folder or nested subfolders hierarchy |
| `umac notes remove-folder` | Remove a folder or nested folder path |
| `umac notes move` | Move a note to a target folder |
| `umac notes rename` | Rename a note or folder |
| `umac notes exists` | Check if a note or folder exists |
| `umac notes list` | List all notes with their metadata |
| `umac notes export` | Export notes as Markdown or JSON (use - to write to stdout) |
| `umac notes attachments` | List attachments of a note |

## 🧩 Library

```ts
import { Notes } from '@umac-js/notes'

const notes = new Notes()

await notes.add( 'Shopping List' )
await notes.open( [ 'Work', 'Projects', 'Ideas' ] )
await notes.addFolder( [ 'Work', 'Projects' ] )
const list = await notes.get()
await notes.move( 'Shopping List', [ 'Work' ] )
await notes.rename( 'Shopping List', 'Groceries' )
await notes.rm( 'Groceries' )
```

See the [library reference](https://umac.pigeonposse.com/plugins/notes/library) for the full API.

## ⚙️ Requirements

- macOS with the Notes app configured.
- Automation permission for Notes.app.

## 📚 Documentation

- [Plugin documentation](https://umac.pigeonposse.com/plugins/notes/)
- [CLI reference](https://umac.pigeonposse.com/plugins/notes/cli)
- [Library reference](https://umac.pigeonposse.com/plugins/notes/library)
- [Installation guide](https://umac.pigeonposse.com/guide/installation)
- [All plugins](https://umac.pigeonposse.com/plugins/)

## 📄 License

MIT © [Angelo](https://github.com/angelespejo)
