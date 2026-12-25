const RHYTHM_SETTINGS_KEY = 'apollo7s:rhythm:settings';
const RHYTHM_DEFAULT_KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
const RHYTHM_LANE_COUNT = 4;
const RHYTHM_LANE_W = 180;
const RHYTHM_FIELD_W = RHYTHM_LANE_W * RHYTHM_LANE_COUNT;
const RHYTHM_FIELD_X = (CFG.W - RHYTHM_FIELD_W) / 2;
const RHYTHM_HIT_Y = 980;
const RHYTHM_BASE_FALL_PX_PER_SEC = 300;
const RHYTHM_TAP_BASE = 500;
const RHYTHM_HOLD_BASE = 1000;
const RHYTHM_START_PREP_MS = 2000;
const RHYTHM_HOLD_IGNORE_HEAD_MS = 100;
const RHYTHM_HOLD_IGNORE_TAIL_MS = 200;
const RHYTHM_HOLD_MIN_RATIO = 0.01;
const RHYTHM_HOLD_RATIO_EPS = 1e-12;
const RHYTHM_HOLD_VISIBLE_W = Math.round(RHYTHM_LANE_W * 0.7);
const RHYTHM_HOLD_ALPHA_X0 = 538 / 2048;
const RHYTHM_HOLD_ALPHA_X1 = 1510 / 2048;
const RHYTHM_HOLD_ALPHA_Y0 = 178 / 2048;
const RHYTHM_HOLD_ALPHA_Y1 = 1899 / 2048;
const RHYTHM_TAP_DRAW_RATIO = 0.76;
const RHYTHM_TAP_ALPHA_Y0 = 76 / 2048;
const RHYTHM_TAP_ALPHA_Y1 = 1973 / 2048;
const RHYTHM_TAP_VISIBLE_LEN = (RHYTHM_TAP_ALPHA_Y1 - RHYTHM_TAP_ALPHA_Y0) * RHYTHM_LANE_W * RHYTHM_TAP_DRAW_RATIO;
const RHYTHM_TAP_BOTTOM_OFFSET = (RHYTHM_TAP_ALPHA_Y1 - 0.5) * RHYTHM_LANE_W * RHYTHM_TAP_DRAW_RATIO;
const RHYTHM_LEVELS_INDEX_PATH = 'dlc/RhythmGame/levels/index.js';

const RHYTHM_JUDGE_SETS = [
  {
    id: 'standard',
    enabled: true,
    tapWindows: { critical: 40, perfect: 80, great: 120, good: 150 },
    multipliers: { critical: 1.01, perfect: 1.00, great: 0.80, good: 0.50, miss: 0 },
    holdRatio: { full: 1, high: 0.667, mid: 0.33, low: 0.05 },
  },
  { id: 'reserved-b', enabled: false },
  { id: 'reserved-c', enabled: false },
];

const RHYTHM_GRADE_RANK = { miss: 0, good: 1, great: 2, perfect: 3, critical: 4 };
const RHYTHM_GRADE_LABEL = {
  critical: 'Critical Perfect',
  perfect: 'Perfect',
  great: 'Great',
  good: 'Good',
  miss: 'Miss',
};
const RHYTHM_GRADE_COLOR = {
  critical: '#ffe14d',
  perfect: '#8ef0ff',
  great: '#8dff8d',
  good: '#ffb86b',
  miss: '#ff6b6b',
};

const RHYTHM_JUDGE_TEXT_PATHS = {
  critical: 'dlc/RhythmGame/judgetext/judge_text_cPerfect.png',
  perfect: 'dlc/RhythmGame/judgetext/judge_text_perfect.png',
  great: 'dlc/RhythmGame/judgetext/judge_text_great.png',
  good: 'dlc/RhythmGame/judgetext/judge_text_good.png',
  miss: 'dlc/RhythmGame/judgetext/judge_text_miss.png',
  fast: 'dlc/RhythmGame/judgetext/fast.png',
  late: 'dlc/RhythmGame/judgetext/late.png',
};
const RHYTHM_JUDGE_SUB_SCALE = 0.75;
const RHYTHM_JUDGE_SUB_GAP = 2;
const RHYTHM_JUDGE_POPUP_HOLD = 0.1;
const RHYTHM_JUDGE_POPUP_FADE = 0.1;

function rhythmClamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rhythmDefaultSettings() {
  return { keys: RHYTHM_DEFAULT_KEYS.slice(), speed: 5.0, multiHint: true, userOffsetMs: 0 };
}

function rhythmNormalizeSettings(o) {
  const d = rhythmDefaultSettings();
  if (!o || typeof o !== 'object') return d;
  let keys = Array.isArray(o.keys) ? o.keys.slice(0, 4).map(k => typeof k === 'string' ? k : '') : [];
  let keysOk = keys.length === 4 && keys.every(k => k && k !== 'Escape') && new Set(keys).size === 4;
  if (!keysOk) keys = d.keys;
  const speedNum = typeof o.speed === 'number' && Number.isFinite(o.speed) ? o.speed : d.speed;
  const speed = Math.round(rhythmClamp(speedNum, 1, 10) * 10) / 10;
  const offsetNum = typeof o.userOffsetMs === 'number' && Number.isFinite(o.userOffsetMs) ? o.userOffsetMs : 0;
  const userOffsetMs = Math.round(rhythmClamp(offsetNum, -300, 300));
  return {
    keys,
    speed,
    multiHint: o.multiHint !== false,
    userOffsetMs,
  };
}

function rhythmReadSettings() {
  let raw = null;
  try { raw = localStorage.getItem(RHYTHM_SETTINGS_KEY); } catch (e) {}
  if (!raw) return rhythmDefaultSettings();
  try { return rhythmNormalizeSettings(JSON.parse(raw)); } catch (e) { return rhythmDefaultSettings(); }
}

function rhythmWriteSettings() {
  RHYTHM.settings = rhythmNormalizeSettings(RHYTHM.settings);
  try { localStorage.setItem(RHYTHM_SETTINGS_KEY, JSON.stringify(RHYTHM.settings)); } catch (e) {}
}

function rhythmActiveJudgeSet() {
  for (const set of RHYTHM_JUDGE_SETS) if (set.enabled) return set;
  return RHYTHM_JUDGE_SETS[0];
}

function rhythmTapGrade(absMs) {
  if (!Number.isFinite(absMs)) return 'miss';
  const w = rhythmActiveJudgeSet().tapWindows;
  if (absMs <= w.critical) return 'critical';
  if (absMs <= w.perfect) return 'perfect';
  if (absMs <= w.great) return 'great';
  if (absMs <= w.good) return 'good';
  return 'miss';
}

function rhythmHoldRatioFromHeld(effMs, heldMs, hasPress) {
  if (!(effMs > 0)) return 1;
  const raw = rhythmClamp(Number.isFinite(heldMs) ? heldMs : 0, 0, effMs) / effMs;
  if (!hasPress) return 0;
  if (raw >= 1 - 1e-9) return 1;
  return Math.max(RHYTHM_HOLD_MIN_RATIO, raw);
}

function rhythmHoldFinalGrade(headGrade, ratio) {
  const h = rhythmActiveJudgeSet().holdRatio;
  const eps = RHYTHM_HOLD_RATIO_EPS;
  if (!(ratio > 0)) return 'miss';
  if (!headGrade || headGrade === 'miss') return ratio > h.low + eps ? 'good' : 'miss';
  if (ratio >= h.full) return headGrade;
  if (ratio > h.high + eps) {
    return RHYTHM_GRADE_RANK[headGrade] > RHYTHM_GRADE_RANK.perfect ? 'perfect' : headGrade;
  }
  if (ratio > h.mid + eps) {
    return RHYTHM_GRADE_RANK[headGrade] > RHYTHM_GRADE_RANK.great ? 'great' : headGrade;
  }
  return 'good';
}

function rhythmScoreFor(grade, base) {
  const mult = rhythmActiveJudgeSet().multipliers[grade];
  return base * (Number.isFinite(mult) ? mult : 0);
}

function rhythmAccuracy(score, baseTotal) {
  if (!(baseTotal > 0)) return 0;
  return Math.min(101, score / baseTotal * 100);
}

function rhythmPathRelative(entry, value) {
  if (typeof value !== 'string' || !value) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value) || value.charAt(0) === '/' || value.indexOf('/') >= 0) return value;
  const dir = entry && (entry.dir || entry.folder || entry.path) ? String(entry.dir || entry.folder || entry.path) : '';
  return dir ? dir.replace(/\/+$/, '') + '/' + value : value;
}

function rhythmUrl(path) {
  return encodeURI(String(path || ''));
}

function rhythmParseChartRaw(raw) {
  const text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const meta = { title: '', artist: '', diff: '', lv: '', des: '', offsetMs: 0 };
  const chartLines = [];
  let inChart = false;
  for (const line of lines) {
    if (!inChart) {
      if (/^&chart=/.test(line)) {
        inChart = true;
        const rest = line.slice('&chart='.length);
        if (rest.trim()) chartLines.push(rest);
        continue;
      }
      const m = /^&([A-Za-z0-9_]+)=(.*)$/.exec(line);
      if (m) {
        const k = m[1];
        const v = m[2];
        if (k === 'offset') meta.offsetMs = Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0;
        else if (k === 'lv') meta.lv = Number.isFinite(parseFloat(v)) ? parseFloat(v) : v.trim();
        else if (k === 'title' || k === 'artist' || k === 'diff' || k === 'des') meta[k] = v.trim();
      }
      continue;
    }
    if (line.trim() === 'E') break;
    chartLines.push(line);
  }

  const chartText = chartLines.join('').replace(/\s+/g, '');
  let bpm = 120;
  let div = 4;
  let t = 0;
  let slots = 0;
  const notes = [];
  let parts = chartText.split(',');
  if (parts.length && parts[parts.length - 1] === '') parts.pop();

  for (let si = 0; si < parts.length; si++) {
    const part = parts[si];
    const slotNotes = [];
    let pos = 0;
    while (pos < part.length) {
      const ch = part[pos];
      if (ch === '(') {
        const j = part.indexOf(')', pos + 1);
        if (j < 0) throw new Error('谱面第 ' + (si + 1) + ' 槽位存在未闭合的 BPM 括号');
        const v = parseFloat(part.slice(pos + 1, j));
        if (!(v > 0)) throw new Error('谱面第 ' + (si + 1) + ' 槽位的 BPM 无效');
        bpm = v;
        pos = j + 1;
      } else if (ch === '{') {
        const j = part.indexOf('}', pos + 1);
        if (j < 0) throw new Error('谱面第 ' + (si + 1) + ' 槽位存在未闭合的 div 花括号');
        const v = parseFloat(part.slice(pos + 1, j));
        if (!(v > 0)) throw new Error('谱面第 ' + (si + 1) + ' 槽位的 div 无效');
        div = v;
        pos = j + 1;
      } else if (ch === '/') {
        pos++;
      } else if (ch >= '1' && ch <= '4') {
        const lane = Number(ch) - 1;
        pos++;
        let mods = '';
        while (pos < part.length && (part[pos] === 'h' || part[pos] === 'x' || part[pos] === 'b')) {
          mods += part[pos];
          pos++;
        }
        let params = null;
        if (pos < part.length && part[pos] === '[') {
          const j = part.indexOf(']', pos + 1);
          if (j < 0) throw new Error('谱面第 ' + (si + 1) + ' 槽位存在未闭合的 Hold 参数');
          params = part.slice(pos + 1, j);
          pos = j + 1;
        }
        const isHold = mods.indexOf('h') >= 0;
        let holdSec = 0;
        if (isHold) {
          if (params === null) throw new Error('谱面第 ' + (si + 1) + ' 槽位的 Hold 缺少 [x:y]');
          const segs = params.split(':');
          if (segs.length !== 2) throw new Error('谱面第 ' + (si + 1) + ' 槽位的 Hold 参数格式无效');
          const x = parseFloat(segs[0]);
          const y = parseFloat(segs[1]);
          if (!Number.isFinite(x) || !Number.isFinite(y) || !(x > 0) || !(y >= 0)) {
            throw new Error('谱面第 ' + (si + 1) + ' 槽位的 Hold 数值无效');
          }
          holdSec = (y / x) * 4 * (60 / bpm);
        } else if (params !== null) {
          throw new Error('谱面第 ' + (si + 1) + ' 槽位的非 Hold 音符不应带 [y:x]');
        }
        slotNotes.push({ lane, isHold, mods, holdSec, hasB: mods.indexOf('b') >= 0, hasX: mods.indexOf('x') >= 0 });
      } else {
        throw new Error('谱面第 ' + (si + 1) + ' 槽位无法解析字符 "' + ch + '"');
      }
    }
    const multi = slotNotes.length >= 2;
    for (const n of slotNotes) {
      notes.push({
        index: notes.length,
        slotIndex: si,
        lane: n.lane,
        timeMs: t * 1000,
        holdMs: n.holdSec * 1000,
        isHold: n.isHold,
        multi,
        mods: n.mods,
        hasB: n.hasB,
        hasX: n.hasX,
      });
    }
    slots++;
    t += (4 / div) * (60 / bpm);
  }

  return {
    meta,
    notes,
    slots,
    durationMs: t * 1000,
  };
}

