---
name: astryx
type: repo
agent: CodeActAgent
triggers:
- astryx
- ui
- page
- component
- design
- style
- theme
- layout
---

# Astryx is the mandatory UI standard in this repository

This project builds every screen with Astryx (`@astryxdesign/core`), a design
system and React UI library. Never hand-roll UI markup.

The CLI is installed locally. Run it with:

```bash
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs <command>
```

Workflow for every page:

1. `... astryx build "<what the page is for>"` — names the template to start from.
2. `... astryx template <name> --type page src/pages/<Name>.tsx` — scaffold it, then
   replace its content while keeping its frame, gap and padding.
3. `... astryx component <Name>` — read props before using a component.
   `... astryx template <Block>` prints a block example for a part the page lacks.

Rules:

- Scaffold to `.tsx`; this app is TypeScript. Do not add TypeScript type imports to
  `.jsx` files.
- No raw `<div>`/`<span>` for layout: use `VStack`, `HStack`, `Grid`, `Card`,
  `Section`, `Text`, `Heading`, `Button`, `Icon`, `Badge`, `Divider`.
- Style with component props first, then token-backed Tailwind utilities. No raw
  hex colors or arbitrary `px` values.
- Before finishing, run `... astryx doctor --built dist` after a build, and
  re-read each page you changed to remove any raw markup or hardcoded values.
