# @umac-js/image

## 2.4.0

### Minor Changes

- [#2](https://github.com/angelespejo/umac/pull/2) [`b3162d3`](https://github.com/angelespejo/umac/commit/b3162d337e19ce255daede716f0798f344cd663f) Thanks [@angelespejo](https://github.com/angelespejo)! - # Add `umac image remove-bg`

  New `@umac-js/image` plugin with the `image` command (`img` alias) to remove image backgrounds using Apple's Vision framework on macOS 14 (Sonoma) or later.

  - `umac image remove-bg <input> [output]` writes a transparent PNG.
  - By default the output is saved next to the input as `<name>-no-bg.png`.
  - Accepts a positional output path or `-o, --output <path>`.
  - Validates the input image, macOS version and `.png` output extension, and reports readable errors.
  - Supports `--json` output with the resolved input and output paths.
