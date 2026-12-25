# Clip Compressor

A local-first video clip compressor built with React 19, Vite, TypeScript, and
Astryx. Clip Compressor only opens files you already have on your device. It
does not download, mirror, re-host, automate, or bundle a downloader.

## Getting source clips

To try the compressor you need a source clip. The community-maintained
[awesome-video-downloaders](https://github.com/antonio-orionus/awesome-video-downloaders)
list indexes user-facing apps for downloading video and audio that you have the
right to use. Pick an app for your platform, download a clip, then bring it back
here.

A few headline apps from the list:

| App | Platform | What it is |
| --- | --- | --- |
| [Arroxy](https://github.com/antonio-orionus/Arroxy) | Windows, macOS, Linux | Open-source desktop downloader with a built-in browser, playlists, and trim. |
| [ytDownloader](https://github.com/aandrew-me/ytDownloader) | Windows, macOS, Linux | Desktop app for downloading video and audio from hundreds of sites. |
| [YTSage](https://github.com/oop7/YTSage) | Windows, macOS, Linux | PySide6 YouTube downloader with quality, audio, subtitle, and metadata tools. |

### Workflow: download -> load -> inspect -> compress

1. **Download** — Use the curated list or one of the apps above to save a clip
   you have permission to use.
2. **Load** — Open the downloaded file in Clip Compressor. The file stays on
   your device.
3. **Inspect** — Check the clip's format, size, and resolution before changing
   it.
4. **Compress** — Choose a smaller target and save the compressed copy.

The list is a community resource rather than an API. The app links to project
pages and makes no network calls at load time, so it keeps working if the list
is renamed, archived, or temporarily unreachable. If a link moves, update
`CURATED_LIST_URL` and `HEADLINE_APPS` in `src/pages/VideoCompressor.tsx` and the
table above.

## Keyboard shortcuts

The player is fully keyboard operable. Press `?` anywhere on the page to open
the shortcut help overlay: it is a modal dialog (`role="dialog"`,
`aria-modal="true"`) that keeps focus inside while it is open, closes on Escape
or a click on the backdrop, and hands focus back to whatever had it before.

| Key | Action |
| --- | --- |
| `Space` / `K` | Play or pause |
| `←` / `→` | Seek back or forward 5 seconds |
| `↑` / `↓` | Volume up or down |
| `M` | Mute or unmute |
| `F` | Fullscreen |
| `P` | Picture-in-picture |
| `?` | Show the shortcut help |

The same list lives in `PLAYER_SHORTCUTS` (`src/components/ShortcutHelpOverlay.tsx`),
so the overlay and this table stay in step.

## Terms and local law

You are responsible for complying with each site's terms of service and the
copyright and other laws where you live. Only download clips you have the right
to use. This project links to third-party apps; it does not host, mirror,
control, or endorse them.

## Run locally

```bash
npm install --no-bin-links
npm run dev
```

## Verify

```bash
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run
node node_modules/vite/bin/vite.js build
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs doctor --built dist
```
