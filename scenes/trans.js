let transVid = null;
let trans = null;

function transInit() {
  if (transVid) return;
  transVid = document.createElement('video');
  transVid.muted = true;
  transVid.playsInline = true;
  transVid.preload = 'auto';
  transVid.src = CFG.trans.src;
}

function transReady() {
  return !!transVid && transVid.readyState >= 2;
}

function transPlay(fn) {
  if (!transReady()) { fn(); return; }
  trans = { t: 0, fired: false, fn };
  transVid.currentTime = 0;
  const p = transVid.play();
  if (p && p.catch) p.catch(() => { trans = null; fn(); });
}

function transUpdate(real) {
  if (!trans) return;
  const tr = CFG.trans;
  trans.t += real;
  if (!trans.fired && (transVid.currentTime >= tr.coverAt || transVid.ended || trans.t >= tr.coverAt + 1)) {
    trans.fired = true;
    trans.fn();
  }
  if (transVid.ended || trans.t >= tr.dur + 0.5) trans = null;
}

function drawTrans() {
  if (!trans || !transVid || transVid.readyState < 2) return;
  ctx.drawImage(transVid, 0, 0, CFG.W, CFG.H);
}