function rhythmDiagnoseOverlaps(notes) {
  const out = [];
  const EPS = 1e-6;
  const groups = new Map();
  for (const n of notes) {
    const key = n.lane + '@' + Math.round(n.timeMs * 1000);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(n);
  }
  for (const arr of groups.values()) {
    if (arr.length > 1) {
      out.push({ kind: 'duplicate', lane: arr[0].lane, timeMs: arr[0].timeMs, count: arr.length });
    }
  }
  for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) {
    const arr = notes.filter(n => n.lane === lane).slice().sort((a, b) => a.timeMs - b.timeMs || a.index - b.index);
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      const aEnd = a.timeMs + (a.holdMs || 0);
      if (!(a.holdMs > 0)) continue;
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j];
        if (b.timeMs >= aEnd - EPS) break;
        if (Math.abs(b.timeMs - a.timeMs) <= EPS) continue;
        out.push({
          kind: 'overlap',
          lane,
          timeMs: a.timeMs,
          endMs: aEnd,
          otherMs: b.timeMs,
          overlapMs: aEnd - b.timeMs,
          holdIsA: a.isHold,
        });
      }
    }
  }
  out.sort((a, b) => a.timeMs - b.timeMs || a.lane - b.lane);
  return out;
}

function rhythmFormatTime(ms) {
  const sec = Math.max(0, ms / 1000);
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return String(m).padStart(2, '0') + ':' + s.toFixed(3).padStart(6, '0');
}

function rhythmFormatMs(v) {
  const n = Math.round(Number(v) || 0);
  return (n > 0 ? '+' : '') + n + ' ms';
}

