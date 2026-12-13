#!/usr/bin/env node
// Downloads a clip with yt-dlp, then serves this folder and opens the player
// with the clip already loaded (?src=). Runs locally, outside the page.

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.ogv': 'video/ogg',
  '.woff2': 'font/woff2',
};

function usage(code = 0) {
  console.log(`Usage: node tools/get-clip.mjs <url> [options]

Downloads a clip you have the right to use, then opens it in the player.

Options:
  --height <px>   cap the video height (default 720)
  --out <dir>     download folder (default clips/)
  --port <n>      local server port (default 8123, picks a free one if busy)
  --no-open       do not open a browser, just print the URL
  -h, --help      show this message

Requires yt-dlp and ffmpeg on PATH (set YTDLP to use another yt-dlp binary).`);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = { url: null, height: 720, out: path.join(ROOT, 'clips'), port: 8123, open: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') usage(0);
    else if (a === '--no-open') opts.open = false;
    else if (a === '--height') opts.height = Number(argv[++i]);
    else if (a === '--out') opts.out = path.resolve(argv[++i] || '');
    else if (a === '--port') opts.port = Number(argv[++i]);
    else if (a.startsWith('-')) {
      console.error(`Unknown option: ${a}`);
      usage(1);
    } else if (!opts.url) opts.url = a;
    else {
      console.error('Only one URL at a time.');
      process.exit(1);
    }
  }
  if (!opts.url) usage(1);
  if (!Number.isFinite(opts.height) || opts.height < 144) {
    console.error('--height must be a number of at least 144.');
    process.exit(1);
  }
  return opts;
}

function ytdlp() {
  return process.env.YTDLP || 'yt-dlp';
}

function checkYtdlp() {
  const probe = spawnSync(ytdlp(), ['--version'], { stdio: 'ignore' });
  if (probe.error || probe.status !== 0) {
    console.error(`yt-dlp was not found${process.env.YTDLP ? ` (${process.env.YTDLP})` : ''}.`);
    console.error('Install it, then run this again:');
    console.error('  pipx install yt-dlp        # or: pip install --user yt-dlp');
    console.error('  brew install yt-dlp        # macOS');
    console.error('  winget install yt-dlp      # Windows');
    console.error('ffmpeg must be on PATH too, so separate audio and video can be merged.');
    process.exit(1);
  }
}

function download(opts) {
  fs.mkdirSync(opts.out, { recursive: true });
  const args = [
    '--no-playlist',
    '--newline',
    '--merge-output-format', 'mp4',
    '-f', `bv*[ext=mp4][height<=${opts.height}]+ba[ext=m4a]/b[ext=mp4][height<=${opts.height}]/b`,
    '-o', path.join(opts.out, '%(title).80B [%(id)s].%(ext)s'),
    opts.url,
  ];
  console.log(`Downloading (max ${opts.height}p) into ${path.relative(ROOT, opts.out) || '.'}:\n`);
  const result = spawnSync(ytdlp(), args, { stdio: 'inherit' });
  if (result.status !== 0) {
    console.error('\nyt-dlp failed. Check the URL and that you are allowed to download it.');
    process.exit(result.status || 1);
  }
}

function newestClip(dir) {
  const exts = new Set(['.mp4', '.webm', '.mkv', '.mov', '.m4v']);
  let best = null;
  for (const name of fs.readdirSync(dir)) {
    if (!exts.has(path.extname(name).toLowerCase())) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (!st.isFile()) continue;
    if (!best || st.mtimeMs > best.mtimeMs) best = { name, full, mtimeMs: st.mtimeMs };
  }
  return best;
}

// Static server for ROOT with byte ranges, so the player can seek the clip.
function startServer(port) {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { pathname = '/'; }
    let file = path.resolve(ROOT, '.' + pathname);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
    try {
      if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    } catch { res.writeHead(404).end('Not found'); return; }

    let st;
    try { st = fs.statSync(file); } catch { res.writeHead(404).end('Not found'); return; }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.setHeader('Content-Type', type);
    res.setHeader('Accept-Ranges', 'bytes');

    const range = /^bytes=(\d*)-(\d*)$/.exec((req.headers.range || '').trim());
    if (range) {
      let start = range[1] === '' ? null : Number(range[1]);
      let end = range[2] === '' ? null : Number(range[2]);
      if (start === null) {
        const tail = end || 0;
        start = Math.max(0, st.size - tail);
        end = st.size - 1;
      } else if (end === null || end >= st.size) {
        end = st.size - 1;
      }
      if (start >= st.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }).end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${st.size}`,
        'Content-Length': end - start + 1,
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, { 'Content-Length': st.size });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });

  return new Promise((resolve, reject) => {
    let attempt = 0;
    const tryListen = (p) => {
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE' && p !== 0 && attempt < 10) {
          attempt += 1;
          tryListen(p + 1);
        } else reject(err);
      });
      server.listen(p, '127.0.0.1', () => resolve(server.address().port));
    };
    tryListen(port);
  });
}

function openBrowser(url) {
  const cmd = process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin'
      ? ['open', [url]]
      : ['xdg-open', [url]];
  const child = spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log(`Open this URL yourself: ${url}`));
  child.unref();
}

const opts = parseArgs(process.argv.slice(2));
checkYtdlp();
download(opts);

const clip = newestClip(opts.out);
if (!clip) {
  console.error(`No video file was written to ${opts.out}.`);
  process.exit(1);
}

const port = await startServer(opts.port);
const rel = path.relative(ROOT, clip.full).split(path.sep).join('/');
const url = `http://127.0.0.1:${port}/?src=${encodeURIComponent(rel)}`;

console.log(`\nSaved: ${clip.full}`);
console.log(`Player: ${url}`);
console.log('Leave this running and press Ctrl+C to stop the server.');

if (opts.open) openBrowser(url);

process.on('SIGINT', () => {
  console.log('\nStopping server.');
  process.exit(0);
});
