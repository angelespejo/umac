---
title: Display
description: "Control display brightness and keyboard backlight brightness on macOS."
order: 6
pageClass: plugin-page
---

![umac banner](/banner.png)

# Display

`@umac-js/display` controls screen brightness and the built-in keyboard backlight from the terminal or TypeScript. It can read and set brightness levels, step brightness up or down, turn the keyboard backlight on/off and toggle automatic keyboard brightness.

## Features

- Get and set display brightness (0-100%) for the main display or a specific display.
- Increase or decrease display brightness by percentage points.
- Get and set keyboard backlight brightness, turn it off or set it to maximum.
- Enable or disable automatic keyboard backlight brightness.
- List displays (name, resolution, controllability, brightness) and backlit keyboards.

## Requirements

- macOS.
- Uses Apple private frameworks (`DisplayServices` and `CoreBrightness`). These APIs work on modern macOS versions but are undocumented and may change in future releases.
- External displays are only controllable if macOS exposes a brightness slider for them.
- A backlit built-in keyboard is required for keyboard backlight commands.

## Documentation

- [CLI reference](/plugins/display/cli)
- [Library reference](/plugins/display/library)
