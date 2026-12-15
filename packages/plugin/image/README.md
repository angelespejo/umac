# @umac-js/image

[![Web](https://img.shields.io/badge/Web-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com)
[![About Us](https://img.shields.io/badge/About%20Us-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com/about)
[![Donate](https://img.shields.io/badge/Donate-pink?style=for-the-badge&logoColor=white)](https://pigeonposse.com/contribute)
[![Twitter](https://img.shields.io/badge/Twitter-black?style=for-the-badge&logoColor=white&logo=twitter)](https://twitter.com/pigeonposse_)
[![Instagram](https://img.shields.io/badge/Instagram-black?style=for-the-badge&logoColor=white&logo=instagram)](https://www.instagram.com/pigeon.posse/)
[![Medium](https://img.shields.io/badge/Medium-black?style=for-the-badge&logoColor=white&logo=medium)](https://medium.com/@pigeonposse)

[![BANNER](https://github.com/angelespejo/umac//blob/main/docs/public/banner.png?raw=true)](https://github.com/angelespejo/umac)

[![License](https://img.shields.io/github/license/pigeonposse/umac?style=for-the-badge&color=green&logoColor=white)](/LICENSE)
[![Version](https://img.shields.io/npm/v/umac?style=for-the-badge&color=blue&label=Version)](https://www.npmjs.com/package/umac)


MacOS image utils

## Table of contents

- [🍎 umac (toolkit)](#-umac-toolkit)
- [🗝 Prerequisites](#-prerequisites)
- [🚀 Quick start](#-quick-start)
  - [JavaScript / TypeScript library](#javascript--typescript-library)
  - [CLI](#cli)
  - [Use Executable](#use-executable)
- [🔑 Installation](#-installation)
- [➕ More](#-more)
- [👨‍💻 Development](#-development)
- [❤️ Donate](#-donate)
- [📜 License](#-license)
- [✨ About us](#-about-us)


## 🍎 umac (toolkit)

**umac** is a toolkit with terminal utilities for **macOS** 🍎: install apps, force close apps, clear cache, add desk notifications, change shell, and more.

[Read more](https://github.com/angelespejo/umac/)

## 🗝 Prerequisites

- A system based on **DarwinOS**, that is, any **Apple** computer 🍎

## 🚀 Quick start

### JavaScript / TypeScript library

You can also use `umac` as a **JS** / **TS** library directly in your project.

### CLI

Quickly run the command line with:

```bash
npx umac <command> [...flags]
```

### Use Executable

You can download the binary directly from the [releases](https://github.com/angelespejo/umac/releases) section


## 🔑 Installation

```bash 
npm install @umac-js/image
# or
pnpm install @umac-js/image
# or
yarn add @umac-js/image
# or
bun add @umac-js/image
# or
deno add @umac-js/image
```

## ⚙️ Usage

Remove the background of an image using Apple's Vision framework and save it as a transparent PNG. Requires macOS 14 (Sonoma) or later.

```bash
umac image remove-bg image.jpg
# or
umac image remove-bg image.jpg result.png
# or
umac image remove-bg image.jpg -o result.png
```

By default, the result is saved next to the original as `image-no-bg.png`.

## ➕ More

- 🍎 [Umac](https://github.com/angelespejo/umac/tree/main/packages/umac)
- ⚒️ [Utils](https://github.com/angelespejo/umac/tree/main/packages/utils)
- 🔌 [Plugins](https://github.com/angelespejo/umac/tree/main/packages/plugin)
  - [App](https://github.com/angelespejo/umac/tree/main/packages/plugin/app)
  - [Appearance](https://github.com/angelespejo/umac/tree/main/packages/plugin/appearance)
  - [Cache](https://github.com/angelespejo/umac/tree/main/packages/plugin/cache)
  - [Desktop](https://github.com/angelespejo/umac/tree/main/packages/plugin/desktop)
  - [Disk](https://github.com/angelespejo/umac/tree/main/packages/plugin/disk)
  - [Doctor](https://github.com/angelespejo/umac/tree/main/packages/plugin/doctor)
  - [Finder](https://github.com/angelespejo/umac/tree/main/packages/plugin/finder)
  - [Image](https://github.com/angelespejo/umac/tree/main/packages/plugin/image)
  - [Interacting](https://github.com/angelespejo/umac/tree/main/packages/plugin/interacting)
  - [Messages](https://github.com/angelespejo/umac/tree/main/packages/plugin/messages)
  - [Notes](https://github.com/angelespejo/umac/tree/main/packages/plugin/notes)
  - [Open](https://github.com/angelespejo/umac/tree/main/packages/plugin/open)
  - [Run](https://github.com/angelespejo/umac/tree/main/packages/plugin/run)
  - [Shortcuts](https://github.com/angelespejo/umac/tree/main/packages/plugin/shortcuts)
  - [Spotlight](https://github.com/angelespejo/umac/tree/main/packages/plugin/spotlight)
  - [Terminal](https://github.com/angelespejo/umac/tree/main/packages/plugin/terminal)
  - [System](https://github.com/angelespejo/umac/tree/main/packages/plugin/system)
  - [Workflow](https://github.com/angelespejo/umac/tree/main/packages/plugin/workflow)


---

## 👨‍💻 Development

__umac__ is an open-source project and its development is open to anyone who wants to participate.

[![Issues](https://img.shields.io/badge/Issues-grey?style=for-the-badge)](https://github.com/angelespejo/umac/issues)
[![Pull requests](https://img.shields.io/badge/Pulls-grey?style=for-the-badge)]({{const.REPO_URL}}pulls)
[![Read more](https://img.shields.io/badge/Read%20more-grey?style=for-the-badge)]({{const.pkg.homepage}})

## ❤️ Donate

Help us to develop more interesting things.

[![Donate](https://img.shields.io/badge/Donate-grey?style=for-the-badge)](https://github.com/sponsors/angelespejo)

## 📜 License

This software is licensed with __[MIT](https://github.com/angelespejo/umac/blob/main/LICENSE)__.

[![Read more](https://img.shields.io/badge/Read-more-grey?style=for-the-badge)](https://github.com/angelespejo/umac/blob/main/LICENSE)

## ✨ About us

*PigeonPosse* is a __code development collective__ focused on creating practical and interesting tools that help developers and users enjoy a more agile and comfortable experience. Our projects cover various programming sectors and we do not have a thematic limitation in terms of projects.

[![More](https://img.shields.io/badge/Read-more-grey?style=for-the-badge)](https://github.com/pigeonposse)




---

[![Web](https://img.shields.io/badge/Web-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com)
[![About Us](https://img.shields.io/badge/About%20Us-grey?style=for-the-badge&logoColor=white)](https://pigeonposse.com/about)
[![Donate](https://img.shields.io/badge/Donate-pink?style=for-the-badge&logoColor=white)](https://pigeonposse.com/contribute)
[![Twitter](https://img.shields.io/badge/Twitter-black?style=for-the-badge&logoColor=white&logo=twitter)](https://twitter.com/pigeonposse_)
[![Instagram](https://img.shields.io/badge/Instagram-black?style=for-the-badge&logoColor=white&logo=instagram)](https://www.instagram.com/pigeon.posse/)
[![Medium](https://img.shields.io/badge/Medium-black?style=for-the-badge&logoColor=white&logo=medium)](https://medium.com/@pigeonposse)

<!--

██████╗ ██╗ ██████╗ ███████╗ ██████╗ ███╗   ██╗██████╗  ██████╗ ███████╗███████╗███████╗
██╔══██╗██║██╔════╝ ██╔════╝██╔═══██╗████╗  ██║██╔══██╗██╔═══██╗██╔════╝██╔════╝██╔════╝
██████╔╝██║██║  ███╗█████╗  ██║   ██║██╔██╗ ██║██████╔╝██║   ██║███████╗███████╗█████╗  
██╔═══╝ ██║██║   ██║██╔══╝  ██║   ██║██║╚██╗██║██╔═══╝ ██║   ██║╚════██║╚════██║██╔══╝  
██║     ██║╚██████╔╝███████╗╚██████╔╝██║ ╚████║██║     ╚██████╔╝███████║███████║███████╗
╚═╝     ╚═╝ ╚═════╝ ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝      ╚═════╝ ╚══════╝╚══════╝╚══════╝
█████╗█████╗█████╗█████╗█████╗█████╗█████╗█████╗█████╗                                  
╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝╚════╝                                  
██╗   ██╗███╗   ███╗ █████╗  ██████╗                                                    
██║   ██║████╗ ████║██╔══██╗██╔════╝                                                    
██║   ██║██╔████╔██║███████║██║                                                         
██║   ██║██║╚██╔╝██║██╔══██║██║                                                         
╚██████╔╝██║ ╚═╝ ██║██║  ██║╚██████╗                                                    
 ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝ ╚═════╝                                                    

- Author: [Angelo](https://github.com/angelespejo)



-->

