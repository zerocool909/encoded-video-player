/* Encoded Video Player - SOTA 9-state, WCAG 2.2 AA */
(function () {
  'use strict';

  var video = document.getElementById('video');
  var stage = document.getElementById('videoStage');
  var bigPlay = document.getElementById('bigPlay');
  var stageOverlay = document.getElementById('stageOverlay');
  var playBtn = document.getElementById('playBtn');
  var iconPlay = document.querySelector('.icon-play');
  var iconPause = document.querySelector('.icon-pause');
  var muteBtn = document.getElementById('muteBtn');
  var volWave = document.getElementById('volWave');
  var volume = document.getElementById('volume');
  var seek = document.getElementById('seek');
  var seekStatus = document.getElementById('seekStatus');
  var progressBuffer = document.getElementById('progressBuffer');
  var timeLabel = document.getElementById('timeLabel');
  var speed = document.getElementById('speed');
  var pipBtn = document.getElementById('pipBtn');
  var fsBtn = document.getElementById('fsBtn');
  var fileInput = document.getElementById('fileInput');
  var urlBtn = document.getElementById('urlBtn');
  var urlModal = document.getElementById('urlModal');
  var urlInput = document.getElementById('urlInput');
  var urlErr = document.getElementById('urlErr');
  var urlCancel = document.getElementById('urlCancel');
  var urlLoad = document.getElementById('urlLoad');
  var videoTitle = document.getElementById('videoTitle');
  var videoSubtitle = document.getElementById('videoSubtitle');
  var playerStatus = document.getElementById('playerStatus');
  var playerStatusTitle = document.getElementById('playerStatusTitle');
  var playerStatusText = document.getElementById('playerStatusText');
  var playerError = document.getElementById('playerError');
  var playerErrorText = document.getElementById('playerErrorText');
  var tabDetails = document.getElementById('tab-details');
  var tabCompression = document.getElementById('tab-compression');
  var tabLibrary = document.getElementById('tab-library');
  var statsGrid = document.getElementById('statsGrid');
  var ratioBar = document.getElementById('ratioBar');
  var libList = document.getElementById('libList');
  var libGrid = document.getElementById('libGrid');
  var libraryStatus = document.getElementById('libraryStatus');

  var sCodec = document.getElementById('sCodec');
  var sRes = document.getElementById('sRes');
  var sDur = document.getElementById('sDur');
  var sFps = document.getElementById('sFps');
  var sSize = document.getElementById('sSize');
  var sBitrate = document.getElementById('sBitrate');
  var cRaw = document.getElementById('cRaw');
  var cEnc = document.getElementById('cEnc');
  var cRatio = document.getElementById('cRatio');
  var cSaved = document.getElementById('cSaved');
  var ratioFill = document.getElementById('ratioFill');
  var chipCodec = document.getElementById('chipCodec');
  var chipRes = document.getElementById('chipRes');
  var chipBitrate = document.getElementById('chipBitrate');

  var LIBRARY = [
    { id: 'base', title: 'Base Source', file: 'assets/videos/base.mp4', codec: 'H.264', res: '1280×720', size: 3653366, dur: 6.0, fps: 30, bitrate: 4871154, desc: 'High-quality CRF 18 source' },
    { id: 'compressed', title: 'Compressed', file: 'assets/videos/compressed.mp4', codec: 'H.264', res: '854×480', size: 251480, dur: 6.016, fps: 30, bitrate: 334414, desc: 'CRF 32 · 480p · 64kbps audio' },
    { id: 'hevc', title: 'HEVC (H.265)', file: 'assets/videos/hevc.mp4', codec: 'HEVC', res: '854×480', size: 361480, dur: 6.016, fps: 30, bitrate: 480691, desc: 'libx265 · CRF 28' },
    { id: 'vp9', title: 'VP9 WebM', file: 'assets/videos/webm-vp9.webm', codec: 'VP9', res: '854×480', size: 709262, dur: 6.024, fps: 30, bitrate: 941915, desc: 'libvpx-vp9 · CRF 35' },
  ];

  var current = null;
  var objectUrl = null;
  var lastFocus = null;
  var cz = { running: false, cancelled: false, blob: null, url: null, el: null, rec: null, ctx: null };
  var czNodes = {};

  function fmtTime(t) {
    if (!isFinite(t) || t < 0) return '0:00';
    var m = Math.floor(t / 60);
    var s = Math.floor(t % 60);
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
  function clampPct(v) { return Math.max(0, Math.min(100, v)); }

  /* ---------- State helpers: loading / error / empty / skeleton ---------- */
  var czStart, czCancel, czDownload, czSource, czOriginal, czTarget, czOutput;
  var czProgressWrap, czProgress, czProgressFill, czProgressText, czResult, czError;

  function updateCompressPlan() {
    if (!czStart) return;
    var srcW = video.videoWidth || 0;
    var srcH = video.videoHeight || 0;
    if ((!srcW || !srcH) && current && current.res) {
      var p = String(current.res).split('×');
      srcW = parseInt(p[0], 10) || 0; srcH = parseInt(p[1], 10) || 0;
    }
    var ready = !!(current && (video.duration || (current.dur || 0)));
    czStart.disabled = !ready || cz.running;
    if (!ready) {
      czSource.textContent = '—'; czOriginal.textContent = '—';
      czTarget.textContent = '—'; czOutput.textContent = '—';
      return;
    }
    var spec = compressPlan(srcW || 1280, srcH || 720, video.duration || current.dur || 6);
    czSource.textContent = (current.codec || 'video') + ' · ' + (srcW || '?') + '×' + (srcH || '?');
    czOriginal.textContent = fmtBytes(spec.srcBytes);
    czTarget.textContent = 'about ' + fmtBytes(spec.expected);
    czOutput.textContent = spec.w + '×' + spec.h + ' · ' + Math.round(spec.bitrate / 1000) + ' kbps · WebM';
  }

  function setLoading(on, label) {
    stage.classList.toggle('is-loading', on);
    stage.setAttribute('data-loading-label', label || 'Loading video…');
    video.setAttribute('aria-busy', on ? 'true' : 'false');
    tabDetails.setAttribute('aria-busy', on ? 'true' : 'false');
    tabCompression.setAttribute('aria-busy', on ? 'true' : 'false');
    if (on) {
      playerStatusTitle.textContent = 'Loading video…';
      playerStatusText.textContent = 'Reading container metadata and preparing playback.';
      playerStatus.hidden = false;
      playerStatus.classList.remove('is-error');
      playerStatus.classList.add('is-empty');
      // skeleton occupies stats grid region size (no CLS shift of final grid)
      if (statsGrid && !statsGrid.querySelector('.skeleton')) {
        var sk = document.createElement('div');
        sk.className = 'skeleton';
        sk.setAttribute('aria-hidden', 'true');
        sk.dataset.skeleton = '1';
        statsGrid.appendChild(sk);
      }
      playerError.hidden = true;
    } else {
      var s = statsGrid.querySelector('[data-skeleton="1"]');
      if (s) s.remove();
    }
  }
  function setReady(title) {
    setLoading(false);
    updateCompressPlan();
    playerStatusTitle.textContent = title ? ('Now playing: ' + title) : 'Video ready.';
    playerStatusText.textContent = 'Use Space to play or pause, arrow keys to seek and adjust volume.';
    playerStatus.hidden = false;
    playerStatus.classList.remove('is-error');
    playerStatus.classList.add('is-empty');
    playerError.hidden = true;
  }
  function setError(msg) {
    setLoading(false);
    playerStatus.hidden = true;
    playerError.hidden = false;
    playerErrorText.textContent = msg || 'The file may use an unsupported codec or the link may be unavailable. Try another sample or file.';
  }
  function setEmpty() {
    setLoading(false);
    playerStatus.hidden = false;
    playerStatusTitle.textContent = 'No video loaded yet.';
    playerStatusText.textContent = 'Choose a sample below, drop a file onto the player, or load a URL. No clip yet? The samples section links a curated list of downloader apps.';
    playerStatus.classList.add('is-empty');
    playerError.hidden = true;
  }

  function setPlayingState(playing) {
    if (iconPlay) iconPlay.style.display = playing ? 'none' : '';
    if (iconPause) iconPause.style.display = playing ? '' : 'none';
    stageOverlay.classList.toggle('hidden', playing);
    playBtn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    bigPlay.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
  }
  function togglePlay() {
    if (!video.getAttribute('src')) { setEmpty(); return; }
    if (video.paused) {
      var p = video.play();
      if (p && p.catch) p.catch(function () { setError('Playback was blocked or the codec is unsupported. Press play again or try another file.'); });
    } else video.pause();
  }

  playBtn.addEventListener('click', togglePlay);
  bigPlay.addEventListener('click', togglePlay);
  video.addEventListener('click', togglePlay);
  video.addEventListener('play', function () { setPlayingState(true); });
  video.addEventListener('pause', function () { setPlayingState(false); });
  video.addEventListener('ended', function () { setPlayingState(false); });
  video.addEventListener('loadedmetadata', function () {
    if (current) setReady(current.title);
    seek.setAttribute('aria-valuetext', fmtTime(video.currentTime) + ' of ' + fmtTime(video.duration));
  });
  video.addEventListener('canplay', function () { setLoading(false); });
  function mediaErrorMessage(err, src) {
    var code = err && err.code;
    var name = '';
    try { name = new URL(src, location.href).pathname.split('/').pop() || ''; } catch (e) { name = ''; }
    if (code === 1) return 'Playback was interrupted before it started. Try again.';
    if (code === 2) return 'The network dropped while loading this video. Check the link or your connection and try again.';
    if (code === 3) return 'The browser started decoding this video but the data is corrupt or truncated. Re-download the file and try again.';
    return 'This link did not load as playable video' + (name ? ' (' + name + ')' : '') +
      '. It may point at a web page, need a signed-in session or a referer, block direct playback, or be missing. Paste a direct link to a video file such as …/clip.mp4.';
  }

  video.addEventListener('error', function () {
    setError(mediaErrorMessage(video.error, video.currentSrc || video.src));
  });
  video.addEventListener('stalled', function () { setLoading(true, 'Buffering…'); });
  video.addEventListener('playing', function () { setLoading(false); });

  video.addEventListener('timeupdate', function () {
    if (video.duration) {
      var pct = (video.currentTime / video.duration) * 1000;
      seek.value = pct;
      var vt = fmtTime(video.currentTime) + ' of ' + fmtTime(video.duration);
      seek.setAttribute('aria-valuetext', vt);
      if (seekStatus) seekStatus.textContent = vt;
      timeLabel.textContent = fmtTime(video.currentTime) + ' / ' + fmtTime(video.duration);
    }
  });

  seek.addEventListener('input', function () {
    if (video.duration) {
      video.currentTime = (seek.value / 1000) * video.duration;
      seek.setAttribute('aria-valuetext', fmtTime(video.currentTime) + ' of ' + fmtTime(video.duration));
    }
  });

  video.addEventListener('progress', function () {
    try {
      if (video.buffered.length && video.duration) {
        var end = video.buffered.end(video.buffered.length - 1);
        progressBuffer.style.width = clampPct(end / video.duration * 100) + '%';
      }
    } catch (e) { /* buffered ranges can throw before metadata */ }
  });

  function updateMuteIcon() {
    if (volWave) volWave.style.display = video.muted ? 'none' : '';
    muteBtn.setAttribute('aria-pressed', video.muted ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute');
    volume.setAttribute('aria-valuetext', Math.round((video.muted ? 0 : video.volume) * 100) + ' percent');
  }
  volume.addEventListener('input', function () {
    video.volume = Number(volume.value);
    video.muted = (Number(volume.value) === 0);
    updateMuteIcon();
  });
  muteBtn.addEventListener('click', function () {
    video.muted = !video.muted;
    volume.value = video.muted ? 0 : (video.volume || 1);
    updateMuteIcon();
  });

  speed.addEventListener('change', function () { video.playbackRate = parseFloat(speed.value); });

  fsBtn.addEventListener('click', function () {
    if (document.fullscreenElement) { document.exitFullscreen(); }
    else if (stage.requestFullscreen) { var r = stage.requestFullscreen(); if (r && r.catch) r.catch(function () {}); }
  });
  document.addEventListener('fullscreenchange', function () {
    fsBtn.setAttribute('aria-pressed', document.fullscreenElement ? 'true' : 'false');
  });

  pipBtn.addEventListener('click', function () {
    function done() {}
    try {
      if (document.pictureInPictureElement) { var p = document.exitPictureInPicture(); if (p && p.catch) p.catch(done); }
      else if (document.pictureInPictureEnabled && !video.paused) { var p2 = video.requestPictureInPicture(); if (p2 && p2.catch) p2.catch(function () { setError('Picture-in-picture needs a playing video that permits it. Press play, then try PiP again.'); }); }
      else setError('Start playback first, then picture-in-picture becomes available.');
    } catch (e) { setError('Picture-in-picture is not available in this browser.'); }
  });

  /* ---------- Tabs: proper tab semantics + arrow-key navigation ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = { details: tabDetails, compression: tabCompression, library: tabLibrary };
  function activateTab(tab, focusIt) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = panels[t.dataset.tab];
      if (panel) panel.classList.toggle('hidden', !on);
    });
    if (focusIt) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { activateTab(t, false); });
    t.addEventListener('keydown', function (e) {
      var idx = null;
      if (e.key === 'ArrowRight') idx = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') idx = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') idx = 0;
      else if (e.key === 'End') idx = tabs.length - 1;
      if (idx !== null) { e.preventDefault(); activateTab(tabs[idx], true); }
    });
  });

  function updateDetails(meta) {
    if (chipCodec) chipCodec.textContent = meta.codec || '—';
    if (chipRes) chipRes.textContent = meta.res || '—';
    if (chipBitrate) chipBitrate.textContent = fmtBitrate(meta.bitrate);
    sCodec.textContent = meta.codec || '—';
    sRes.textContent = meta.res || '—';
    sDur.textContent = (meta.dur ? meta.dur.toFixed(2) + 's' : '—');
    sFps.textContent = meta.fps ? meta.fps + ' fps' : '—';
    sSize.textContent = fmtBytes(meta.size);
    sBitrate.textContent = fmtBitrate(meta.bitrate);
  }
  function updateCompression(meta) {
    var raw = null;
    if (meta.res && meta.fps && meta.dur) {
      var parts = meta.res.split('×');
      var w = parseInt(parts[0], 10); var h = parseInt(parts[1], 10);
      if (w && h) raw = w * h * meta.fps * meta.dur * 3;
    }
    cRaw.textContent = raw ? fmtBytes(raw) : '—';
    cEnc.textContent = fmtBytes(meta.size);
    if (raw && meta.size) {
      var ratio = raw / meta.size;
      var saved = (1 - meta.size / raw) * 100;
      var pct = clampPct(meta.size / raw * 100);
      cRatio.textContent = ratio.toFixed(1) + ' : 1';
      cSaved.textContent = saved.toFixed(1) + '%';
      ratioFill.style.width = pct + '%';
      ratioBar.setAttribute('aria-valuenow', String(Math.round(pct)));
      ratioBar.setAttribute('aria-valuetext', 'Encoded file is ' + pct.toFixed(1) + ' percent of the raw estimate');
    } else {
      cRatio.textContent = '—'; cSaved.textContent = '—';
      ratioFill.style.width = '0%';
      ratioBar.setAttribute('aria-valuenow', '0');
      ratioBar.setAttribute('aria-valuetext', 'No compression data yet');
    }
  }

  function highlightActive(id) {
    document.querySelectorAll('.lib-item').forEach(function (el) {
      var on = el.dataset.id === id;
      el.classList.toggle('active', on);
      if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
    document.querySelectorAll('.lib-card').forEach(function (el) {
      var on = el.dataset.id === id;
      el.classList.toggle('active', on);
      if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
  }

  function loadEntry(entry, isFile) {
    current = entry;
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    var src = entry.file;
    if (isFile && entry.fileObj) { objectUrl = URL.createObjectURL(entry.fileObj); src = objectUrl; }
    setLoading(true, 'Loading ' + (entry.title || 'video') + '…');
    playerError.hidden = true;
    video.src = src;
    video.load();
    videoTitle.textContent = entry.title;
    videoSubtitle.textContent = entry.desc || ((entry.codec || '') + ' · ' + (entry.res || ''));
    updateDetails(entry);
    updateCompression(entry);
    highlightActive(entry.id);
    if (libraryStatus) libraryStatus.textContent = 'Loaded: ' + entry.title + '. Use the play button above or press Space.';
    // if metadata never arrives (bad src), the video error handler surfaces the error state
    setTimeout(function () { if (video.readyState === 0 && current === entry) setLoading(false); }, 4000);
  }

  function makeLibItem(entry) {
    var li = document.createElement('li');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lib-item';
    btn.dataset.id = entry.id;
    btn.setAttribute('aria-label', 'Load ' + entry.title + ', ' + entry.codec + ', ' + entry.res + ', ' + fmtBytes(entry.size));
    var thumb = document.createElement('span'); thumb.className = 'lib-thumb'; thumb.textContent = entry.codec; thumb.setAttribute('aria-hidden', 'true');
    var info = document.createElement('span'); info.className = 'lib-info';
    var name = document.createElement('div'); name.className = 'lib-name'; name.textContent = entry.title;
    var sub = document.createElement('div'); sub.className = 'lib-sub'; sub.textContent = entry.res + ' · ' + fmtBytes(entry.size);
    info.appendChild(name); info.appendChild(sub);
    btn.appendChild(thumb); btn.appendChild(info);
    btn.addEventListener('click', function () { loadEntry(entry); });
    li.appendChild(btn);
    return li;
  }

  function makeLibCard(entry) {
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'lib-card';
    card.dataset.id = entry.id;
    card.setAttribute('aria-label', 'Load ' + entry.title + ' in player, ' + entry.codec + ' ' + entry.res + ', ' + fmtBytes(entry.size) + ', duration ' + entry.dur.toFixed(1) + ' seconds');
    var thumb = document.createElement('div'); thumb.className = 'lib-card-thumb'; thumb.textContent = entry.codec + ' · ' + entry.res; thumb.setAttribute('aria-hidden', 'true');
    var body = document.createElement('div'); body.className = 'lib-card-body';
    var title = document.createElement('div'); title.className = 'lib-card-title'; title.textContent = entry.title;
    var meta = document.createElement('div'); meta.className = 'lib-card-meta'; meta.textContent = fmtBytes(entry.size) + ' · ' + fmtBitrate(entry.bitrate) + ' · ' + entry.dur.toFixed(1) + 's';
    body.appendChild(title); body.appendChild(meta);
    card.appendChild(thumb); card.appendChild(body);
    card.addEventListener('click', function () {
      loadEntry(entry);
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      // move focus to play control so keyboard users land in the player (view change focus management)
      bigPlay.focus({ preventScroll: true });
    });
    return card;
  }

  LIBRARY.forEach(function (e) {
    libList.appendChild(makeLibItem(e));
    libGrid.appendChild(makeLibCard(e));
  });
  if (libraryStatus) libraryStatus.textContent = LIBRARY.length + ' samples ready. Activate a card to load it in the player above.';

  function handleFile(file) {
    if (!file) return;
    if (!/^video\//.test(file.type) && !/\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name)) {
      setError('That file does not look like a video (' + file.name + '). Choose an MP4, WebM or similar encoded file.');
      return;
    }
    setLoading(true, 'Reading ' + file.name + '…');
    var url = URL.createObjectURL(file);
    var tmp = document.createElement('video');
    tmp.preload = 'metadata';
    tmp.src = url;
    tmp.addEventListener('error', function () {
      URL.revokeObjectURL(url);
      setError('Could not read metadata from ' + file.name + '. The browser may not support its codec. Try an H.264 MP4 or VP9 WebM sample.');
    });
    tmp.addEventListener('loadedmetadata', function () {
      var entry = {
        id: 'file-' + Date.now(),
        title: file.name,
        file: null, fileObj: file,
        codec: (file.type || 'unknown').replace('video/', '').toUpperCase() || 'FILE',
        res: tmp.videoWidth + '×' + tmp.videoHeight,
        size: file.size,
        dur: tmp.duration || 0,
        fps: 30,
        bitrate: tmp.duration ? Math.round(file.size * 8 / tmp.duration) : 0,
        desc: 'Local file · ' + fmtBytes(file.size),
      };
      LIBRARY.push(entry);
      libList.appendChild(makeLibItem(entry));
      libGrid.appendChild(makeLibCard(entry));
      loadEntry(entry, true);
      URL.revokeObjectURL(url);
    });
    tmp.load();
  }

  fileInput.addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0];
    handleFile(f);
    ev.target.value = '';
  });

  stage.addEventListener('dragover', function (e) { e.preventDefault(); stage.classList.add('is-drag-over'); });
  stage.addEventListener('dragleave', function () { stage.classList.remove('is-drag-over'); });
  stage.addEventListener('drop', function (e) {
    e.preventDefault(); stage.classList.remove('is-drag-over');
    var f = e.dataTransfer.files && e.dataTransfer.files[0];
    handleFile(f);
  });

  /* ---------- URL modal: role=dialog, focus trap, Esc, focus return, error linking ---------- */
  function modalFocusables() {
    return Array.prototype.slice.call(urlModal.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }
  function openModal() {
    lastFocus = document.activeElement;
    urlModal.hidden = false;
    urlModal.classList.remove('hidden');
    // ensure describedby targets exist and error cleared for fresh open
    urlErr.hidden = true;
    urlInput.removeAttribute('aria-invalid');
    window.setTimeout(function () { urlInput.focus(); urlInput.select(); }, 0);
  }
  function closeModal(refocus) {
    urlModal.classList.add('hidden');
    urlModal.hidden = true;
    if (refocus !== false && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  urlBtn.addEventListener('click', openModal);
  urlCancel.addEventListener('click', function () { closeModal(true); });
  urlModal.addEventListener('click', function (e) { if (e.target === urlModal) closeModal(true); });
  urlModal.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeModal(true); return; }
    if (e.key === 'Tab') {
      var f = modalFocusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    if (e.key === 'Enter' && document.activeElement === urlInput) { e.preventDefault(); urlLoad.click(); }
  });

  var MEDIA_FILE = /\.(mp4|webm|m4v|mov|ogv|ogg|mkv)$/i;
  var PAGE_HOSTS = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|dailymotion\.com|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|x\.com|twitter\.com|reddit\.com)$/i;

  // A page link can never play here: the browser would fetch HTML, and these
  // sites block cross-origin media requests anyway. Reject it as input, before
  // any request is made, instead of after a failed load.
  function describeUrlProblem(u) {
    var parsed;
    try { parsed = new URL(u); } catch (e) { return 'That is not a valid URL.'; }
    if (!/^https?:$/.test(parsed.protocol)) return 'Only http and https links can be loaded.';
    if (PAGE_HOSTS.test(parsed.hostname)) {
      return 'That is a page on ' + parsed.hostname.replace(/^(www|m|music)\./, '') + ', not a video file. Download the clip with a downloader app (the Samples section lists some), then open the saved file with Open file.';
    }
    if (!MEDIA_FILE.test(parsed.pathname)) {
      return 'That link has no video extension, so it is likely a web page rather than a file. Direct links end in .mp4, .webm or .mov.';
    }
    return '';
  }

  function isPageLink(u) {
    try { return PAGE_HOSTS.test(new URL(u).hostname); } catch (e) { return false; }
  }

  // Probe first; only add the entry to the library once it is actually playable.
  function probeRemote(u, entry, onSettled) {
    var tmp = document.createElement('video');
    tmp.preload = 'metadata';
    tmp.muted = true;
    tmp.src = u;

    function settle() {
      tmp.removeAttribute('src');
      tmp.load();
      if (onSettled) onSettled();
    }

    tmp.addEventListener('loadedmetadata', function () {
      entry.res = (tmp.videoWidth || 0) + '×' + (tmp.videoHeight || 0);
      entry.dur = tmp.duration || 0;
      entry.size = 0;
      entry.bitrate = 0;
      LIBRARY.push(entry);
      libList.appendChild(makeLibItem(entry));
      libGrid.appendChild(makeLibCard(entry));
      loadEntry(entry);
      settle();
    }, { once: true });

    tmp.addEventListener('error', function () {
      var hint = describeUrlProblem(u);
      setError(hint || mediaErrorMessage(tmp.error, u));
      settle();
    }, { once: true });

    tmp.load();
  }

  function submitUrl() {
    var u = urlInput.value.trim();
    var problem = describeUrlProblem(u);
    var hardError = problem === 'That is not a valid URL.' || problem === 'Only http and https links can be loaded.';
    // Page links are rejected in the dialog, before any network request.
    if (hardError || isPageLink(u)) {
      urlErr.hidden = false;
      urlErr.textContent = problem;
      urlInput.setAttribute('aria-invalid', 'true');
      urlInput.focus();
      return;
    }
    urlErr.hidden = true;
    urlInput.removeAttribute('aria-invalid');
    urlLoad.setAttribute('aria-busy', 'true');
    urlLoad.disabled = true;

    var entry = {
      id: 'url-' + Date.now(),
      title: (u.split('/').pop().split('?')[0] || 'Remote video'),
      file: u, codec: 'REMOTE', res: '—', size: 0, dur: 0, fps: 0, bitrate: 0,
      desc: 'Loaded from URL',
    };

    probeRemote(u, entry, function () {
      urlLoad.setAttribute('aria-busy', 'false');
      urlLoad.disabled = false;
      closeModal(true);
    });
  }
  urlLoad.addEventListener('click', submitUrl);

  // Deep link: ?src=<path or URL> opens a clip directly. tools/get-clip.mjs
  // uses it to hand a freshly downloaded file to the player.
  function openFromQuery() {
    var src = null;
    try { src = new URLSearchParams(window.location.search).get('src'); } catch (e) { return; }
    if (!src || isPageLink(src)) return;
    var abs;
    try { abs = new URL(src, window.location.href).href; } catch (e) { return; }
    var name = abs.split('?')[0].split('/').pop();
    try { name = decodeURIComponent(name); } catch (e) { /* keep raw */ }
    probeRemote(abs, {
      id: 'src-' + Date.now(),
      title: name || 'Video from link',
      file: abs, codec: 'REMOTE', res: '—', size: 0, dur: 0, fps: 0, bitrate: 0,
      desc: 'Opened from link',
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!urlModal.hidden) return; // modal owns the keyboard while open
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (tag === 'BUTTON' && e.key === ' ') return; // let button activation handle Space
    switch (e.key) {
      case ' ': e.preventDefault(); togglePlay(); break;
      case 'k': case 'K': togglePlay(); break;
      case 'ArrowLeft': if (video.duration) video.currentTime = Math.max(0, video.currentTime - 5); break;
      case 'ArrowRight': if (video.duration) video.currentTime = Math.min(video.duration, video.currentTime + 5); break;
      case 'ArrowUp': e.preventDefault(); video.volume = Math.min(1, video.volume + 0.1); volume.value = video.volume; updateMuteIcon(); break;
      case 'ArrowDown': e.preventDefault(); video.volume = Math.max(0, video.volume - 0.1); volume.value = video.volume; updateMuteIcon(); break;
      case 'f': case 'F': fsBtn.click(); break;
      case 'm': case 'M': muteBtn.click(); break;
    }
  });

  /* ---------- In-browser compression: canvas downscale + browser encoder ---------- */
  czStart = document.getElementById('czStart');
  czCancel = document.getElementById('czCancel');
  czDownload = document.getElementById('czDownload');
  czSource = document.getElementById('czSource');
  czOriginal = document.getElementById('czOriginal');
  czTarget = document.getElementById('czTarget');
  czOutput = document.getElementById('czOutput');
  czProgressWrap = document.getElementById('czProgressWrap');
  czProgress = document.getElementById('czProgress');
  czProgressFill = document.getElementById('czProgressFill');
  czProgressText = document.getElementById('czProgressText');
  czResult = document.getElementById('czResult');
  czError = document.getElementById('czError');

  function even(n) { return Math.max(2, Math.round(n / 2) * 2); }

  function compressPlan(srcW, srcH, dur) {
    // Aim for ~1/10 of source bytes: cap height at 480, cut bitrate by 10x.
    var scale = srcH > 480 ? 480 / srcH : 1;
    var w = even(srcW * scale);
    var h = even(srcH * scale);
    var srcBitrate = (current && current.bitrate) || (current && current.size && dur ? (current.size * 8) / dur : 1500000);
    var bitrate = Math.round(srcBitrate / 10);
    bitrate = Math.max(180000, Math.min(1600000, bitrate));
    var srcBytes = (current && current.size) || 0;
    var expected = (bitrate / 8) * dur;
    return { w: w, h: h, bitrate: bitrate, srcBytes: srcBytes, expected: expected, dur: dur };
  }

  function pickMime() {
    var cands = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    for (var i = 0; i < cands.length; i++) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(cands[i])) return cands[i];
    }
    return '';
  }

  function czSetProgress(pct, text) {
    var p = Math.max(0, Math.min(100, pct));
    czProgressFill.style.inlineSize = p + '%';
    czProgressFill.style.width = p + '%';
    czProgress.setAttribute('aria-valuenow', String(Math.round(p)));
    if (text) czProgressText.textContent = text;
  }

  function czReset() {
    cz.running = false; cz.cancelled = false;
    czStart.disabled = false;
    czCancel.hidden = true;
    czProgressWrap.hidden = true;
    if (cz.el) { try { cz.el.pause(); } catch (e) {} cz.el.removeAttribute('src'); cz.el.load(); cz.el = null; }
    if (cz.rec && cz.rec.state !== 'inactive') { try { cz.rec.stop(); } catch (e) {} cz.rec = null; }
    if (cz.audioCtx) { try { cz.audioCtx.close(); } catch (e) {} cz.audioCtx = null; }
  }

  function czFail(msg) {
    czError.hidden = false;
    czError.textContent = msg;
    czReset();
    if (czDownload) czDownload.hidden = true;
    updateCompressPlan();
  }

  /* ---------- WebM duration patch ----------
     MediaRecorder emits a streamable WebM whose Segment carries no Duration and
     no Cues, so players report an unknown length until the clip is indexed.
     Write the real duration into Segment > Info > Duration. */
  function readVint(buf, pos, keepMarker) {
    if (pos < 0 || pos >= buf.length) return null;
    var first = buf[pos], len = 1, mask = 0x80;
    while (!(first & mask)) { mask >>= 1; len++; if (len > 8) return null; }
    if (pos + len > buf.length) return null;
    var value = keepMarker ? first : (first & (0xFF >> len));
    for (var i = 1; i < len; i++) value = value * 256 + buf[pos + i];
    var allOnes = keepMarker ? -1 : Math.pow(2, 7 * len) - 1;
    return { value: value, length: len, unknown: !keepMarker && value === allOnes };
  }

  function encodeSize(n) {
    for (var len = 1; len <= 8; len++) {
      if (n < Math.pow(2, 7 * len) - 1) {
        var out = new Uint8Array(len);
        var v = n;
        for (var i = len - 1; i >= 0; i--) { out[i] = v & 0xFF; v = Math.floor(v / 256); }
        out[0] |= 0x80 >> (len - 1);
        return out;
      }
    }
    return null;
  }

  function findElement(buf, start, end, id) {
    var pos = start;
    while (pos < end) {
      var idv = readVint(buf, pos, true);
      if (!idv) return null;
      var sz = readVint(buf, pos + idv.length, false);
      if (!sz) return null;
      var dataStart = pos + idv.length + sz.length;
      var dataEnd = sz.unknown ? end : Math.min(end, dataStart + sz.value);
      if (idv.value === id) {
        return { sizePos: pos + idv.length, sizeLen: sz.length, size: sz.unknown ? null : sz.value, dataStart: dataStart, dataEnd: dataEnd };
      }
      pos = dataEnd;
    }
    return null;
  }

  function writeFloat(view, offset, size, value) {
    if (size === 4) view.setFloat32(offset, value, false);
    else view.setFloat64(offset, value, false);
  }

  function patchWebmDuration(bytes, seconds) {
    var segment = findElement(bytes, 0, bytes.length, 0x18538067);
    if (!segment) return null;
    var info = findElement(bytes, segment.dataStart, segment.dataEnd, 0x1549A966);
    if (!info || info.size === null) return null;

    var scaleEl = findElement(bytes, info.dataStart, info.dataEnd, 0x2AD7B1);
    var scale = 1000000; // EBML default TimecodeScale
    if (scaleEl && scaleEl.size) {
      var s = 0;
      for (var i = 0; i < scaleEl.size; i++) s = s * 256 + bytes[scaleEl.dataStart + i];
      if (s > 0) scale = s;
    }
    var units = Math.max(0, seconds) * 1e9 / scale;

    var durationEl = findElement(bytes, info.dataStart, info.dataEnd, 0x4489);
    if (durationEl) {
      var copy = new Uint8Array(bytes);
      writeFloat(new DataView(copy.buffer), durationEl.dataStart, durationEl.size, units);
      return copy;
    }

    var el = new Uint8Array(11);
    el[0] = 0x44; el[1] = 0x89; el[2] = 0x88;
    writeFloat(new DataView(el.buffer), 3, 8, units);

    var newInfoSize = info.size + el.length;
    var sizeBytes = encodeSize(newInfoSize);
    if (!sizeBytes) return null;

    var delta = sizeBytes.length - info.sizeLen;
    var out = new Uint8Array(bytes.length + el.length + delta);
    var at = 0;
    out.set(bytes.subarray(0, info.sizePos), at); at += info.sizePos;
    out.set(sizeBytes, at); at += sizeBytes.length;
    out.set(bytes.subarray(info.sizePos + info.sizeLen, info.dataEnd), at); at += info.dataEnd - (info.sizePos + info.sizeLen);
    out.set(el, at); at += el.length;
    out.set(bytes.subarray(info.dataEnd), at);

    // Segment size is normally unknown (streamed); keep it in sync if a muxer wrote one.
    if (segment.size !== null) {
      var segPatch = encodeSize(segment.size + el.length + delta);
      if (!segPatch || segPatch.length !== segment.sizeLen) return null;
      out.set(segPatch, segment.sizePos);
    }
    return out;
  }

  function applyDuration(blob, seconds) {
    if (!blob || !blob.size || !seconds) return Promise.resolve(blob);
    return blob.arrayBuffer().then(function (buf) {
      var patched = patchWebmDuration(new Uint8Array(buf), seconds);
      return patched ? new Blob([patched], { type: 'video/webm' }) : blob;
    }).catch(function () { return blob; });
  }

  function startCompression() {
    if (cz.running || !current) return;
    czError.hidden = true;
    czResult.hidden = true;
    if (czDownload) czDownload.hidden = true;

    var mime = pickMime();
    if (!mime) { czFail('This browser cannot record WebM, so compression is unavailable here. Chrome, Edge or Firefox work.'); return; }

    var srcW = video.videoWidth || 1280;
    var srcH = video.videoHeight || 720;
    var dur = video.duration || current.dur || 0;
    if (!dur || !isFinite(dur)) { czFail('Duration is unknown for this source, so it cannot be re-encoded. Try a local file.'); return; }
    var plan = compressPlan(srcW, srcH, dur);

    var src = video.currentSrc || video.src;
    if (!src) { czFail('No video source is loaded.'); return; }

    cz.running = true; cz.cancelled = false;
    czStart.disabled = true;
    czCancel.hidden = false;
    czProgressWrap.hidden = false;
    czSetProgress(0, 'Preparing encoder…');

    var el = document.createElement('video');
    el.playsInline = true;
    el.preload = 'auto';
    el.src = src;
    if (/^https?:/.test(src)) el.crossOrigin = 'anonymous';
    cz.el = el;

    var canvas = document.createElement('canvas');
    canvas.width = plan.w;
    canvas.height = plan.h;
    var ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    cz.ctx = ctx;

    var stream;
    try {
      stream = canvas.captureStream(30);
    } catch (e) {
      czFail('Canvas capture is not supported in this browser.');
      return;
    }

    // Carry the audio across without routing it to the speakers.
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        cz.audioCtx = new AC();
        var node = cz.audioCtx.createMediaElementSource(el);
        var dest = cz.audioCtx.createMediaStreamDestination();
        node.connect(dest);
        dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      }
    } catch (e) { /* video-only compression still works */ }

    var rec;
    try {
      rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: plan.bitrate,
        audioBitsPerSecond: 96000
      });
    } catch (e) {
      czFail('The browser rejected the encoder settings: ' + (e && e.message ? e.message : 'unknown error'));
      return;
    }
    cz.rec = rec;

    var chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onerror = function (e) { czFail('Encoding failed: ' + (e && e.error ? e.error.name : 'unknown error')); };

    var raf = 0;
    function draw() {
      if (cz.cancelled) return;
      try { ctx.drawImage(el, 0, 0, plan.w, plan.h); } catch (err) {
        czFail('The video frame could not be read, which usually means the source blocks cross-origin access. Download the file and open it locally.');
        return;
      }
      if (el.duration) czSetProgress((el.currentTime / el.duration) * 100, 'Compressing ' + Math.round((el.currentTime / el.duration) * 100) + '% · ' + fmtTime(el.currentTime) + ' of ' + fmtTime(el.duration));
      raf = requestAnimationFrame(draw);
    }

    function finish() {
      cancelAnimationFrame(raf);
      if (cz.cancelled) { czReset(); czSetProgress(0, 'Cancelled'); return; }
      var raw = new Blob(chunks, { type: 'video/webm' });
      var seconds = plan.dur || (el.currentTime > 0 ? el.currentTime : 0);
      applyDuration(raw, seconds).then(function (blob) {
        if (cz.cancelled) { czReset(); return; }
        cz.blob = blob;
        if (cz.url) URL.revokeObjectURL(cz.url);
        cz.url = URL.createObjectURL(blob);
        var base = (current.title || 'video').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 60) || 'video';
        czDownload.href = cz.url;
        czDownload.download = base + '-' + plan.w + 'x' + plan.h + '-compressed.webm';
        czDownload.hidden = false;
        var ratio = blob.size ? (plan.srcBytes / blob.size) : 0;
        czSetProgress(100, 'Finished · ' + fmtBytes(blob.size));
        czResult.hidden = false;
        czResult.textContent = 'Done. ' + fmtBytes(plan.srcBytes) + ' → ' + fmtBytes(blob.size) +
          (ratio ? ' (' + ratio.toFixed(1) + '× smaller, ' + Math.round((1 - blob.size / plan.srcBytes) * 100) + '% saved)' : '') +
          '. Source resolution ' + (video.videoWidth || '?') + '×' + (video.videoHeight || '?') + ' → ' + plan.w + '×' + plan.h + '.';
        cz.running = false;
        czStart.disabled = false;
        czCancel.hidden = true;
        if (cz.el) { try { cz.el.pause(); } catch (e) {} }
      });
    }

    rec.onstop = finish;
    rec.start(500);

    el.addEventListener('error', function () {
      czFail('The source could not be decoded for re-encoding. It may be cross-origin restricted or use a codec this browser cannot read.');
    }, { once: true });

    el.play().then(function () {
      draw();
      el.addEventListener('ended', function () {
        try { rec.stop(); } catch (e) { finish(); }
      }, { once: true });
    }).catch(function () {
      czFail('The video could not be started for compression. Press play once on the player, then try again.');
    });
  }

  if (czStart) czStart.addEventListener('click', startCompression);
  if (czCancel) czCancel.addEventListener('click', function () {
    cz.cancelled = true;
    if (cz.rec && cz.rec.state !== 'inactive') { try { cz.rec.stop(); } catch (e) {} }
    if (cz.el) { try { cz.el.pause(); } catch (e) {} }
    czReset();
    czCancel.hidden = true;
    czSetProgress(0, 'Cancelled');
    updateCompressPlan();
  });

  updateMuteIcon();
  setEmpty();
  loadEntry(LIBRARY[0]);
  openFromQuery();
  updateCompressPlan();
})();