function rhythmKeyLabel(code) {
  const map = {
    Space: '空格', Enter: '回车', Escape: 'Esc', Backspace: '退格', Tab: 'Tab',
    ShiftLeft: '左Shift', ShiftRight: '右Shift', ControlLeft: '左Ctrl', ControlRight: '右Ctrl',
    AltLeft: '左Alt', AltRight: '右Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\',
    BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`',
  };
  if (!code) return '未绑定';
  if (map[code]) return map[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return '小键盘' + code.slice(6);
  return code;
}

const RHYTHM = {
  view: 'loading',
  loadingKind: 'boot',
  loadingText: '正在加载...',
  errorText: '',
  errorBack: 'menu',
  index: [],
  covers: {},
  bootReady: false,
  bootDone: 0,
  bootTotal: 0,
  settings: rhythmDefaultSettings(),
  bindingLane: -1,
  settingsMsg: '',
  settingsMsgKind: 'info',
  settingsMsgUntil: 0,
  levelCache: {},
  audioCache: {},
  lastRegisteredLevel: null,
  currentEntry: null,
  currentLevel: null,
  pendingEntry: null,
  pendingLevel: null,
  overlapReport: null,
  judgeImages: {},
  game: null,
  calib: null,
  finishedResult: null,
};

function registerRhythmIndex(list) {
  RHYTHM.index = Array.isArray(list) ? list.slice() : [];
}

function registerRhythmLevel(def) {
  RHYTHM.lastRegisteredLevel = def || null;
}

function rhythmClockStart(clock, audio) {
  clock.audioMs = audio && typeof audio.currentTime === 'number' ? audio.currentTime * 1000 : 0;
  clock.perf = (typeof performance !== 'undefined' ? performance.now() : Date.now());
}

function rhythmClockSync(clock, audio) {
  if (!audio || audio.paused) return;
  clock.audioMs = typeof audio.currentTime === 'number' ? audio.currentTime * 1000 : clock.audioMs;
  clock.perf = (typeof performance !== 'undefined' ? performance.now() : Date.now());
}

function rhythmClockAt(clock, audio, perfNow) {
  if (!clock) return 0;
  if (!audio || audio.paused) return clock.audioMs || 0;
  const p = typeof perfNow === 'number' ? perfNow : (typeof performance !== 'undefined' ? performance.now() : Date.now());
  return (clock.audioMs || 0) + (p - (clock.perf || 0));
}

function rhythmStopAudio(a) {
  if (!a) return;
  try { a.onended = null; } catch (e) {}
  try { a.pause(); } catch (e) {}
}

function rhythmStopAllAudio() {
  if (RHYTHM.game && RHYTHM.game.audio) rhythmStopAudio(RHYTHM.game.audio);
  if (RHYTHM.calib && RHYTHM.calib.audio) rhythmStopAudio(RHYTHM.calib.audio);
}

function rhythmPauseThemeBgm() {
  if (typeof rhythmPauseCoreAudio === 'function') rhythmPauseCoreAudio();
}

function rhythmResumeThemeBgm() {
  if (typeof rhythmResumeCoreAudio === 'function') rhythmResumeCoreAudio();
}

function rhythmCurrentAudioVolume() {
  return typeof SETTINGS !== 'undefined' && SETTINGS && Number.isFinite(SETTINGS.volume)
    ? rhythmClamp(SETTINGS.volume / 100, 0, 1)
    : 1;
}

function rhythmLoadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = rhythmUrl(src);
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('脚本加载失败：' + src));
    document.body.appendChild(s);
  });
}

function rhythmLoadImageSafe(src) {
  return new Promise(resolve => {
    if (!src || typeof Image === 'undefined') { resolve(null); return; }
    const im = new Image();
    let done = false;
    const finish = val => { if (done) return; done = true; resolve(val); };
    im.onload = () => finish(im);
    im.onerror = () => finish(null);
    im.src = rhythmUrl(src);
  });
}

function rhythmLoadAudioCandidates(entry) {
  const rawList = Array.isArray(entry.audio) ? entry.audio : (entry.audio ? [entry.audio] : ['track.mp3', 'track.ogg']);
  const urls = rawList.map(a => rhythmPathRelative(entry, a)).filter(Boolean);
  return new Promise((resolve, reject) => {
    if (!urls.length) { reject(new Error('谱面未配置音频文件')); return; }
    let idx = 0;
    const tryNext = () => {
      if (idx >= urls.length) { reject(new Error('没有可用的音频文件')); return; }
      const src = urls[idx++];
      const a = new Audio();
      a.preload = 'auto';
      a.loop = false;
      let done = false;
      const cleanup = () => {
        a.removeEventListener('canplaythrough', ok);
        a.removeEventListener('loadeddata', ok);
        a.removeEventListener('error', fail);
      };
      const ok = () => { if (done) return; done = true; cleanup(); resolve(a); };
      const fail = () => { if (done) return; done = true; cleanup(); try { a.src = ''; } catch (e) {} tryNext(); };
      a.addEventListener('canplaythrough', ok);
      a.addEventListener('loadeddata', ok);
      a.addEventListener('error', fail);
      a.src = rhythmUrl(src);
      try { a.load(); } catch (e) { fail(); }
    };
    tryNext();
  });
}

function rhythmMakeSprite(img) {
  if (!img) return null;
  const out = { img, dim: 2048, capSrc: 500 };
  if (typeof document !== 'undefined' && img.naturalWidth) {
    try {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.drawImage(img, 0, 0, 512, 512);
      out.img = c;
      out.dim = 512;
      out.capSrc = 125;
    } catch (e) {}
  }
  return out;
}

function rhythmLoadNoteSprites() {
  const paths = {
    tap: 'images/others/tap.png',
    tap2: 'images/others/tap2.png',
    hold: 'images/others/hold.png',
    hold2: 'images/others/hold2.png',
  };
  const keys = Object.keys(paths);
  return Promise.all(keys.map(k => rhythmLoadImageSafe(paths[k]))).then(arr => {
    const out = {};
    keys.forEach((k, i) => { out[k] = rhythmMakeSprite(arr[i]); });
    return out;
  });
}

let rhythmJudgeImagesPromise = null;
function rhythmLoadJudgeImages() {
  if (rhythmJudgeImagesPromise) return rhythmJudgeImagesPromise;
  const keys = Object.keys(RHYTHM_JUDGE_TEXT_PATHS);
  rhythmJudgeImagesPromise = Promise.all(keys.map(k => rhythmLoadImageSafe(RHYTHM_JUDGE_TEXT_PATHS[k]))).then(arr => {
    const out = {};
    keys.forEach((k, i) => { out[k] = arr[i]; });
    RHYTHM.judgeImages = out;
    return out;
  });
  return rhythmJudgeImagesPromise;
}

function rhythmSetMsg(text, kind) {
  RHYTHM.settingsMsg = text || '';
  RHYTHM.settingsMsgKind = kind || 'info';
  RHYTHM.settingsMsgUntil = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 2400;
}

function rhythmShowError(err, back) {
  RHYTHM.errorText = err && err.message ? err.message : String(err || '未知错误');
  RHYTHM.errorBack = back || 'list';
  RHYTHM.view = 'error';
}

function rhythmBoot() {
  RHYTHM.view = 'loading';
  RHYTHM.loadingKind = 'boot';
  RHYTHM.loadingText = '正在加载音游界面与曲目索引...';
  RHYTHM.bootDone = 0;
  RHYTHM.bootTotal = 0;
  RHYTHM.bootReady = false;
  RHYTHM.index = [];
  RHYTHM.covers = {};
  rhythmLoadScript(RHYTHM_LEVELS_INDEX_PATH).then(() => {
    if (!Array.isArray(RHYTHM.index) || !RHYTHM.index.length) throw new Error('音游曲目索引为空');
    RHYTHM.loadingText = '正在加载低清曲目封面...';
    RHYTHM.bootTotal = RHYTHM.index.length;
    return Promise.all(RHYTHM.index.map(entry => {
      const id = entry.id || entry.title;
      const coverSrc = rhythmPathRelative(entry, entry.cover || 'cover.jpg');
      return rhythmLoadImageSafe(coverSrc).then(im => {
        RHYTHM.covers[id] = im;
        RHYTHM.bootDone++;
      });
    }));
  }).then(() => {
    RHYTHM.bootReady = true;
    RHYTHM.view = 'list';
    RHYTHM.overlapReport = null;
    RHYTHM.pendingEntry = null;
    RHYTHM.pendingLevel = null;
  }).catch(err => {
    rhythmShowError(err, 'menu');
  });
}

function rhythmEnter() {
  RHYTHM.settings = rhythmReadSettings();
  rhythmInitWindowEvents();
  rhythmStopAllAudio();
  RHYTHM.bindingLane = -1;
  RHYTHM.settingsMsg = '';
  RHYTHM.settingsMsgUntil = 0;
  RHYTHM.currentEntry = null;
  RHYTHM.currentLevel = null;
  RHYTHM.pendingEntry = null;
  RHYTHM.pendingLevel = null;
  RHYTHM.overlapReport = null;
  RHYTHM.finishedResult = null;
  RHYTHM.game = null;
  if (RHYTHM.calib) {
    if (RHYTHM.calib.audio) rhythmStopAudio(RHYTHM.calib.audio);
    RHYTHM.calib = null;
  }
  if (RHYTHM.bootReady) {
    RHYTHM.view = 'list';
    return;
  }
  rhythmBoot();
}

function rhythmShutdown() {
  rhythmStopAllAudio();
  RHYTHM.view = 'list';
  RHYTHM.bindingLane = -1;
  RHYTHM.overlapReport = null;
  RHYTHM.game = null;
  if (RHYTHM.calib) RHYTHM.calib = null;
}

let rhythmWindowEventsBound = false;
function rhythmInitWindowEvents() {
  if (rhythmWindowEventsBound || typeof window === 'undefined') return;
  rhythmWindowEventsBound = true;
  window.addEventListener('blur', () => {
    if (RHYTHM.view === 'playing' && RHYTHM.game && !RHYTHM.game.paused && !RHYTHM.game.finished) {
      rhythmPauseGame();
    }
  });
}

function rhythmPrepareLevel(entry) {
  const cacheKey = entry.id || entry.title || 'level';
  if (RHYTHM.levelCache[cacheKey]) return Promise.resolve(RHYTHM.levelCache[cacheKey]);
  RHYTHM.lastRegisteredLevel = null;
  const dataPromise = rhythmLoadScript(rhythmPathRelative(entry, entry.data || 'data.js')).then(() => {
    const reg = RHYTHM.lastRegisteredLevel;
    if (!reg || typeof reg.raw !== 'string') throw new Error('谱面数据脚本未调用 registerRhythmLevel({ id, raw })');
    return reg;
  });
  const bgPromise = rhythmLoadImageSafe(rhythmPathRelative(entry, entry.bg || 'bg.jpg'));
  const notePromise = rhythmLoadNoteSprites();
  const judgePromise = rhythmLoadJudgeImages();
  const audioPromise = RHYTHM.audioCache[cacheKey]
    ? Promise.resolve(RHYTHM.audioCache[cacheKey])
    : rhythmLoadAudioCandidates(entry).then(a => { RHYTHM.audioCache[cacheKey] = a; return a; });
  return Promise.all([dataPromise, bgPromise, notePromise, audioPromise, judgePromise]).then(parts => {
    const reg = parts[0];
    const bgImg = parts[1];
    const sprites = parts[2];
    const audio = parts[3];
    const chart = rhythmParseChartRaw(reg.raw);
    const levelData = {
      entry,
      id: reg.id || cacheKey,
      raw: reg.raw,
      chart,
      bgImg,
      sprites,
      audio,
      overlaps: rhythmDiagnoseOverlaps(chart.notes),
    };
    RHYTHM.levelCache[cacheKey] = levelData;
    return levelData;
  });
}

function rhythmLoadLevelForPlay(entry) {
  if (RHYTHM.pendingEntry) return;
  rhythmPauseThemeBgm();
  rhythmStopAllAudio();
  RHYTHM.pendingEntry = entry;
  RHYTHM.pendingLevel = null;
  RHYTHM.overlapReport = null;
  RHYTHM.view = 'list';
  const ready = rhythmPrepareLevel(entry).then(level => {
    if (RHYTHM.pendingEntry !== entry) return;
    RHYTHM.pendingLevel = level;
  }).catch(err => {
    if (RHYTHM.pendingEntry !== entry) return;
    RHYTHM.pendingEntry = null;
    RHYTHM.pendingLevel = null;
    rhythmShowError(err, 'list');
  });
  transPlay(() => {
    if (RHYTHM.pendingEntry !== entry) return;
    const level = RHYTHM.pendingLevel;
    if (!level) return;
    if (level.overlaps.length) {
      RHYTHM.overlapReport = { entry, level, overlaps: level.overlaps };
      RHYTHM.pendingEntry = null;
      RHYTHM.pendingLevel = null;
      RHYTHM.view = 'list';
      return;
    }
    rhythmBeginGame(entry, level);
  }, null, ready);
}

function rhythmBeginGame(entry, level) {
  RHYTHM.currentEntry = entry;
  RHYTHM.currentLevel = level;
  RHYTHM.overlapReport = null;
  RHYTHM.pendingEntry = null;
  RHYTHM.pendingLevel = null;
  RHYTHM.finishedResult = null;
  rhythmStartRound();
}

function rhythmStartRound() {
  const entry = RHYTHM.currentEntry;
  const level = RHYTHM.currentLevel;
  if (!entry || !level) return;
  if (RHYTHM.game && RHYTHM.game.audio) rhythmStopAudio(RHYTHM.game.audio);
  const chart = level.chart;
  const chartOffsetMs = Number(chart.meta.offsetMs) || 0;
  const userOffsetMs = RHYTHM.settings.userOffsetMs;
  const notes = chart.notes.map(n => {
    const targetMs = n.timeMs + chartOffsetMs + userOffsetMs;
    const endMs = targetMs + (n.isHold ? n.holdMs : 0);
    const longHold = n.isHold && n.holdMs > RHYTHM_HOLD_IGNORE_HEAD_MS + RHYTHM_HOLD_IGNORE_TAIL_MS;
    const effMs = longHold ? n.holdMs - RHYTHM_HOLD_IGNORE_HEAD_MS - RHYTHM_HOLD_IGNORE_TAIL_MS : 0;
    return {
      ref: n,
      index: n.index,
      lane: n.lane,
      isHold: n.isHold,
      multi: n.multi,
      timeMs: n.timeMs,
      holdMs: n.holdMs,
      base: n.isHold ? RHYTHM_HOLD_BASE : RHYTHM_TAP_BASE,
      targetMs,
      endMs,
      longHold,
      effMs,
      checkStartMs: targetMs + RHYTHM_HOLD_IGNORE_HEAD_MS,
      checkEndMs: endMs - RHYTHM_HOLD_IGNORE_TAIL_MS,
      judged: false,
      grade: null,
      holding: false,
      pressStartT: null,
      effHeldMs: 0,
      headGrade: null,
      headErrorMs: 0,
      headMissed: false,
      tDown: null,
      tUp: null,
      ratio: null,
    };
  });
  const totalBase = notes.reduce((s, n) => s + n.base, 0);
  const audio = level.audio;
  audio.loop = false;
  audio.volume = rhythmCurrentAudioVolume();
  try { audio.onended = null; } catch (e) {}
  try { audio.pause(); } catch (e) {}
  try { audio.currentTime = 0; } catch (e) {}
  const game = {
    entry,
    level,
    audio,
    notes,
    chart,
    chartOffsetMs,
    userOffsetMs,
    totalBase,
    score: 0,
    accuracy: 0,
    counts: { critical: 0, perfect: 0, great: 0, good: 0, miss: 0 },
    combo: 0,
    maxCombo: 0,
    judgedCount: 0,
    paused: false,
    finished: false,
    clock: { audioMs: 0, perf: 0 },
    laneDown: [false, false, false, false],
    laneHold: [null, null, null, null],
    popups: [],
    laneFlash: [0, 0, 0, 0],
    audioError: null,
    chartEndMs: chart.durationMs + chartOffsetMs + userOffsetMs,
    finishReason: '',
    result: null,
    prepRemainMs: RHYTHM_START_PREP_MS,
    prepLastPerf: typeof performance !== 'undefined' ? performance.now() : Date.now(),
  };
  RHYTHM.game = game;
  RHYTHM.view = 'playing';
  RHYTHM.finishedResult = null;
  audio.onended = () => rhythmHandleAudioEnded(game);
}

function rhythmStartGameplayAudio(game) {
  if (!game || game.finished) return;
  const audio = game.audio;
  let playResult = null;
  try { playResult = audio.play(); } catch (e) { game.audioError = '音频播放失败：' + (e && e.message ? e.message : e); return; }
  if (playResult && playResult.catch) {
    playResult.catch(err => {
      if (RHYTHM.game === game) game.audioError = '音频播放失败：' + (err && err.message ? err.message : err);
    });
  }
  rhythmClockStart(game.clock, audio);
}

function rhythmGradePopup(game, lane, grade, errorMs) {
  let fastLate = '';
  if (grade !== 'critical' && Number.isFinite(errorMs) && errorMs !== 0) fastLate = errorMs < 0 ? 'fast' : 'late';
  game.popups.push({ lane, grade, fastLate, t: 0, dur: RHYTHM_JUDGE_POPUP_HOLD + RHYTHM_JUDGE_POPUP_FADE });
  if (game.popups.length > 16) game.popups.shift();
  game.laneFlash[lane] = 1;
}

function rhythmApplyJudgement(game, note, grade) {
  if (note.judged) return;
  note.judged = true;
  note.grade = grade;
  game.judgedCount++;
  if (!game.counts[grade]) game.counts[grade] = 0;
  game.counts[grade]++;
  const gain = rhythmScoreFor(grade, note.base);
  note.gain = gain;
  game.score += gain;
  game.accuracy = rhythmAccuracy(game.score, game.totalBase);
  if (grade === 'miss') game.combo = 0;
  else {
    game.combo++;
    if (game.combo > game.maxCombo) game.maxCombo = game.combo;
  }
  if (note.holding) {
    note.holding = false;
    if (game.laneHold[note.lane] === note) game.laneHold[note.lane] = null;
  }
  rhythmGradePopup(game, note.lane, grade, note.headErrorMs);
}

function rhythmFinalizeTap(game, note, grade) {
  if (note.judged) return;
  rhythmApplyJudgement(game, note, grade);
}

function rhythmFinishHoldSegment(note, tRelease) {
  if (!note || !note.holding) return;
  const start = note.pressStartT != null ? note.pressStartT : note.tDown;
  if (start != null && Number.isFinite(tRelease)) {
    const release = Math.min(note.endMs, Math.max(start, tRelease));
    const segStart = Math.max(start, note.checkStartMs);
    const segEnd = Math.min(release, note.checkEndMs);
    if (segEnd > segStart) note.effHeldMs = (note.effHeldMs || 0) + (segEnd - segStart);
    note.tUp = release;
  }
  note.holding = false;
  note.pressStartT = null;
}

function rhythmFinalizeHold(game, note, tUp, nowMs) {
  if (note.judged) return;
  if (note.holding) rhythmFinishHoldSegment(note, Math.min(note.endMs, tUp));
  note.holding = false;
  note.pressStartT = null;
  if (game.laneHold[note.lane] === note) game.laneHold[note.lane] = null;
  if (!note.longHold) {
    const grade = (note.headGrade && note.headGrade !== 'miss') ? note.headGrade : 'miss';
    note.ratio = grade === 'miss' ? 0 : 1;
    rhythmApplyJudgement(game, note, grade);
    return;
  }
  const ratio = rhythmHoldRatioFromHeld(note.effMs, note.effHeldMs, note.tDown != null);
  note.ratio = ratio;
  const head = (note.headMissed || !note.headGrade || note.headGrade === 'miss') ? 'miss' : note.headGrade;
  rhythmApplyJudgement(game, note, rhythmHoldFinalGrade(head, ratio));
}

function rhythmAdvanceJudgements(game, nowMs) {
  if (!game || game.finished) return;
  for (const note of game.notes) {
    if (note.judged) continue;
    if (note.isHold && note.longHold) {
      if (note.holding) {
        if (nowMs >= note.endMs) rhythmFinalizeHold(game, note, note.endMs, nowMs);
      } else {
        if (note.tDown == null && !note.headMissed && nowMs > note.targetMs + 150) {
          note.headMissed = true;
          note.headGrade = 'miss';
        }
        if (nowMs >= note.endMs) {
          rhythmFinalizeHold(game, note, note.endMs, nowMs);
        }
      }
    } else if (nowMs > note.targetMs + 150) {
      rhythmFinalizeTap(game, note, 'miss');
    }
  }
}

function rhythmFinalizeAllPending(game, nowMs) {
  if (!game) return;
  for (const note of game.notes) {
    if (note.judged) continue;
    if (note.isHold && note.longHold) {
      if (note.holding) rhythmFinalizeHold(game, note, Math.min(nowMs, note.endMs), nowMs);
      else rhythmFinalizeHold(game, note, note.endMs, nowMs);
    } else {
      rhythmFinalizeTap(game, note, 'miss');
    }
  }
}

function rhythmFinishGame(game, reason) {
  if (!game || game.finished) return;
  game.finished = true;
  game.paused = true;
  game.finishReason = reason || '';
  if (game.audio) {
    try { game.audio.onended = null; } catch (e) {}
    try { game.audio.pause(); } catch (e) {}
  }
  game.accuracy = rhythmAccuracy(game.score, game.totalBase);
  game.result = {
    score: game.score,
    accuracy: game.accuracy,
    counts: Object.assign({}, game.counts),
    maxCombo: game.maxCombo,
    totalNotes: game.notes.length,
    baseTotal: game.totalBase,
    reason: game.finishReason,
  };
  RHYTHM.finishedResult = game.result;
  RHYTHM.view = 'result';
}

function rhythmHandleAudioEnded(game) {
  if (!game || RHYTHM.game !== game || game.finished) return;
  const now = game.audio && typeof game.audio.currentTime === 'number'
    ? game.audio.currentTime * 1000
    : game.chartEndMs;
  rhythmAdvanceJudgements(game, now);
  rhythmFinalizeAllPending(game, now);
  rhythmFinishGame(game, 'audio');
}

function rhythmPauseGame() {
  const g = RHYTHM.game;
  if (!g || g.finished || g.paused) return;
  if (g.prepRemainMs > 0) {
    g.paused = true;
    g.prepLastPerf = null;
    try { g.audio.pause(); } catch (e) {}
    return;
  }
  const perf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const nowMs = rhythmClockAt(g.clock, g.audio, perf);
  for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) {
    const note = g.laneHold[lane];
    if (note && note.holding) {
      rhythmFinishHoldSegment(note, nowMs);
      g.laneHold[lane] = null;
    }
    g.laneDown[lane] = false;
  }
  rhythmAdvanceJudgements(g, nowMs);
  rhythmClockSync(g.clock, g.audio);
  g.paused = true;
  try { g.audio.pause(); } catch (e) {}
}

function rhythmResumeGame() {
  const g = RHYTHM.game;
  if (!g || g.finished || !g.paused) return;
  g.paused = false;
  g.audioError = null;
  if (g.prepRemainMs > 0) {
    g.prepLastPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return;
  }
  const p = g.audio.play();
  if (p && p.catch) p.catch(err => { if (RHYTHM.game === g) g.audioError = '音频播放失败：' + (err && err.message ? err.message : err); });
  rhythmClockStart(g.clock, g.audio);
}

function rhythmPressLane(lane, perfNow) {
  const g = RHYTHM.game;
  if (RHYTHM.view !== 'playing' || !g || g.paused || g.finished) return;
  if (g.prepRemainMs > 0) return;
  if (!g.audio || g.audio.paused) return;
  if (g.laneHold[lane]) return;
  const t = rhythmClockAt(g.clock, g.audio, perfNow);
  rhythmAdvanceJudgements(g, t);
  if (g.finished) return;
  let resumable = null;
  for (const n of g.notes) {
    if (n.judged || !n.isHold || !n.longHold || n.holding || n.lane !== lane) continue;
    if (n.tDown == null || t >= n.endMs) continue;
    if (!resumable || n.endMs < resumable.endMs || (n.endMs === resumable.endMs && n.index < resumable.index)) resumable = n;
  }
  if (resumable) {
    g.laneDown[lane] = true;
    resumable.holding = true;
    resumable.pressStartT = t;
    g.laneHold[lane] = resumable;
    return;
  }
  let best = null;
  let bestDiff = Infinity;
  for (const n of g.notes) {
    if (n.judged || n.holding || n.lane !== lane) continue;
    if (n.isHold) {
      if (!n.longHold) {
        if (t < n.targetMs - 150 || t > n.targetMs + 150) continue;
      } else {
        if (n.tDown != null) continue;
        if (!n.headMissed) {
          if (t < n.targetMs - 150 || t > n.targetMs + 150) continue;
        } else if (t >= n.endMs) continue;
      }
    } else if (t < n.targetMs - 150 || t > n.targetMs + 150) {
      continue;
    }
    const diff = Math.abs(t - n.targetMs);
    if (diff < bestDiff) { best = n; bestDiff = diff; }
  }
  if (!best) return;
  g.laneDown[lane] = true;
  if (!best.isHold || !best.longHold) {
    best.headErrorMs = t - best.targetMs;
    best.tDown = t;
    best.tUp = t;
    best.headGrade = rhythmTapGrade(Math.abs(best.headErrorMs));
    rhythmFinalizeTap(g, best, best.headGrade);
    return;
  }
  best.holding = true;
  best.pressStartT = t;
  best.tDown = t;
  if (!best.headMissed) {
    best.headErrorMs = t - best.targetMs;
    best.headGrade = rhythmTapGrade(Math.abs(best.headErrorMs));
    if (best.headGrade === 'miss') {
      best.headMissed = true;
      best.headGrade = 'miss';
    }
  } else {
    best.headGrade = 'miss';
    best.headErrorMs = t - best.targetMs;
  }
  g.laneHold[lane] = best;
  if (t >= best.endMs) rhythmFinalizeHold(g, best, best.endMs, t);
}

function rhythmReleaseLane(lane, perfNow) {
  const g = RHYTHM.game;
  if (!g || g.finished) return;
  if (lane >= 0 && lane < RHYTHM_LANE_COUNT) g.laneDown[lane] = false;
  if (RHYTHM.view !== 'playing' || g.paused || g.prepRemainMs > 0) return;
  if (!g.audio || g.audio.paused) return;
  const note = g.laneHold[lane];
  if (!note || !note.holding) return;
  const t = rhythmClockAt(g.clock, g.audio, perfNow);
  if (t >= note.endMs) {
    rhythmFinalizeHold(g, note, note.endMs, t);
    return;
  }
  rhythmFinishHoldSegment(note, t);
  if (g.laneHold[lane] === note) g.laneHold[lane] = null;
}

function rhythmStopGameToList() {
  if (RHYTHM.game) {
    if (RHYTHM.game.audio) rhythmStopAudio(RHYTHM.game.audio);
    RHYTHM.game = null;
  }
  RHYTHM.view = 'list';
  RHYTHM.overlapReport = null;
  RHYTHM.finishedResult = null;
  rhythmResumeThemeBgm();
}

function rhythmUpdate(raw) {
  const dt = Math.max(0, Math.min(0.05, typeof raw === 'number' ? raw : 0));
  if (RHYTHM.view === 'playing' && RHYTHM.game && !RHYTHM.game.finished) {
    const g = RHYTHM.game;
    if (g.audioError) {
      const msg = g.audioError;
      rhythmStopAudio(g.audio);
      RHYTHM.game = null;
      rhythmShowError(new Error(msg), 'list');
      return;
    }
    if (g.prepRemainMs > 0) {
      if (!g.paused) {
        const pnow = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const last = Number.isFinite(g.prepLastPerf) ? g.prepLastPerf : pnow;
        const elapsed = Math.max(0, Math.min(1000, pnow - last));
        g.prepLastPerf = pnow;
        g.prepRemainMs = Math.max(0, g.prepRemainMs - elapsed);
        if (g.prepRemainMs <= 0) rhythmStartGameplayAudio(g);
      }
      return;
    }
    const perf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let nowMs = rhythmClockAt(g.clock, g.audio, perf);
    if (g.audio && !g.audio.paused) rhythmClockSync(g.clock, g.audio);
    if (nowMs < 0) nowMs = 0;
    if (!g.paused) {
      for (const pop of g.popups) pop.t += dt;
      g.popups = g.popups.filter(pop => pop.t < pop.dur);
      for (let i = 0; i < RHYTHM_LANE_COUNT; i++) g.laneFlash[i] = Math.max(0, g.laneFlash[i] - dt * 4.5);
      rhythmAdvanceJudgements(g, nowMs);
      if (!g.finished) {
        if (g.audio && g.audio.ended) {
          rhythmFinalizeAllPending(g, nowMs);
          rhythmFinishGame(g, 'audio');
        } else if (g.judgedCount >= g.notes.length && nowMs >= g.chartEndMs) {
          rhythmFinishGame(g, 'chart');
        }
      }
    }
  }
  if (RHYTHM.view === 'calib' && RHYTHM.calib && RHYTHM.calib.phase === 'running') {
    const c = RHYTHM.calib;
    if (c.audio && !c.audio.paused) rhythmClockSync(c.clock, c.audio);
    if (c.audio && c.audio.ended) {
      if (c.errors.length > 0) rhythmCalibCompute();
      else {
        c.phase = 'done';
        c.msg = '音频已结束，请点击重新校准。';
        rhythmClockSync(c.clock, c.audio);
      }
    }
  }
}

function rhythmBox(x, y, w, h, r) {
  roundRect(x, y, w, h, r == null ? 16 : r);
}

function rhythmDrawBlurredBg() {
  const bg = (typeof imgs !== 'undefined' && (imgs['theme_bg_' + SETTINGS.theme] || imgs.bg)) || null;
  if (bg) {
    const bl = CFG.bgBlur;
    ctx.save();
    ctx.filter = 'blur(' + bl + 'px)';
    ctx.drawImage(bg, -bl, -bl, CFG.W + bl * 2, CFG.H + bl * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = '#1b2230';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
  }
}

function rhythmDrawPanel(rect, alpha) {
  ctx.fillStyle = 'rgba(18,22,32,' + (alpha == null ? 0.86 : alpha) + ')';
  rhythmBox(rect.x, rect.y, rect.w, rect.h, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
}

function rhythmDrawButton(rect, label, opts) {
  opts = opts || {};
  const hovered = !opts.disabled && typeof state !== 'undefined' && state.mouse && inRect(state.mouse, rect);
  const active = !!opts.active;
  const disabled = !!opts.disabled;
  ctx.save();
  ctx.fillStyle = disabled
    ? 'rgba(70,76,90,0.35)'
    : active
      ? 'rgba(255,225,77,0.24)'
      : hovered
        ? 'rgba(62,96,148,0.92)'
        : 'rgba(32,44,66,0.86)';
  rhythmBox(rect.x, rect.y, rect.w, rect.h, opts.radius == null ? 14 : opts.radius);
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(255,225,77,0.95)' : disabled ? 'rgba(255,255,255,0.14)' : hovered ? 'rgba(190,225,255,0.95)' : 'rgba(255,255,255,0.38)';
  ctx.lineWidth = active ? 3 : 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = disabled ? 'rgba(255,255,255,0.35)' : (opts.color || '#ffffff');
  const fs = opts.font || Math.min(34, Math.max(18, rect.h * 0.5));
  ctx.font = (opts.bold === false ? '' : 'bold ') + fs + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

function rhythmDrawContainImage(img, box, alpha) {
  if (!img) return false;
  const iw = img.width || img.naturalWidth || 0;
  const ih = img.height || img.naturalHeight || 0;
  if (!iw || !ih) return false;
  const k = Math.min(box.w / iw, box.h / ih);
  const w = iw * k;
  const h = ih * k;
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
  ctx.restore();
  return true;
}

function rhythmDrawCoverBox(img, box) {
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  rhythmBox(box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();
  if (!rhythmDrawContainImage(img, { x: box.x + 6, y: box.y + 6, w: box.w - 12, h: box.h - 12 }, 1)) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO COVER', box.x + box.w / 2, box.y + box.h / 2);
  }
}

function rhythmListRects() {
  const panel = { x: 224, y: 140, w: CFG.W - 448, h: 920 };
  const back = { x: CFG.menu.btnPad, y: CFG.menu.btnY, w: CFG.menu.btnW, h: CFG.menu.btnH };
  const settings = { x: CFG.W - CFG.menu.btnPad - CFG.menu.btnW, y: CFG.menu.btnY, w: CFG.menu.btnW, h: CFG.menu.btnH };
  const entries = RHYTHM.index;
  const n = entries.length;
  const contentTop = panel.y + 128;
  const contentH = panel.h - 128 - 100;
  const gap = 22;
  const cardH = n <= 1 ? Math.min(300, contentH) : Math.min(228, Math.floor((contentH - gap * (n - 1)) / n));
  const totalH = cardH * n + gap * Math.max(0, n - 1);
  const startY = contentTop + Math.max(0, Math.floor((contentH - totalH) / 2));
  const cards = entries.map((entry, i) => {
    const card = { x: panel.x + 60, y: startY + i * (cardH + gap), w: panel.w - 120, h: cardH };
    const start = { x: card.x + card.w - 250, y: card.y + (card.h - 72) / 2, w: 210, h: 72 };
    return { entry, card, start, coverBox: { x: card.x + 20, y: card.y + 20, w: card.h - 40, h: card.h - 40 } };
  });
  return { panel, back, settings, cards };
}

function rhythmSettingsRects() {
  const p = { x: 324, y: 156, w: 1400, h: 840 };
  const keyBtns = RHYTHM_DEFAULT_KEYS.map((_, i) => ({ x: 700 + i * 186, y: p.y + 112, w: 170, h: 64 }));
  const resetKeys = { x: 1450, y: p.y + 112, w: 190, h: 64 };
  const speedBtns = [
    { x: 760, y: p.y + 216, w: 130, h: 64, act: -1 },
    { x: 906, y: p.y + 216, w: 130, h: 64, act: -0.1 },
    { x: 1052, y: p.y + 216, w: 130, h: 64, act: 0.1 },
    { x: 1198, y: p.y + 216, w: 130, h: 64, act: 1 },
  ];
  const multiBtn = { x: 760, y: p.y + 320, w: 260, h: 64 };
  const offsetMinus10 = { x: 760, y: p.y + 432, w: 110, h: 64 };
  const offsetMinus1 = { x: 886, y: p.y + 432, w: 110, h: 64 };
  const offsetPlus1 = { x: 1012, y: p.y + 432, w: 110, h: 64 };
  const offsetPlus10 = { x: 1138, y: p.y + 432, w: 110, h: 64 };
  const offsetSave = { x: 1280, y: p.y + 432, w: 150, h: 64 };
  const offsetClear = { x: 1446, y: p.y + 432, w: 140, h: 64 };
  const back = { x: (CFG.W - 320) / 2, y: p.y + 720, w: 320, h: 64 };
  return { p, keyBtns, resetKeys, speedBtns, multiBtn, offsetMinus10, offsetMinus1, offsetPlus1, offsetPlus10, offsetSave, offsetClear, back };
}

function rhythmPauseRects() {
  const p = { x: 694, y: 206, w: 660, h: 520 };
  const cx = p.x + p.w / 2;
  const resume = { x: cx - 160, y: p.y + 190, w: 320, h: 64 };
  const restart = { x: cx - 160, y: p.y + 278, w: 320, h: 64 };
  const quit = { x: cx - 160, y: p.y + 366, w: 320, h: 64 };
  return { p, resume, restart, quit };
}

function rhythmResultRects() {
  const p = { x: 474, y: 166, w: 1100, h: 820 };
  const retry = { x: p.x + 210, y: p.y + 690, w: 300, h: 64 };
  const list = { x: p.x + 590, y: p.y + 690, w: 300, h: 64 };
  return { p, retry, list };
}

function rhythmOverlapRects() {
  const p = { x: 464, y: 216, w: 1120, h: 720 };
  const cont = { x: p.x + 250, y: p.y + 610, w: 280, h: 64 };
  const cancel = { x: p.x + 590, y: p.y + 610, w: 280, h: 64 };
  return { p, cont, cancel };
}

function rhythmCalibRects() {
  const p = { x: 324, y: 116, w: 1400, h: 920 };
  const restart = { x: p.x + 140, y: p.y + 800, w: 280, h: 64 };
  const save = { x: p.x + 460, y: p.y + 800, w: 280, h: 64 };
  const clear = { x: p.x + 780, y: p.y + 800, w: 220, h: 64 };
  const back = { x: p.x + 1040, y: p.y + 800, w: 220, h: 64 };
  return { p, restart, save, clear, back };
}

function rhythmErrorRects() {
  const p = { x: 504, y: 376, w: 1040, h: 400 };
  const back = { x: p.x + (p.w - 320) / 2, y: p.y + 280, w: 320, h: 64 };
  return { p, back };
}

function rhythmDrawLoading() {
  rhythmDrawBlurredBg();
  const panel = { x: (CFG.W - 760) / 2, y: (CFG.H - 280) / 2, w: 760, h: 280 };
  rhythmDrawPanel(panel, 0.9);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('音游', CFG.W / 2, panel.y + 70);
  ctx.font = '28px sans-serif';
  ctx.fillText(RHYTHM.loadingText || '正在加载...', CFG.W / 2, panel.y + 148);
  if (RHYTHM.loadingKind === 'boot' && RHYTHM.bootTotal > 0) {
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#ffe14d';
    ctx.fillText('低清封面 ' + RHYTHM.bootDone + ' / ' + RHYTHM.bootTotal, CFG.W / 2, panel.y + 204);
  } else {
    ctx.font = '24px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText('请稍候...', CFG.W / 2, panel.y + 204);
  }
}

function rhythmDrawError() {
  rhythmDrawBlurredBg();
  const m = rhythmErrorRects();
  rhythmDrawPanel(m.p, 0.92);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('音游加载失败', m.p.x + m.p.w / 2, m.p.y + 76);
  ctx.fillStyle = '#ffb3b3';
  ctx.font = '26px sans-serif';
  const msg = String(RHYTHM.errorText || '未知错误');
  const maxW = m.p.w - 120;
  const chars = msg.split('');
  const lines = [];
  let cur = '';
  for (const ch of chars) {
    if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
    else cur += ch;
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, 4);
  shown.forEach((line, i) => ctx.fillText(line, m.p.x + m.p.w / 2, m.p.y + 146 + i * 38));
  rhythmDrawButton(m.back, '返回');
}

function rhythmDrawList() {
  rhythmDrawBlurredBg();
  const m = rhythmListRects();
  rhythmDrawButton(m.back, '返回');
  rhythmDrawButton(m.settings, '设置');
  rhythmDrawPanel(m.panel, 0.78);
  for (const c of m.cards) {
    const e = c.entry;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rhythmBox(c.card.x, c.card.y, c.card.w, c.card.h, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke();
    const cover = RHYTHM.covers[e.id || e.title] || null;
    rhythmDrawCoverBox(cover, c.coverBox);
    const tx = c.coverBox.x + c.coverBox.w + 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + Math.min(48, c.card.h * 0.22) + 'px sans-serif';
    ctx.fillText(e.title || e.id || '未命名谱面', tx, c.card.y + c.card.h * 0.27);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '26px sans-serif';
    ctx.fillText(e.artist || '未知曲师', tx, c.card.y + c.card.h * 0.48);
    const diffText = (e.diff || 'Diff') + (e.lv != null ? '  Lv.' + e.lv : '');
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(diffText, tx, c.card.y + c.card.h * 0.68);
    if (e.des) {
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '23px sans-serif';
      ctx.fillText('谱师：' + e.des, tx, c.card.y + c.card.h * 0.86);
    }
    rhythmDrawButton(c.start, '开始');
  }
}

function rhythmDrawOverlapModal() {
  const r = RHYTHM.overlapReport;
  if (!r) return;
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const m = rhythmOverlapRects();
  rhythmDrawPanel(m.p, 0.96);
  const cx = m.p.x + m.p.w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb86b';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('谱面存在同轨重叠或重复音符', cx, m.p.y + 74);
  ctx.fillStyle = '#fff';
  ctx.font = '26px sans-serif';
  ctx.fillText(
    '共检测到 ' + r.overlaps.length + ' 处重叠/重复对。游玩仍会按原始谱面加载，不会自动去重、修改或裁剪 Hold。',
    cx, m.p.y + 126
  );
  ctx.textAlign = 'left';
  ctx.font = '23px sans-serif';
  const lines = [];
  for (const item of r.overlaps) {
    const lane = item.lane + 1;
    if (item.kind === 'duplicate') {
      lines.push('轨道 ' + lane + '：' + rhythmFormatTime(item.timeMs) + ' 同槽同轨有 ' + item.count + ' 个音符');
    } else {
      lines.push(
        '轨道 ' + lane + '：' + rhythmFormatTime(item.timeMs) + ' 的 Hold 结束于 ' +
        rhythmFormatTime(item.endMs) + '，与 ' + rhythmFormatTime(item.otherMs) + ' 的音符重叠 ' +
        Math.round(item.overlapMs) + ' ms'
      );
    }
    if (lines.length >= 9) break;
  }
  lines.forEach((line, i) => {
    ctx.fillStyle = '#ffd9d9';
    ctx.fillText(line, m.p.x + 70, m.p.y + 194 + i * 39);
  });
  if (r.overlaps.length > lines.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('……其余 ' + (r.overlaps.length - lines.length) + ' 处未在此展开', m.p.x + 70, m.p.y + 194 + lines.length * 39 + 6);
  }
  rhythmDrawButton(m.cont, '继续');
  rhythmDrawButton(m.cancel, '返回列表');
}

function rhythmDrawSettings() {
  rhythmDrawBlurredBg();
  const m = rhythmSettingsRects();
  rhythmDrawPanel(m.p, 0.92);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('设置', CFG.W / 2, m.p.y + 58);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('轨道键位', 404, m.keyBtns[0].y + 32);
  for (let i = 0; i < RHYTHM_LANE_COUNT; i++) {
    const label = RHYTHM.bindingLane === i ? '按下按键...' : rhythmKeyLabel(RHYTHM.settings.keys[i]);
    rhythmDrawButton(m.keyBtns[i], (i + 1) + '：' + label, { active: RHYTHM.bindingLane === i, font: 27 });
  }
  rhythmDrawButton(m.resetKeys, '恢复默认', { font: 26 });

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('流速：' + RHYTHM.settings.speed.toFixed(1) + '×', 404, m.speedBtns[0].y + 32);
  for (const b of m.speedBtns) {
    rhythmDrawButton(b, (b.act > 0 ? '+' : '') + b.act.toFixed(1), { font: 26 });
  }

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('多押提示：' + (RHYTHM.settings.multiHint ? '开启' : '关闭'), 404, m.multiBtn.y + 32);
  rhythmDrawButton(m.multiBtn, RHYTHM.settings.multiHint ? '当前：开启' : '当前：关闭', { active: RHYTHM.settings.multiHint, font: 27 });

  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(404, m.p.y + 404);
  ctx.lineTo(1644, m.p.y + 404);
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('音频延迟：' + rhythmFormatMs(RHYTHM.settings.userOffsetMs), 404, m.offsetMinus10.y + 32);
  rhythmDrawButton(m.offsetMinus10, '-10 ms', { font: 25 });
  rhythmDrawButton(m.offsetMinus1, '-1 ms', { font: 25 });
  rhythmDrawButton(m.offsetPlus1, '+1 ms', { font: 25 });
  rhythmDrawButton(m.offsetPlus10, '+10 ms', { font: 25 });
  rhythmDrawButton(m.offsetSave, '保存', { font: 25 });
  rhythmDrawButton(m.offsetClear, '清零', { font: 25 });

  if (RHYTHM.settingsMsg) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now <= RHYTHM.settingsMsgUntil) {
      ctx.textAlign = 'center';
      ctx.fillStyle = RHYTHM.settingsMsgKind === 'error' ? '#ff8f8f' : '#9ff5a8';
      ctx.font = 'bold 25px sans-serif';
      ctx.fillText(RHYTHM.settingsMsg, CFG.W / 2, m.p.y + 610);
      ctx.textAlign = 'left';
    }
  }
  rhythmDrawButton(m.back, '返回');
}

function rhythmDrawPause() {
  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const m = rhythmPauseRects();
  rhythmDrawPanel(m.p, 0.95);
  const cx = m.p.x + m.p.w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('暂停', cx, m.p.y + 80);
  rhythmDrawButton(m.resume, '继续');
  rhythmDrawButton(m.restart, '重开');
  rhythmDrawButton(m.quit, '退出');
}

function rhythmDrawResult() {
  rhythmDrawBlurredBg();
  if (RHYTHM.currentLevel && RHYTHM.currentLevel.bgImg) {
    rhythmDrawContainImage(RHYTHM.currentLevel.bgImg, { x: 0, y: 0, w: CFG.W, h: CFG.H }, 0.16);
  }
  const g = RHYTHM.game;
  const res = (g && g.result) || RHYTHM.finishedResult;
  if (!res) return;
  const m = rhythmResultRects();
  rhythmDrawPanel(m.p, 0.92);
  const cx = m.p.x + m.p.w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  const entry = (g && g.entry) || RHYTHM.currentEntry || {};
  const titleText = entry.title || '未命名谱面';
  let titleFont = 54;
  ctx.font = 'bold ' + titleFont + 'px sans-serif';
  while (titleFont > 30 && ctx.measureText(titleText).width > m.p.w - 120) {
    titleFont -= 2;
    ctx.font = 'bold ' + titleFont + 'px sans-serif';
  }
  ctx.fillText(titleText, cx, m.p.y + 64);
  ctx.font = '30px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText(entry.artist || '', cx, m.p.y + 116);
  ctx.font = '28px sans-serif';
  ctx.fillText((entry.diff || '') + (entry.lv != null ? ' Lv.' + entry.lv : ''), cx, m.p.y + 158);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 82px sans-serif';
  ctx.fillText(String(Math.round(res.score)), cx, m.p.y + 246);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('acc：' + res.accuracy.toFixed(2) + '%', cx, m.p.y + 318);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(m.p.x + 110, m.p.y + 366);
  ctx.lineTo(m.p.x + m.p.w - 110, m.p.y + 366);
  ctx.stroke();

  const rows = [
    ['critical', 'Critical Perfect'],
    ['perfect', 'Perfect'],
    ['great', 'Great'],
    ['good', 'Good'],
    ['miss', 'Miss'],
  ];
  rows.forEach((row, i) => {
    const y = m.p.y + 408 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = RHYTHM_GRADE_COLOR[row[0]];
    ctx.font = 'bold 27px sans-serif';
    ctx.fillText(row[1], m.p.x + 140, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(String(res.counts[row[0]] || 0), m.p.x + m.p.w - 140, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('MAX COMBO：' + res.maxCombo, cx, m.p.y + 636);
  rhythmDrawButton(m.retry, '重试');
  rhythmDrawButton(m.list, '返回列表');
}

function rhythmDrawCalibration() {
  rhythmDrawBlurredBg();
  const c = RHYTHM.calib;
  const m = rhythmCalibRects();
  rhythmDrawPanel(m.p, 0.92);
  const cx = CFG.W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('偏移校准', cx, m.p.y + 58);
  ctx.font = '26px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText('跳过开场后播放曲目音频；看到圆环收拢到目标圈时按 [空格]。', cx, m.p.y + 120);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '23px sans-serif';
  ctx.fillText('按键瞬间记录 performance.now() 并映射到音频时间；误差 = 按键音频时间 - 目标时间；取有符号中位数。', cx, m.p.y + 160);

  let nowMs = 0;
  if (c) {
    if (c.phase === 'running') nowMs = rhythmClockAt(c.clock, c.audio, typeof performance !== 'undefined' ? performance.now() : Date.now());
    else nowMs = c.clock.audioMs || 0;
  }
  const ringCx = cx;
  const ringCy = m.p.y + 392;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,225,77,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, 122, 0, Math.PI * 2);
  ctx.stroke();
  if (c && c.phase === 'running') {
    const pos = (nowMs - c.gridStartMs) / c.intervalMs;
    const frac = pos >= 0 ? pos - Math.floor(pos) : 0;
    const radius = 110 + (1 - frac) * 90;
    ctx.strokeStyle = '#8ef0ff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(142,240,255,0.85)';
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (c) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  const count = c ? c.errors.length : 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('已完成按键：' + count + ' / ' + (c ? c.targetCount : 16), cx, m.p.y + 624);
  if (c && c.lastErrorMs != null && c.phase === 'running') {
    ctx.fillStyle = 'rgba(255,255,255,0.66)';
    ctx.font = '24px sans-serif';
    ctx.fillText('上一次误差：' + (c.lastErrorMs >= 0 ? '+' : '') + c.lastErrorMs.toFixed(1) + ' ms', cx, m.p.y + 668);
  }
  if (c && c.resultMs != null) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('建议偏移：' + rhythmFormatMs(c.resultMs), cx, m.p.y + 690);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '23px sans-serif';
    const raw = c.medianRawMs != null ? c.medianRawMs.toFixed(1) : String(c.resultMs);
    ctx.fillText('有符号中位数 ' + raw + ' ms（自动结果限制在 ±300 ms）', cx, m.p.y + 734);
  } else if (c && c.phase === 'running') {
    ctx.fillStyle = 'rgba(255,255,255,0.64)';
    ctx.font = '23px sans-serif';
    ctx.fillText('正在校准，请跟随节拍按空格...', cx, m.p.y + 700);
  }
  if (c && c.msg) {
    ctx.fillStyle = c.msg.indexOf('失败') >= 0 ? '#ff8f8f' : '#9ff5a8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(c.msg, cx, m.p.y + 766);
  }
  const saveDisabled = !c || c.resultMs == null;
  rhythmDrawButton(m.restart, '重新校准', { font: 27 });
  rhythmDrawButton(m.save, '保存', { disabled: saveDisabled, font: 27 });
  rhythmDrawButton(m.clear, '清零', { font: 27 });
  rhythmDrawButton(m.back, '返回', { font: 27 });
}

function rhythmDrawHold(sprite, laneX, bottomY, height, alpha, grey) {
  const laneW = RHYTHM_LANE_W;
  const holdW = RHYTHM_HOLD_VISIBLE_W;
  const x = laneX + (laneW - holdW) / 2;
  const hasSprite = !!(sprite && sprite.img);
  const dim = (sprite && sprite.dim) || 2048;
  const capSrc = (sprite && sprite.capSrc) || 500;
  const srcX = dim * RHYTHM_HOLD_ALPHA_X0;
  const srcW = dim * (RHYTHM_HOLD_ALPHA_X1 - RHYTHM_HOLD_ALPHA_X0);
  const srcY0 = dim * RHYTHM_HOLD_ALPHA_Y0;
  const srcY1 = dim * RHYTHM_HOLD_ALPHA_Y1;
  const srcH = srcY1 - srcY0;
  const topSrcH = Math.min(capSrc, srcH);
  const botSrcH = Math.min(capSrc, srcH);
  const scale = holdW / srcW;
  const capTopH = topSrcH * scale;
  const capBotH = botSrcH * scale;
  const capSumH = capTopH + capBotH;
  const headOffset = RHYTHM_TAP_BOTTOM_OFFSET;
  if (height < RHYTHM_TAP_VISIBLE_LEN) height = RHYTHM_TAP_VISIBLE_LEN;
  const yTop = bottomY - height + headOffset;
  const yBot = bottomY + headOffset;
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  if (!hasSprite) {
    ctx.fillStyle = grey ? 'rgba(150,156,168,0.6)' : 'rgba(255,120,190,0.72)';
    rhythmBox(x, yTop, holdW, Math.max(4, height), 14);
    ctx.fill();
    ctx.strokeStyle = grey ? 'rgba(210,214,222,0.65)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (grey) ctx.filter = 'grayscale(1) brightness(0.68)';
  const img = sprite.img;
  if (height >= capSumH) {
    ctx.drawImage(img, srcX, srcY0, srcW, topSrcH, x, yTop, holdW, capTopH);
    const midH = height - capSumH;
    const srcMid = srcH - topSrcH - botSrcH;
    if (midH > 0 && srcMid > 0) {
      ctx.drawImage(img, srcX, srcY0 + topSrcH, srcW, srcMid, x, yTop + capTopH, holdW, midH);
    }
    ctx.drawImage(img, srcX, srcY1 - botSrcH, srcW, botSrcH, x, yBot - capBotH, holdW, capBotH);
  } else {
    const half = Math.max(0.5, height / 2);
    ctx.drawImage(img, srcX, srcY0, srcW, topSrcH, x, yTop, holdW, half);
    ctx.drawImage(img, srcX, srcY1 - botSrcH, srcW, botSrcH, x, yBot - half, holdW, half);
  }
  ctx.restore();
}

function rhythmDrawTap(sprite, cx, cy, laneW, alpha) {
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  if (!sprite || !sprite.img) {
    ctx.fillStyle = 'rgba(255,110,170,0.82)';
    ctx.beginPath();
    ctx.arc(cx, cy, laneW * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    return;
  }
  const size = laneW * RHYTHM_TAP_DRAW_RATIO;
  ctx.drawImage(sprite.img, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();
}

function rhythmDrawJudgePopup(pop, laneCx, y, alpha) {
  const imgs = RHYTHM.judgeImages || {};
  const jimg = imgs[pop.grade];
  const jw = jimg ? (jimg.width || jimg.naturalWidth || 0) : 0;
  const jh = jimg ? (jimg.height || jimg.naturalHeight || 0) : 0;
  if (jw > 0 && jh > 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(jimg, laneCx - jw / 2, y - jh / 2, jw, jh);
    const sub = pop.fastLate ? imgs[pop.fastLate] : null;
    const sw0 = sub ? (sub.width || sub.naturalWidth || 0) : 0;
    const sh0 = sub ? (sub.height || sub.naturalHeight || 0) : 0;
    if (sw0 > 0 && sh0 > 0) {
      const sw = sw0 * RHYTHM_JUDGE_SUB_SCALE;
      const sh = sh0 * RHYTHM_JUDGE_SUB_SCALE;
      ctx.drawImage(sub, laneCx - sw / 2, y - jh / 2 - RHYTHM_JUDGE_SUB_GAP - sh, sw, sh);
    }
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = RHYTHM_GRADE_COLOR[pop.grade] || '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 4;
  ctx.strokeText(RHYTHM_GRADE_LABEL[pop.grade] || '', laneCx, y);
  ctx.fillText(RHYTHM_GRADE_LABEL[pop.grade] || '', laneCx, y);
  ctx.restore();
}

function rhythmDrawGameplay() {
  rhythmDrawBlurredBg();
  ctx.fillStyle = 'rgba(4,8,16,0.58)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const g = RHYTHM.game;
  if (g && g.level && g.level.bgImg) {
    rhythmDrawContainImage(g.level.bgImg, { x: 0, y: 0, w: CFG.W, h: CFG.H }, 0.34);
  }
  ctx.save();
  const fieldX = RHYTHM_FIELD_X;
  const fieldW = RHYTHM_FIELD_W;
  const laneW = RHYTHM_LANE_W;
  const hitY = RHYTHM_HIT_Y;
  ctx.fillStyle = 'rgba(8,12,20,0.46)';
  ctx.fillRect(fieldX, 0, fieldW, CFG.H);
  if (g) {
    for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) {
      const lx = fieldX + lane * laneW;
      const active = g.laneDown[lane] || !!g.laneHold[lane];
      if (active) {
        ctx.fillStyle = 'rgba(255,225,120,0.11)';
        ctx.fillRect(lx, 0, laneW, hitY + 26);
      }
      if (g.laneFlash[lane] > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.16 * g.laneFlash[lane]) + ')';
        ctx.fillRect(lx, 0, laneW, hitY + 26);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, CFG.H);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(fieldX + fieldW, 0);
    ctx.lineTo(fieldX + fieldW, CFG.H);
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(fieldX, 0, fieldW, CFG.H);
    ctx.clip();

    const perf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let nowMs = rhythmClockAt(g.clock, g.audio, perf);
    if (g.paused || g.finished) nowMs = g.clock.audioMs || nowMs;
    const pxPerMs = (RHYTHM_BASE_FALL_PX_PER_SEC * RHYTHM.settings.speed) / 1000;
    const sprites = g.level.sprites || {};
    const showMulti = RHYTHM.settings.multiHint !== false;
    const prepRemainMs = g.prepRemainMs || 0;

    if (prepRemainMs <= 0) {
    for (const note of g.notes) {
      if (note.judged) continue;
      const lx = fieldX + note.lane * laneW;
      const cx = lx + laneW / 2;
      if (note.isHold) {
        let bottomY;
        let height;
        const activated = note.holding || note.tDown != null;
        if (activated) {
          bottomY = hitY;
          const remain = Math.max(0, note.endMs - nowMs);
          height = remain * pxPerMs;
          if (height < 1) height = 1;
        } else {
          const headY = hitY - (note.targetMs - nowMs) * pxPerMs;
          const tailY = hitY - (note.endMs - nowMs) * pxPerMs;
          bottomY = headY;
          height = Math.max(1, headY - tailY);
          if (bottomY < -80 || tailY > CFG.H + 80) continue;
        }
        if (bottomY < -40 || bottomY - height > CFG.H + 40) continue;
        const holdSprite = (showMulti && note.multi && sprites.hold2) ? sprites.hold2 : (sprites.hold || sprites.hold2);
        const grey = !note.holding && note.tDown != null;
        rhythmDrawHold(holdSprite, lx, bottomY, height, 1, grey);
      } else {
        const y = hitY - (note.targetMs - nowMs) * pxPerMs;
        if (y < -laneW || y > CFG.H + laneW) continue;
        const tapSprite = (showMulti && note.multi && sprites.tap2) ? sprites.tap2 : (sprites.tap || sprites.tap2);
        rhythmDrawTap(tapSprite, cx, y, laneW, 1);
      }
    }
    }

    for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) {
      const lx = fieldX + lane * laneW;
      const down = g.laneDown[lane] || !!g.laneHold[lane];
      ctx.fillStyle = down ? 'rgba(255,225,120,0.26)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(lx, hitY - 7, laneW, 14);
    }
    ctx.strokeStyle = 'rgba(255,225,120,0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fieldX, hitY);
    ctx.lineTo(fieldX + fieldW, hitY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fieldX, hitY - 9);
    ctx.lineTo(fieldX + fieldW, hitY - 9);
    ctx.moveTo(fieldX, hitY + 9);
    ctx.lineTo(fieldX + fieldW, hitY + 9);
    ctx.stroke();
    ctx.restore();

    for (const pop of g.popups) {
      const a = pop.t < RHYTHM_JUDGE_POPUP_HOLD
        ? 1
        : 1 - (pop.t - RHYTHM_JUDGE_POPUP_HOLD) / RHYTHM_JUDGE_POPUP_FADE;
      const laneCx = fieldX + pop.lane * laneW + laneW / 2;
      const y = hitY - 74;
      rhythmDrawJudgePopup(pop, laneCx, y, Math.max(0, Math.min(1, a)));
    }

    ctx.restore();
  }
  ctx.restore();

  if (g && g.combo >= 3) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.font = 'bold 140px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(g.combo), CFG.W / 2, CFG.H / 2);
    ctx.restore();
  }

  const keys = RHYTHM.settings.keys;
  for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) {
    const lx = fieldX + lane * laneW;
    const box = { x: lx + 10, y: hitY + 26, w: laneW - 20, h: 104 };
    const down = g && (g.laneDown[lane] || g.laneHold[lane]);
    ctx.fillStyle = down ? 'rgba(255,225,77,0.28)' : 'rgba(12,18,28,0.72)';
    rhythmBox(box.x, box.y, box.w, box.h, 14);
    ctx.fill();
    ctx.strokeStyle = down ? 'rgba(255,225,77,0.95)' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(rhythmKeyLabel(keys[lane]), box.x + box.w / 2, box.y + box.h / 2);
  }

  if (g) {
    ctx.fillStyle = 'rgba(10,14,22,0.64)';
    ctx.fillRect(0, 0, CFG.W, 104);
    const entry = g.entry || {};
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(entry.title || '未命名谱面', 36, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '22px sans-serif';
    ctx.fillText((entry.artist || '') + '  ·  ' + (entry.diff || '') + (entry.lv != null ? ' Lv.' + entry.lv : ''), 36, 74);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(String(Math.round(g.score)), CFG.W / 2, 38);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText('准确度 ' + g.accuracy.toFixed(2) + '%', CFG.W / 2, 80);
    ctx.textAlign = 'left';
  }
}

function rhythmRender() {
  if (RHYTHM.view === 'loading') { rhythmDrawLoading(); return; }
  if (RHYTHM.view === 'error') { rhythmDrawError(); return; }
  if (RHYTHM.view === 'list') { rhythmDrawList(); if (RHYTHM.overlapReport) rhythmDrawOverlapModal(); return; }
  if (RHYTHM.view === 'settings') { rhythmDrawSettings(); return; }
  if (RHYTHM.view === 'calib') { rhythmDrawCalibration(); return; }
  if (RHYTHM.view === 'playing') {
    rhythmDrawGameplay();
    if (RHYTHM.game && RHYTHM.game.paused && !RHYTHM.game.finished) rhythmDrawPause();
    return;
  }
  if (RHYTHM.view === 'result') { rhythmDrawResult(); return; }
}

function rhythmAdjustSpeed(delta) {
  const v = Math.round(rhythmClamp(RHYTHM.settings.speed + delta, 1, 10) * 10) / 10;
  RHYTHM.settings.speed = v;
  rhythmWriteSettings();
}

function rhythmAdjustOffset(delta) {
  RHYTHM.settings.userOffsetMs = Math.round(rhythmClamp(RHYTHM.settings.userOffsetMs + delta, -300, 300));
  rhythmWriteSettings();
}

function rhythmOpenCalibration() {
  RHYTHM.bindingLane = -1;
  rhythmPauseThemeBgm();
  rhythmStopAllAudio();
  const entry = RHYTHM.index[0];
  if (!entry) {
    rhythmResumeThemeBgm();
    rhythmShowError(new Error('没有可用于校准的曲目'), 'settings');
    return;
  }
  const cid = entry.id || entry.title || 'level';
  let audio = (RHYTHM.levelCache[cid] && RHYTHM.levelCache[cid].audio) || RHYTHM.audioCache[cid] || null;
  const afterAudio = a => {
    RHYTHM.audioCache[cid] = a;
    const c = {
      entry,
      audio: a,
      clock: { audioMs: 0, perf: 0 },
      gridStartMs: 0,
      intervalMs: 750,
      targetCount: 16,
      errors: [],
      pressCount: 0,
      resultMs: null,
      medianRawMs: null,
      lastErrorMs: null,
      phase: 'ready',
      msg: '',
      saved: false,
      startSec: 0,
    };
    RHYTHM.calib = c;
    a.onended = () => {
      if (RHYTHM.calib !== c || c.phase !== 'running') return;
      if (c.errors.length > 0) rhythmCalibCompute();
      else {
        c.phase = 'done';
        c.msg = '音频已结束，请点击重新校准。';
        rhythmClockSync(c.clock, c.audio);
      }
    };
    rhythmCalibRestart();
    RHYTHM.view = 'calib';
  };
  if (audio) { afterAudio(audio); return; }
  RHYTHM.view = 'loading';
  RHYTHM.loadingKind = 'calib';
  RHYTHM.loadingText = '正在加载校准音频...';
  rhythmLoadAudioCandidates(entry).then(a => {
    afterAudio(a);
  }).catch(err => {
    rhythmResumeThemeBgm();
    rhythmShowError(err, 'settings');
  });
}

function rhythmCalibRestart() {
  const c = RHYTHM.calib;
  if (!c || !c.audio) return;
  const a = c.audio;
  rhythmStopAudio(a);
  c.errors = [];
  c.pressCount = 0;
  c.resultMs = null;
  c.medianRawMs = null;
  c.lastErrorMs = null;
  c.msg = '';
  c.saved = false;
  a.loop = false;
  a.volume = rhythmCurrentAudioVolume();
  const dur = Number.isFinite(a.duration) ? a.duration : 0;
  c.startSec = dur > 24 ? Math.min(8, Math.max(0, dur - 22)) : 0;
  try { a.currentTime = c.startSec; } catch (e) {}
  a.onended = () => {
    if (RHYTHM.calib !== c || c.phase !== 'running') return;
    if (c.errors.length > 0) rhythmCalibCompute();
    else {
      c.phase = 'done';
      c.msg = '音频已结束，请点击重新校准。';
      rhythmClockSync(c.clock, c.audio);
    }
  };
  c.phase = 'running';
  rhythmClockStart(c.clock, a);
  c.gridStartMs = c.startSec * 1000 + 1600;
  c.intervalMs = 750;
  const p = a.play();
  if (p && p.catch) p.catch(err => {
    if (RHYTHM.calib === c) {
      c.phase = 'done';
      c.msg = '音频播放失败：' + (err && err.message ? err.message : err);
    }
  });
  rhythmClockStart(c.clock, a);
}

function rhythmCalibCompute() {
  const c = RHYTHM.calib;
  if (!c || !c.errors.length) return;
  const sorted = c.errors.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const med = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  c.medianRawMs = med;
  c.resultMs = Math.round(rhythmClamp(med, -300, 300));
  c.pressCount = c.errors.length;
  c.phase = 'done';
  rhythmClockSync(c.clock, c.audio);
  rhythmStopAudio(c.audio);
}

function rhythmCalibPress() {
  const c = RHYTHM.calib;
  if (!c || c.phase !== 'running') return;
  const perf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const audioMs = rhythmClockAt(c.clock, c.audio, perf);
  if (audioMs < c.gridStartMs - c.intervalMs * 0.5) return;
  const rawK = Math.round((audioMs - c.gridStartMs) / c.intervalMs);
  const targetMs = c.gridStartMs + Math.max(0, rawK) * c.intervalMs;
  const err = audioMs - targetMs;
  c.errors.push(err);
  c.pressCount = c.errors.length;
  c.lastErrorMs = err;
  if (c.errors.length >= c.targetCount) rhythmCalibCompute();
}

function rhythmCloseCalibration() {
  if (RHYTHM.calib) {
    rhythmStopAudio(RHYTHM.calib.audio);
    RHYTHM.calib = null;
  }
  RHYTHM.view = 'settings';
  rhythmResumeThemeBgm();
}

function rhythmHover() {
  let ptr = false;
  const p = state.mouse;
  if (!p) { canvas.style.cursor = 'default'; return; }
  if (RHYTHM.pendingEntry) { canvas.style.cursor = 'default'; return; }
  if (RHYTHM.view === 'list' && RHYTHM.overlapReport) {
    const m = rhythmOverlapRects();
    ptr = inRect(p, m.cont) || inRect(p, m.cancel);
  } else if (RHYTHM.view === 'list') {
    const m = rhythmListRects();
    ptr = inRect(p, m.back) || inRect(p, m.settings) || m.cards.some(c => inRect(p, c.start));
  } else if (RHYTHM.view === 'settings') {
    const m = rhythmSettingsRects();
    ptr = m.keyBtns.some(b => inRect(p, b)) || inRect(p, m.resetKeys) ||
      m.speedBtns.some(b => inRect(p, b)) || inRect(p, m.multiBtn) ||
      inRect(p, m.offsetMinus10) || inRect(p, m.offsetMinus1) || inRect(p, m.offsetPlus1) || inRect(p, m.offsetPlus10) ||
      inRect(p, m.offsetSave) || inRect(p, m.offsetClear) || inRect(p, m.back);
  } else if (RHYTHM.view === 'playing' && RHYTHM.game && RHYTHM.game.paused) {
    const m = rhythmPauseRects();
    ptr = inRect(p, m.resume) || inRect(p, m.restart) || inRect(p, m.quit);
  } else if (RHYTHM.view === 'result') {
    const m = rhythmResultRects();
    ptr = inRect(p, m.retry) || inRect(p, m.list);
  } else if (RHYTHM.view === 'calib') {
    const m = rhythmCalibRects();
    ptr = inRect(p, m.restart) || inRect(p, m.clear) || inRect(p, m.back) ||
      (RHYTHM.calib && RHYTHM.calib.resultMs != null && inRect(p, m.save));
  } else if (RHYTHM.view === 'error') {
    ptr = inRect(p, rhythmErrorRects().back);
  }
  canvas.style.cursor = ptr ? 'pointer' : 'default';
}

function rhythmClick(p) {
  if (RHYTHM.view === 'loading' || RHYTHM.pendingEntry) return;
  if (RHYTHM.view === 'error') {
    if (inRect(p, rhythmErrorRects().back)) {
      if (RHYTHM.errorBack === 'menu') rhythmExitToMenu();
      else {
        if (RHYTHM.errorBack === 'settings') RHYTHM.view = 'settings';
        else RHYTHM.view = 'list';
        rhythmResumeThemeBgm();
      }
    }
    return;
  }
  if (RHYTHM.view === 'list') {
    if (RHYTHM.overlapReport) {
      const om = rhythmOverlapRects();
      if (inRect(p, om.cont)) {
        const r = RHYTHM.overlapReport;
        RHYTHM.overlapReport = null;
        if (r) rhythmBeginGame(r.entry, r.level);
      } else if (inRect(p, om.cancel)) {
        RHYTHM.overlapReport = null;
        RHYTHM.pendingEntry = null;
        RHYTHM.pendingLevel = null;
        rhythmResumeThemeBgm();
      }
      return;
    }
    const m = rhythmListRects();
    if (inRect(p, m.back)) { rhythmExitToMenu(); return; }
    if (inRect(p, m.settings)) {
      RHYTHM.bindingLane = -1;
      RHYTHM.settingsMsg = '';
      RHYTHM.view = 'settings';
      return;
    }
    for (const c of m.cards) {
      if (inRect(p, c.start)) {
        rhythmLoadLevelForPlay(c.entry);
        return;
      }
    }
    return;
  }
  if (RHYTHM.view === 'settings') {
    const m = rhythmSettingsRects();
    for (let i = 0; i < RHYTHM_LANE_COUNT; i++) {
      if (inRect(p, m.keyBtns[i])) {
        RHYTHM.bindingLane = i;
        RHYTHM.settingsMsg = '';
        return;
      }
    }
    if (inRect(p, m.resetKeys)) {
      RHYTHM.settings.keys = RHYTHM_DEFAULT_KEYS.slice();
      RHYTHM.bindingLane = -1;
      rhythmWriteSettings();
      rhythmSetMsg('已恢复默认键位 D / F / J / K', 'info');
      return;
    }
    for (const b of m.speedBtns) {
      if (inRect(p, b)) { rhythmAdjustSpeed(b.act); return; }
    }
    if (inRect(p, m.multiBtn)) {
      RHYTHM.settings.multiHint = !RHYTHM.settings.multiHint;
      rhythmWriteSettings();
      return;
    }
    if (inRect(p, m.offsetMinus10)) { rhythmAdjustOffset(-10); return; }
    if (inRect(p, m.offsetMinus1)) { rhythmAdjustOffset(-1); return; }
    if (inRect(p, m.offsetPlus1)) { rhythmAdjustOffset(1); return; }
    if (inRect(p, m.offsetPlus10)) { rhythmAdjustOffset(10); return; }
    if (inRect(p, m.offsetSave)) { rhythmWriteSettings(); rhythmSetMsg('设置已保存', 'info'); return; }
    if (inRect(p, m.offsetClear)) { RHYTHM.settings.userOffsetMs = 0; rhythmWriteSettings(); rhythmSetMsg('音频延迟已清零', 'info'); return; }
    if (inRect(p, m.back)) { RHYTHM.bindingLane = -1; RHYTHM.view = 'list'; return; }
    return;
  }
  if (RHYTHM.view === 'playing') {
    const g = RHYTHM.game;
    if (!g || !g.paused || g.finished) return;
    const m = rhythmPauseRects();
    if (inRect(p, m.resume)) { rhythmResumeGame(); return; }
    if (inRect(p, m.restart)) { rhythmStartRound(); return; }
    if (inRect(p, m.quit)) { rhythmStopGameToList(); return; }
    return;
  }
  if (RHYTHM.view === 'result') {
    const m = rhythmResultRects();
    if (inRect(p, m.retry)) { rhythmStartRound(); return; }
    if (inRect(p, m.list)) { rhythmStopGameToList(); return; }
    return;
  }
  if (RHYTHM.view === 'calib') {
    const m = rhythmCalibRects();
    if (inRect(p, m.restart)) { rhythmCalibRestart(); return; }
    if (inRect(p, m.save)) {
      const c = RHYTHM.calib;
      if (c && c.resultMs != null) {
        RHYTHM.settings.userOffsetMs = rhythmClamp(Math.round(c.resultMs), -300, 300);
        rhythmWriteSettings();
        c.saved = true;
        c.msg = '已保存音频延迟 ' + rhythmFormatMs(RHYTHM.settings.userOffsetMs);
      }
      return;
    }
    if (inRect(p, m.clear)) {
      RHYTHM.settings.userOffsetMs = 0;
      rhythmWriteSettings();
      if (RHYTHM.calib) {
        RHYTHM.calib.saved = false;
        RHYTHM.calib.msg = '音频延迟已清零';
      }
      return;
    }
    if (inRect(p, m.back)) { rhythmCloseCalibration(); return; }
  }
}

function rhythmPressHoverNoop() {}

function rhythmKeyDown(e) {
  const code = e && e.code ? e.code : '';
  if (RHYTHM.pendingEntry) return;
  if (RHYTHM.view === 'settings' && RHYTHM.bindingLane >= 0) {
    if (e && e.preventDefault) e.preventDefault();
    if (e && e.repeat) return;
    const lane = RHYTHM.bindingLane;
    if (code === 'Escape') {
      RHYTHM.bindingLane = -1;
      rhythmSetMsg('已取消键位绑定', 'info');
      return;
    }
    if (!code) return;
    const used = RHYTHM.settings.keys.findIndex((k, i) => i !== lane && k === code);
    if (used >= 0) {
      RHYTHM.bindingLane = -1;
      rhythmSetMsg('该按键已被轨道 ' + (used + 1) + ' 使用，不能重复绑定', 'error');
      return;
    }
    RHYTHM.settings.keys[lane] = code;
    RHYTHM.bindingLane = -1;
    rhythmWriteSettings();
    rhythmSetMsg('轨道 ' + (lane + 1) + ' 已绑定为 ' + rhythmKeyLabel(code), 'info');
    return;
  }
  if (RHYTHM.view === 'playing') {
    const g = RHYTHM.game;
    if (!g || g.finished) return;
    if (code === 'Escape') {
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.repeat) return;
      if (g.paused) rhythmResumeGame(); else rhythmPauseGame();
      return;
    }
    if (g.paused) return;
    if (e && e.repeat) return;
    const lane = RHYTHM.settings.keys.indexOf(code);
    if (lane >= 0) {
      if (e && e.preventDefault) e.preventDefault();
      const perf = typeof performance !== 'undefined' ? performance.now() : Date.now();
      rhythmPressLane(lane, perf);
    }
    return;
  }
  if (RHYTHM.view === 'settings') {
    if (code === 'Escape') {
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.repeat) return;
      RHYTHM.bindingLane = -1;
      RHYTHM.view = 'list';
    }
    return;
  }
  if (RHYTHM.view === 'calib') {
    if (code === 'Escape') {
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.repeat) return;
      rhythmCloseCalibration();
      return;
    }
    if (code === 'Space' || (e && e.key === ' ')) {
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.repeat) return;
      rhythmCalibPress();
    }
    return;
  }
  if (RHYTHM.view === 'result') {
    if (code === 'Escape' && e && !e.repeat) {
      if (e.preventDefault) e.preventDefault();
      rhythmStopGameToList();
    }
    return;
  }
  if (RHYTHM.view === 'list' && RHYTHM.overlapReport) {
    if (code === 'Escape' && e && !e.repeat) {
      if (e.preventDefault) e.preventDefault();
      RHYTHM.overlapReport = null;
      RHYTHM.pendingEntry = null;
      RHYTHM.pendingLevel = null;
      rhythmResumeThemeBgm();
    }
  }
}

function rhythmKeyUp(e) {
  const code = e && e.code ? e.code : '';
  if (RHYTHM.view !== 'playing') return;
  const g = RHYTHM.game;
  if (!g || g.finished) return;
  const lane = RHYTHM.settings.keys.indexOf(code);
  if (lane < 0) return;
  const perf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  rhythmReleaseLane(lane, perf);
}

function rhythmMouseDown(p) {}
function rhythmMouseUp() {}
