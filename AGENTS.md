# AGENTS.md

This project is generated from the Factory Local **node-spa** template:
React 19 + Vite + TypeScript + Astryx.

## UI standard (mandatory)

Every screen must be built with **Astryx** (`@astryxdesign/core`). Astryx is
already installed and wired up in `src/main.tsx`; do not replace it with another
UI library or hand-rolled markup.

The local CLI is invoked through Node (bin links are disabled in this workspace):

```bash
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs build "<page purpose>"
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs template <name> --type page src/pages/<Name>.tsx
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs component <Name>
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs doctor --built dist
```

Start each page from an Astryx page template, keep its frame/spacing, and replace
its content. Read `astryx component <Name>` before using a component. Use layout
components (`VStack`, `HStack`, `Grid`, `Card`, `Section`) instead of raw
`<div>`/`<span>`, and tokens instead of raw hex/px values.

## Build and verify

Bin links are disabled in this workspace, so run tools through `node`:

```bash
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run
node node_modules/vite/bin/vite.js build   # -> dist/
```

Do not delete or weaken the tests in `src/App.test.tsx`. Add tests for new
behavior. Keep client-side data local to the app; there is no backend in this
profile.

## Notes from this project

- Astryx `Dialog` renders a native `<dialog>` and calls `showModal()`, which
  jsdom does not implement, so a modal built on it throws under Vitest. Modal
  surfaces here are built from Astryx layout components (`Center` as the
  backdrop, `Card`/`VStack`/`HStack`/`List` for content) carrying
  `role="dialog"` and `aria-modal="true"`: see
  `src/components/ShortcutHelpOverlay.tsx`.
- Escape-to-close, backdrop click, the Tab focus trap and returning focus to the
  opener live in that component and are covered by `src/App.test.tsx`.
- Astryx `Slider` and `FileInput` mount the gesture host, which writes a
  `<style>` rule jsdom cannot parse and logs a console error, so the player uses
  native range inputs to stay console-clean. Keep that in mind before swapping
  in `Slider`.
- Shortcut data lives in `PLAYER_SHORTCUTS`; the overlay, the player's key
  handler and the README table all mirror that list.
