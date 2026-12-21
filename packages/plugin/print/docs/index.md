---
title: Print
description: "List printers, submit print jobs, check status and cancel jobs with CUPS."
order: 24
pageClass: plugin-page
---

![umac banner](/banner.png)

# Print

`@umac-js/print` wraps macOS CUPS utilities (`lpstat`, `lp` and `cancel`) to list printers, submit print jobs with common options, inspect the print queue and cancel jobs.

## Features

- List configured printers and the default destination.
- Submit files with printer, copies, landscape and duplex options.
- List queued print jobs.
- Show printer status.
- Cancel a job or all queued jobs.

## Requirements

- macOS.
- CUPS configured with at least one printer for printing commands.

## Documentation

- [CLI reference](/plugins/print/cli)
- [Library reference](/plugins/print/library)
