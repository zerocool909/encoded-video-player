/* Encoded Video Player */
(function () {
  'use strict';

  const video = document.getElementById('video');
  const bigPlay = document.getElementById('bigPlay');
  const stageOverlay = document.getElementById('stageOverlay');
  const playBtn = document.getElementById('playBtn');
  const iconPlay = document.querySelector('.icon-play');
  const iconPause = document.querySelector('.icon-pause');
  const muteBtn = document.getElementById('muteBtn');
  const volWave = document.getElementById('volWave');
  const volume = document.getElementById('volume');
  const seek = document.getElementById('seek');
  const progressBuffer = document.getElementById('progressBuffer');
  const timeLabel = document.getElementById('timeLabel');
  const speed = document.getElementById('speed');
  const pipBtn = document.getElementById('pipBtn');
  const fsBtn = document.getElementById('fsBtn');
  const fileInput = document.getElementById('fileInput');
  const urlBtn = document.getElementById('urlBtn');
  const urlModal = document.getElementById('urlModal');
  const urlInput = document.getElementById('urlInput');
  const urlCancel = document.getElementById('urlCancel');
  const urlLoad = document.getElementById('urlLoad');
  const videoTitle = document.getElementById('videoTitle');
  const videoSubtitle = document.getElementById('videoSubtitle');

  const tabs = document.querySelectorAll('.tab');
  const tabDetails = document.getElementById('tab-details');
  const tabCompression = document.getElementById('tab-compression');
  const tabLibrary = document.getElementById('tab-library');

  const sCodec = document.getElementById('sCodec');
  const sRes = document.getElementById('sRes');
  const sDur = document.getElementById('sDur');
  const sFps = document.getElementById('sFps');
  const sSize = document.getElementById('sSize');
  const sBitrate = document.getElementById('sBitrate');

  const cRaw = document.getElementById('cRaw');
  const cEnc = document.getElementById('cEnc');
  const cRatio = document.getElementById('cRatio');
  const cSaved = document.getElementById('cSaved');
  const ratioFill = document.getElementById('ratioFill');

  const libList = document.getElementById('libList');
  const libGrid = document.getElementById('libGrid');

  // Library entries
  const LIBRARY = [
    { id: 'base', title: 'Base Source', file: 'assets/videos/base.mp4', codec: 'H.264', res: '1280×720', size: 3653366, dur: 6.0, fps: 30, bitrate: 4871154, desc: 'High-quality CRF 18 source' },
    { id: 'compressed', title: 'Compressed', file: 'assets/videos/compressed.mp4', codec: 'H.264', res: '854×480', size: 251480, dur: 6.016, fps: 30, bitrate: 334414, desc: 'CRF 32 · 480p · 64kbps audio' },
    { id: 'hevc', title: 'HEVC (H.265)', file: 'assets/videos/hevc.mp4', codec: 'HEVC', res: '854×480', size: 361480, dur: 6.016, fps: 30, bitrate: 480691, desc: 'libx265 · CRF 28' },
    { id: 'vp9', title: 'VP9 WebM', file: 'assets/videos/webm-vp9.webm', codec: 'VP9', res: '854×480', size: 709262, dur: 6.024, fps: 30, bitrate: 941915, desc: 'libvpx-vp9 · CRF 35' },
  ];

  let current = null;
  let objectUrl = null;

  function fmtTime(t) {
    if (!isFinite(t)) return '0:00';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return m + ':' + String(s).padStart(2, '0');
  }
  function fmtBytes(b) {
    if (!b) return '—';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function fmtBitrate(b) {
    if (!b) return '—';
    if (b < 1000) return b + ' bps';
    if (b < 1e6) return (b / 1e3).toFixed(0) + ' kbps';
    return (b / 1e6).toFixed(2) + ' Mbps';
  }

  function setPlayingState(playing) {
    iconPlay.style.display = playing ? 'none' : '';
    iconPause.style.display = playing ? '' : 'none';
    stageOverlay.classList.toggle('hidden', playing);
  }

  function togglePlay() {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  playBtn.addEventListener('click', togglePlay);
  bigPlay.addEventListener('click', togglePlay);
  video.addEventListener('click', togglePlay);
  video.addEventListener('play', () => setPlayingState(true));
  video.addEventListener('pause', () => setPlayingState(false));
  video.addEventListener('ended', () => setPlayingState(false));

  video.addEventListener('timeupdate', () => {
    if (video.duration) {
      seek.value = (video.currentTime / video.duration) * 1000;
      timeLabel.textContent = fmtTime(video.currentTime) + ' / ' + fmtTime(video.duration);
    }
  });

  seek.addEventListener('input', () => {
    if (video.duration) video.currentTime = (seek.value / 1000) * video.duration;
  });

  video.addEventListener('progress', () => {
    if (video.buffered.length && video.duration) {
      const end = video.buffered.end(video.buffered.length - 1);
      progressBuffer.style.width = (end / video.duration * 100) + '%';
    }
  });

  volume.addEventListener('input', () => {
    video.volume = volume.value;
    video.muted = (volume.value == 0);
    updateMuteIcon();
  });
  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (video.muted) volume.value = 0; else volume.value = video.volume || 1;
    updateMuteIcon();
  });
  function updateMuteIcon() {
    if (volWave) volWave.style.display = video.muted ? 'none' : '';
  }

  speed.addEventListener('change', () => { video.playbackRate = parseFloat(speed.value); });

  fsBtn.addEventListener('click', () => {
    const stage = document.getElementById('videoStage');
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen && stage.requestFullscreen();
  });

  pipBtn.addEventListener('click', async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (document.pictureInPictureEnabled) await video.requestPictureInPicture();
    } catch (e) { /* ignore */ }
  });

  // Tabs
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    const name = t.dataset.tab;
    tabDetails.classList.toggle('hidden', name !== 'details');
    tabCompression.classList.toggle('hidden', name !== 'compression');
    tabLibrary.classList.toggle('hidden', name !== 'library');
  }));

  function updateDetails(meta) {
    sCodec.textContent = meta.codec || '—';
    sRes.textContent = meta.res || '—';
    sDur.textContent = (meta.dur ? meta.dur.toFixed(2) + 's' : '—');
    sFps.textContent = meta.fps ? meta.fps + ' fps' : '—';
    sSize.textContent = fmtBytes(meta.size);
    sBitrate.textContent = fmtBitrate(meta.bitrate);
  }

  function updateCompression(meta) {
    // raw estimate: w*h*fps*dur*3
    let raw = null;
    if (meta.res && meta.fps && meta.dur) {
      const parts = meta.res.split('×');
      const w = parseInt(parts[0]); const h = parseInt(parts[1]);
      if (w && h) raw = w * h * meta.fps * meta.dur * 3;
    }
    cRaw.textContent = raw ? fmtBytes(raw) : '—';
    cEnc.textContent = fmtBytes(meta.size);
    if (raw && meta.size) {
      const ratio = raw / meta.size;
      cRatio.textContent = ratio.toFixed(1) + ' : 1';
      const saved = (1 - meta.size / raw) * 100;
      cSaved.textContent = saved.toFixed(1) + '%';
      ratioFill.style.width = Math.min(100, (meta.size / raw) * 100) + '%';
    } else {
      cRatio.textContent = '—';
      cSaved.textContent = '—';
      ratioFill.style.width = '0%';
    }
  }

  function loadEntry(entry, isFile) {
    current = entry;
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    let src = entry.file;
    if (isFile && entry.fileObj) {
      objectUrl = URL.createObjectURL(entry.fileObj);
      src = objectUrl;
    }
    video.src = src;
    video.load();
    videoTitle.textContent = entry.title;
    videoSubtitle.textContent = entry.desc || (entry.codec + ' · ' + entry.res);
    updateDetails(entry);
    updateCompression(entry);
    // highlight
    document.querySelectorAll('.lib-item').forEach(el => el.classList.toggle('active', el.dataset.id === entry.id));
  }

  function makeLibItem(entry) {
    const li = document.createElement('li');
    li.className = 'lib-item';
    li.dataset.id = entry.id;
    li.innerHTML = `
      <div class="lib-thumb">${entry.codec}</div>
      <div class="lib-info">
        <div class="lib-name">${entry.title}</div>
        <div class="lib-sub">${entry.res} · ${fmtBytes(entry.size)}</div>
      </div>`;
    li.addEventListener('click', () => loadEntry(entry));
    return li;
  }

  function makeLibCard(entry) {
    const card = document.createElement('div');
    card.className = 'lib-card';
    card.innerHTML = `
      <div class="lib-card-thumb">${entry.codec} · ${entry.res}</div>
      <div class="lib-card-body">
        <div class="lib-card-title">${entry.title}</div>
        <div class="lib-card-meta">${fmtBytes(entry.size)} · ${fmtBitrate(entry.bitrate)} · ${entry.dur.toFixed(1)}s</div>
      </div>`;
    card.addEventListener('click', () => { loadEntry(entry); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    return card;
  }

  // Init library
  LIBRARY.forEach(e => {
    libList.appendChild(makeLibItem(e));
    libGrid.appendChild(makeLibCard(e));
  });

  // File input
  fileInput.addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    // try to get metadata via video element
    const tmp = document.createElement('video');
    tmp.preload = 'metadata';
    tmp.src = url;
    tmp.addEventListener('loadedmetadata', () => {
      const entry = {
        id: 'file-' + Date.now(),
        title: f.name,
        file: null,
        fileObj: f,
        codec: (f.type || 'unknown').replace('video/', '').toUpperCase() || 'FILE',
        res: tmp.videoWidth + '×' + tmp.videoHeight,
        size: f.size,
        dur: tmp.duration,
        fps: 30,
        bitrate: Math.round(f.size * 8 / tmp.duration),
        desc: 'Local file · ' + fmtBytes(f.size),
      };
      LIBRARY.push(entry);
      libList.appendChild(makeLibItem(entry));
      libGrid.appendChild(makeLibCard(entry));
      loadEntry(entry, true);
      URL.revokeObjectURL(url);
    });
    tmp.load();
  });

  // Drag & drop
  const stage = document.getElementById('videoStage');
  stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.style.outline = '2px dashed var(--accent-2)'; });
  stage.addEventListener('dragleave', () => { stage.style.outline = ''; });
  stage.addEventListener('drop', (e) => {
    e.preventDefault(); stage.style.outline = '';
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f && f.type.startsWith('video/')) {
      fileInput.files = e.dataTransfer.files;
      fileInput.dispatchEvent(new Event('change'));
    }
  });

  // URL modal
  urlBtn.addEventListener('click', () => { urlModal.classList.remove('hidden'); urlInput.focus(); });
  urlCancel.addEventListener('click', () => urlModal.classList.add('hidden'));
  urlLoad.addEventListener('click', () => {
    const u = urlInput.value.trim();
    if (!u) return;
    const entry = {
      id: 'url-' + Date.now(),
      title: u.split('/').pop() || 'Remote video',
      file: u,
      codec: 'REMOTE',
      res: '—',
      size: 0,
      dur: 0,
      fps: 0,
      bitrate: 0,
      desc: 'Loaded from URL',
    };
    // probe metadata
    const tmp = document.createElement('video');
    tmp.preload = 'metadata';
    tmp.crossOrigin = 'anonymous';
    tmp.src = u;
    tmp.addEventListener('loadedmetadata', () => {
      entry.res = tmp.videoWidth + '×' + tmp.videoHeight;
      entry.dur = tmp.duration;
      entry.size = 0;
      updateDetails(entry);
      updateCompression(entry);
      videoTitle.textContent = entry.title;
      videoSubtitle.textContent = entry.desc;
    });
    LIBRARY.push(entry);
    libList.appendChild(makeLibItem(entry));
    libGrid.appendChild(makeLibCard(entry));
    loadEntry(entry);
    urlModal.classList.add('hidden');
  });
  urlModal.addEventListener('click', (e) => { if (e.target === urlModal) urlModal.classList.add('hidden'); });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    switch (e.key) {
      case ' ': e.preventDefault(); togglePlay(); break;
      case 'ArrowLeft': video.currentTime = Math.max(0, video.currentTime - 5); break;
      case 'ArrowRight': video.currentTime = Math.min(video.duration || 0, video.currentTime + 5); break;
      case 'ArrowUp': video.volume = Math.min(1, video.volume + 0.1); volume.value = video.volume; break;
      case 'ArrowDown': video.volume = Math.max(0, video.volume - 0.1); volume.value = video.volume; break;
      case 'f': case 'F': fsBtn.click(); break;
      case 'm': case 'M': muteBtn.click(); break;
    }
  });

  // Auto-load first sample
  loadEntry(LIBRARY[0]);
})();
