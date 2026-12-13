# Encoded Video Player

A beautiful, browser-based video player for **compressed and encoded** video. Drop in any encoded file (H.264, HEVC/H.265, VP9, AV1, …) and get instant playback with rich codec, bitrate and compression analytics.

## Features

- Custom control surface: play/pause, seek, volume, mute, speed, PiP, fullscreen
- Drag-and-drop / file picker / URL loading
- Codec, resolution, duration, frame rate, file size and bitrate details
- Compression analytics: raw (uncompressed) estimate vs encoded size, ratio and space saved
- Curated sample library (H.264, HEVC, VP9) generated with ffmpeg
- Keyboard shortcuts
- Responsive, dark glassmorphic UI with reduced-motion support
- A "getting source clips" pointer to a curated downloader list, for visitors who arrive without a file

## Getting source clips

The player can only open files you already have — it never downloads, mirrors or fetches a clip for you. Bring your own recording, or get one with a downloader app you run yourself.

### Workflow: download → load → inspect → compress

1. **Download** a clip you are allowed to use, using a downloader app you choose and run outside this page.
2. **Load** it into the player: drop the file on the player, use *Open file*, or paste a direct file URL with *Load URL*.
3. **Inspect** the Details panel for codec, resolution, duration, frame rate, file size and bitrate.
4. **Compress** with the *Compress video* button to re-encode the clip locally in the browser, then compare the ratio and the space saved.

### Where to find downloader apps

Start with the curated list: **[awesome-video-downloaders](https://github.com/antonio-orionus/awesome-video-downloaders)** — a community-maintained index of downloader apps for desktop, mobile and the web.

Two or three headline apps from that list, as starting points:

| App | Platform | Notes |
| --- | --- | --- |
| [yt-dlp](https://github.com/yt-dlp/yt-dlp) | CLI — Windows, macOS, Linux | Actively maintained command-line tool; pick the format and quality explicitly. |
| [Cobalt](https://cobalt.tools/) | Web — any modern browser | Paste a link, choose a quality, save the file. |
| [4K Video Downloader+](https://www.4kdownload.com/) | Desktop — Windows, macOS, Linux | GUI app for saving clips at a chosen resolution. |

Those links are references only. This repository ships no downloader code, embeds nothing and makes no network calls at page load, so the page keeps working offline and the samples still load when the external list is unreachable. If the list is renamed, moved or archived, look it up by name — the page uses a plain anchor, not an API.

### Get a clip with the helper

`tools/get-clip.mjs` wraps yt-dlp for you: it downloads one clip into `clips/`, serves this folder locally, and opens the player with that clip already loaded.

Requires Node 18+, [yt-dlp](https://github.com/yt-dlp/yt-dlp) and ffmpeg on your PATH. Use a current yt-dlp: YouTube changes often and old releases fail with "The page needs to be reloaded" (`pipx upgrade yt-dlp`, or `yt-dlp -U` for the binary). A Python 3.9 environment caps pip at an outdated yt-dlp.

```bash
node tools/get-clip.mjs "https://example.com/watch?v=…"
# 720p cap by default; other options:
node tools/get-clip.mjs "…" --height 1080
node tools/get-clip.mjs "…" --out ~/clips --port 9000 --no-open
```

The helper runs outside the page and does the downloading itself; the site stays static. It also works with any static server if you pass the file to the page directly: `index.html?src=clips/your-clip.mp4` loads that clip on start, provided the server allows range requests.

### Terms and local law

You are responsible for every clip you download. Check each site's terms of service, and the copyright and other laws where you live, before downloading; only use clips you have the right to use. This project makes no claim that any particular site or file can or should be downloaded, and it does not help bypass paywalls, logins or DRM.

## Run locally

No build step required. Serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8080
```

Then open http://localhost:8080.

## Project structure

```
index.html   # markup
styles.css    # styling
app.js        # player logic
assets/videos # sample encoded videos
tools/get-clip.mjs # optional: download a clip and open it in the player
```

## License

MIT
