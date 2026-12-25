let transVids = {};
let transVid = null;
let trans = null;

function transVideo(src) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = src;
  v.addEventListener('error', () => { v.__failed = true; });
  return v;
}

function transInit() {
  if (transVid) return;
  for (const name of THEME_NAMES) transVids[name] = transVideo(CFG.themes[name].trans);
  transVid = transVids[SETTINGS.theme] || null;
}

function setTransTheme(name) {
  transVid = transVids[name] || null;
}

function transReady() {
  return !!transVid && transVid.readyState >= 2;
}

function transPlay(fn, themeName, ready) {
  const hasReady = !!(ready && typeof ready.then === 'function');
  const waitReady = () => {
    if (hasReady) ready.then(fn, fn);
    else fn();
  };
  const v = themeName ? transVids[themeName] : transVid;
  if (!v || v.__failed || v.error) { waitReady(); return; }
  const t = { t: 0, fired: false, fn: fn, vid: v, started: false, tryStart: null, cancelWait: null, ready: !hasReady, waitReady: waitReady };
  if (hasReady) {
    const markReady = () => { t.ready = true; };
    ready.then(markReady, markReady);
  }
  trans = t;
  const start = () => {
    if (trans !== t) return;
    if (t.cancelWait) t.cancelWait();
    if (v.__failed || v.error) { trans = null; waitReady(); return; }
    t.started = true;
    v.currentTime = 0;
    let p;
    try { p = v.play(); } catch (e) { trans = null; waitReady(); return; }
    if (p && p.catch) p.catch(() => {
      if (trans === t) trans = null;
      waitReady();
    });
  };
  t.tryStart = start;
  if (v.readyState >= 2) { start(); return; }
  const onReady = () => { start(); };
  const onFail = () => {
    if (t.cancelWait) t.cancelWait();
    if (trans === t) trans = null;
    waitReady();
  };
  const cleanup = () => {
    v.removeEventListener('loadeddata', onReady);
    v.removeEventListener('canplay', onReady);
    v.removeEventListener('canplaythrough', onReady);
    v.removeEventListener('error', onFail);
    t.cancelWait = null;
  };
  t.cancelWait = cleanup;
  v.addEventListener('loadeddata', onReady);
  v.addEventListener('canplay', onReady);
  v.addEventListener('canplaythrough', onReady);
  v.addEventListener('error', onFail);
  if (v.__failed || v.error) onFail();
}

function transUpdate(real) {
  if (!trans) return;
  const v = trans.vid;
  if (!trans.started) {
    if (v.__failed || v.error) {
      if (trans.cancelWait) trans.cancelWait();
      const t = trans;
      trans = null;
      t.waitReady();
    } else if (v.readyState >= 2 && trans.tryStart) {
      trans.tryStart();
    }
    return;
  }
  const tr = CFG.trans;
  if (!trans.fired) {
    const covered = v.currentTime >= tr.coverAt || v.ended || trans.t >= tr.coverAt + 1;
    if (covered) {
      if (!trans.ready) {
        if (!v.paused && !v.ended) {
          try { v.pause(); } catch (e) {}
        }
        return;
      }
      const t = trans;
      t.fired = true;
      t.fn();
      if (trans !== t) return;
      if (v.paused && !v.ended) {
        try {
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        } catch (e) {}
      }
    }
  }
  trans.t += real;
  if (v.ended || trans.t >= tr.dur + 0.5) trans = null;
}

function drawTrans() {
  if (!trans || !trans.vid || trans.vid.readyState < 2) return;
  ctx.drawImage(trans.vid, 0, 0, CFG.W, CFG.H);
}
