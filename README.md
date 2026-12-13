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
```

## License

MIT
