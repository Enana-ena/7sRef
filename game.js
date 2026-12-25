const CFG = {
  W: 2048,
  H: 1152,
  rows: 5,
  cols: 10,
  plantCols: 9,
  visibleCols: 9.3,
  grid: { y: 200, cw: 200, ch: 186 },
  milkSlot: { x: 48, y: 24, w: 160, h: 160 },
  cardSlot: { x: 256, y: 24, w: 107, h: 160 },
  cardSlots: 6,
  cardSlotsMax: 10,
  cardGap: 24,
  belt: {
    x: 256, y: 24, cells: 10, speed: 100,
    first: 0, interval: { normal: 4, over: 10 }, overAt: 8,
    countPenalty: [3, 4], penaltyValues: [5, 1], lastMul: 0.5,
    panelColor: 'rgba(70,50,25,0.65)', stripe: 'rgba(255,255,255,0.08)',
  },
  cardFace: { offset: 8, costFont: 30, costPad: 22, costLow: '#ff4a4a', gray: 'rgba(120,120,120,0.55)', ring: 'rgba(235,235,235,0.7)', ringW: 2, ringR: 10 },
  netSlot: { y: 24, w: 160, h: 160 },
  menu: { btnW: 160, btnH: 64, btnY: 24, btnPad: 24, btnGap: 16 },
  levelName: { font: 26, color: '#ffe14d', padX: 24, padY: 12 },
  meter: { w: 260, padX: 24, padY: 12, gap: 16, anim: 1.2, frame: [2, 2, 155, 19], fill: [7, 33, 143, 11], inset: [5, 4], sync: { h: 47, src: [80, 80], pivot: [39.5, 39.5], dy: 0 }, mark: { h: 64, src: [112, 140], pivot: [55.5, 78], dy: -6, dyDone: -30 }, ranks: ['SSSp', 'SSS', 'SSp', 'SS', 'Sp', 'S'] },
  tip: { font: 26, lineH: 34, padX: 16, padY: 8, r: 10, bg: 'rgba(0,0,0,0.78)', border: 'rgba(255,255,255,0.35)' },
  wave: { div: 3, cap: 8, bigEvery: 10, bigMul: 2.5, bigSeed: 'chunipenguin', first: 18000, gapMin: 25000, gapMax: 31000, bigGap: 52000, spawnGap: 50, hpCut: 0.65, armor1Weight: 1.00, armor2Weight: 0.20, cutGap: 3000, bigCutGap: 9000, bigWarnGap: 7000, rowInit: 0 },
  monster: { bleedGap: 0.033, bleedDmg: 1, slow: 0.5, slowColor: '#3a5c7a', slowAlpha: 0.55, feet: 81, hitFlash: 0.05, hitAlpha: 0.2, hitColor: '#ffffff', death: { fall: 0.3, hold: 0.5, fade: 0.3, angle: 90, slide: 40 }, ash: { dur: 2.5, color: '#000000' }, freezeResist: 0.75, freezeTrap: { img: 'images/others/icetrap.png', scale: 1.5, dy: 0 } },
  armor: { fadeMin: 0.4, death: { fall: 0.15, hold: 0.5, fade: 0.3, run: 90, push: 0.45 } },
  reward: {
    defaultKey: 'moneybag',
    winMusic: 'sounds/winmusic.ogg',
    rest: { x: 1024, row: 2, dy: -223.2 },
    hitPad: 55,
    halo: { radius: 1.1, alpha: 0.55, color: '255,225,120' },
    burst: { dur: 0.2, hold: 0.2, radius: 130 },
    cer: { dur: 5, fly: 3, white: 2, scaleTo: 3, glowFrom: 260, glowTo: 1180, glowAlpha: 0.55, color: '255,255,255' },
    page: {
      charaLeft: 'images/others/chara-left.png',
      charaRight: 'images/others/chara-right.png',
      panel: { w: 900, h: 840, fill: 'rgba(70,50,25,0.65)', border: 'rgba(255,255,255,0.5)', borderW: 2, r: 24 },
      topFont: 44, topDy: 70, imgH: 460, imgDy: 330, nameFont: 32, nameDy: 605, descFont: 32, descDy: 660,
      btn: { w: 320, h: 64, dy: 740 },
      advTop: '有新的旅行伙伴加入了哟~', advBtn: '下一关', testBtn: '返回',
    },
    note: { img: 'images/others/Note.png', w: 1100, cy: 520, font: 64, color: '#000000', btnY: 930, fadeOut: 0.2, blackIn: 1, fadeIn: 1 },
  },
  artPad: { 'images/enemies/enm_chunipenguin.png': [58, 0, 101, 36] },
  bulletSize: 64,
  hitDist: 40,
  bulletSpread: 40,
  footMargin: 12,
  milk: { size: 120, hitPad: 55, fallSpeed: 80, life: 20, fade: 1.2, dropBase: 4250, dropStep: 100, dropCap: 9500, dropRand: 2750, flySpeed: 2400, flyWait: 0.2, arc: { dur: 0.9, h: 150, spread: 70 }, halo: { radius: 0.7, alpha: 0.30, color: '255,215,0' } },
  glow: { time: 1, radius: 0.8, alpha: 0.8, color: '255,225,120' },
  shadow: { color: '0,0,0', alpha: 0.22, squash: 0.22, partner: 0.66, monster: 0.7, gmilk: 0.6, milk: 0.5, bullet: 0.45 },
  deck: { cam: 1400, hold: 1.5, panIn: 1.5, settle: 1, panOut: 1.5, rise: 0.3, fly: 0.18, shift: 0.12, minShow: 5, showPad: 150, showGap: 230, count: 5, milkAt: 1, milkStep: 0.1, milkPan: 0.1, marks: [['3', 2.5, 0.5], ['2', 3, 0.5], ['1', 3.5, 0.5], ['START!', 4, 1]], panel: { x: 40, y: 240, w: 760 }, pool: { rows: 6, cols: 8, w: 76, h: 122, gapX: 12, gapY: 8 } },
  gmilk: { scale: 0.8, speed: 800 },
  banner: { font: 120, color: '#ff4a4a', fade: 0.4, bigHold: 5, lastHold: 1, outline: 8, outlineColor: '#000' },
  pickMusic: { src: 'sounds/Choose Your Seeds.mp3', loopAt: 18 },
  themes: {
    CiRCLE: {
      title: 'Themes/CiRCLE/title-CiRCLE.mp3',
      enter: 'Themes/CiRCLE/enter-CiRCLE.mp3',
      clear: 'Themes/CiRCLE/clear-CiRCLE.mp3',
      end: 'Themes/CiRCLE/end-CiRCLE.mp3',
      logo: 'Themes/CiRCLE/logo-CiRCLE.png',
      bg: 'Themes/CiRCLE/bg-CiRCLE.png',
      trans: 'Themes/CiRCLE/trans-CiRCLE.webm',
    },
  },
  splash: {
    titleText: '7sRef', titleFont: 160,
    fadeIn: 1.5,
    startText: '-Touch to Start-',
    loadText: '正在加载...', loadFont: 40,
    logoFade: 1, hintText: '-按任意位置继续-', hintFont: 30, hintOutline: 4, hintGap: 24,
  },
  trans: { coverAt: 0.75, dur: 2.5 },
  hint: { font: 80, lineH: 1.5, barAlpha: 0.3, textAlpha: 0.7, barColor: '#a0a0a0', textColor: '#ffffff', outline: 8, outlineColor: '#000000', centerY: 0.75 },
  cut: {
    typeSpeed: 30, clickCd: 0.2, startDelay: 1, enterDur: 0.5, exitDur: 0.5,
    charX: 210, charH: 640, charBottom: 1128, hintY: 0.90,
    bubble: { font: 42, lineH: 1.35, padX: 28, padY: 20, r: 18, maxW: 900, dx: 24, dy: 56, tail: 24,
      bg: '#ffffff', border: 'rgba(0,0,0,0.25)', borderW: 3, color: '#222222' },
  },
  colWarn: { color: 'rgba(255,60,60,0.85)', w: 8 },
  bgBlur: 12,
};
CFG.grid.x = CFG.W - CFG.visibleCols * CFG.grid.cw;

for (const def of dlcHooks('themes')) {
  const name = def && def.name;
  if (typeof name !== 'string' || !name || CFG.themes[name]) continue;
  CFG.themes[name] = def;
  if (!THEME_NAMES.includes(name)) THEME_NAMES.push(name);
}
if (!THEME_NAMES.includes(SETTINGS.theme)) {
  SETTINGS.theme = THEME_DEFAULT;
  writeSettings();
}

const CARDS = Object.keys(INFO.cards).map(key => ({ key, info: INFO.cards[key] }));
const CARDS_BY_ID = {};
for (const c of CARDS) CARDS_BY_ID[c.info.id] = c;

const OPTS = [
  { key: 'noNatural', label: '关闭自然出怪' },
  { key: 'noCool', label: '无冷却无花费' },
  { key: 'autoCollect', label: '自动收集' },
  { key: 'debugMode', label: '调试模式' },
];

const GLOBAL_OPT_KEYS = ['autoCollect', 'debugMode'];

function optOn(key) {
  return GLOBAL_OPT_KEYS.includes(key) ? SETTINGS[key] === true : state.opts[key] === true;
}

function toggleOpt(key) {
  if (GLOBAL_OPT_KEYS.includes(key)) {
    SETTINGS[key] = !SETTINGS[key];
    writeSettings();
  } else {
    state.opts[key] = !state.opts[key];
  }
}

function visibleOpts() {
  const lv = INFO.tracklist[state.slot];
  return lv.test === true ? OPTS : OPTS.filter(o => o.key !== 'noNatural' && o.key !== 'noCool');
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.W;
canvas.height = CFG.H;

const imgs = {};

function loadImage(name, src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = resolve;
    im.onerror = reject;
    im.src = src;
    imgs[name] = im;
  });
}

function levelBgm(key) {
  return INFO.tracklist[key].bgm ?? INFO.bgm;
}

function levelStartMilk(key) {
  return INFO.tracklist[key].startMilk ?? INFO.milk.start;
}

function levelFirstGap(key) {
  return INFO.tracklist[key].firstGap ?? CFG.wave.first;
}

function makeRun(key) {
  const run = {
    slot: key,
    scene: 'menu',
    notice: false,
    clearAsk: false,
    mouse: { x: -200, y: -200 },
    rmb: false,
    selected: null,
    net: false,
    deck: fullDeck(key),
    deckPhase: null,
    story: null,
    deckT: 0,
    belt: [],
    beltT: beltStartT(),
    beltLast: null,
    beltLayers: 0,
    beltPresetAt: 0,
    beltSel: -1,
    beltScroll: 0,
    camX: 0,
    lineup: [],
    flights: [],
    plants: [],
    monsters: [],
    monSeq: 0,
    deaths: [],
    drops: [],
    ashes: [],
    flash: null,
    reward: null,
    ceremony: null,
    bullets: [],
    balls: [],
    milks: [],
    effects: [],
    gmilks: [],
    milk: levelStartMilk(key),
    milkShown: levelStartMilk(key),
    cool: deckCool(fullDeck(key)),
    opts: { fast: false, noNatural: false, noCool: false },
    menuOpen: false,
    confirmRestart: false,
    resumeAsk: false,
    unknownDlcAsk: false,
    result: null,
    loading: false,
    clock: 0,
    wave: 0,
    waveGap: levelFirstGap(key),
    waveHp: 0,
    spawnQueue: [],
    spawnT: 0,
    bigWarned: false,
    banners: [],
    hintRule: null,
    hintEvent: null,
    rowLast: Array(CFG.rows).fill(CFG.wave.rowInit),
    rowSecondLast: Array(CFG.rows).fill(CFG.wave.rowInit),
    lastSpawn: 0,
    lastMilk: 0,
    milkInterval: 0,
    milkDropped: 0,
    placeTimes: [],
    milkClicked: false,
    bgmAt: 0,
    debugBuf: '',
    debugWinUsed: false,
  };
  for (const hook of dlcHooks('stateInit')) hook(run);
  return run;
}

const SLOTS = {};
for (const key of Object.keys(INFO.tracklist)) SLOTS[key] = makeRun(key);

let state = SLOTS.test1;

const MUSIC = {};

function musicFor(src) {
  const m = MUSIC[src];
  if (m) return m;
  const a = new Audio();
  a.preload = 'auto';
  a.loop = true;
  a.src = src;
  a.volume = SETTINGS.volume / 100;
  MUSIC[src] = a;
  return a;
}

function seekMusic(m, at) {
  if (at <= 0) return;
  if (m.readyState >= 1) m.currentTime = at;
  else m.addEventListener('loadedmetadata', () => { m.currentTime = at; }, { once: true });
}

let bgm = musicFor(INFO.bgm);

const winMusic = new Audio(CFG.reward.winMusic);

let endBgm, clearBgm, menuBgm, titleBgm;

function themeAssets(name) {
  return CFG.themes[name] || CFG.themes[THEME_DEFAULT];
}

function preloadThemeAudio(name) {
  const th = themeAssets(name);
  musicFor(th.title).loop = false;
  musicFor(th.enter);
  musicFor(th.clear);
  musicFor(th.end).loop = false;
}

function bindThemeAudio() {
  const th = themeAssets(SETTINGS.theme);
  titleBgm = musicFor(th.title);
  titleBgm.loop = false;
  menuBgm = musicFor(th.enter);
  menuBgm.loop = true;
  clearBgm = musicFor(th.clear);
  clearBgm.loop = true;
  endBgm = musicFor(th.end);
  endBgm.loop = false;
}

function applyVolume() {
  const v = SETTINGS.volume / 100;
  for (const a of Object.values(MUSIC)) a.volume = v;
  winMusic.volume = v;
}

function playBgm() {
  const p = bgm.play();
  if (p && p.catch) p.catch(() => {});
}

function playWinMusic() {
  winMusic.currentTime = 0;
  const p = winMusic.play();
  if (p && p.catch) p.catch(() => {});
}

function playEndMusic() {
  endBgm.currentTime = 0;
  const p = endBgm.play();
  if (p && p.catch) p.catch(() => {});
}

const pickBgm = musicFor(CFG.pickMusic.src);

function playPickMusic() {
  pickBgm.currentTime = 0;
  const p = pickBgm.play();
  if (p && p.catch) p.catch(() => {});
}

function stopPickMusic() {
  pickBgm.pause();
}

for (const src of [INFO.bgm, ...Object.values(INFO.tracklist).map(l => l.bgm), CFG.pickMusic.src]) musicFor(src);
bindThemeAudio();
applyVolume();

let pendingMusic = null;

function playMusic(a) {
  const p = a.play();
  if (p && p.catch) p.catch(() => { pendingMusic = a; });
}

function stopThemeMusic() {
  pendingMusic = null;
  for (const name of THEME_NAMES) {
    const th = themeAssets(name);
    for (const key of ['title', 'enter', 'clear', 'end']) {
      const a = MUSIC[th[key]];
      if (a) a.pause();
    }
  }
}

let rhythmResumeAudio = [];
let rhythmScriptLoading = false;
let rhythmLoadError = '';

function rhythmPauseCoreAudio() {
  rhythmResumeAudio = [];
  pendingMusic = null;
  const set = new Set();
  for (const a of Object.values(MUSIC)) if (a && !a.paused) set.add(a);
  if (pickBgm && !pickBgm.paused) set.add(pickBgm);
  if (winMusic && !winMusic.paused) set.add(winMusic);
  for (const a of set) {
    rhythmResumeAudio.push(a);
    a.pause();
  }
}

function rhythmResumeCoreAudio() {
  const list = rhythmResumeAudio;
  rhythmResumeAudio = [];
  for (const a of list) {
    if (a && a.paused) playMusic(a);
  }
}

function enterRhythmGame() {
  if (state.scene === 'rhythm') return;
  state.scene = 'rhythm';
  rhythmLoadError = '';
  if (typeof rhythmEnter === 'function') {
    rhythmScriptLoading = false;
    rhythmEnter();
    return;
  }
  if (rhythmScriptLoading) return;
  rhythmScriptLoading = true;
  const s = document.createElement('script');
  s.src = 'dlc/RhythmGame/main.js';
  s.onload = () => {
    rhythmScriptLoading = false;
    if (state.scene !== 'rhythm') return;
    if (typeof rhythmEnter === 'function') rhythmEnter();
    else rhythmLoadError = '音游脚本缺少 rhythmEnter() 入口';
  };
  s.onerror = () => {
    rhythmScriptLoading = false;
    rhythmLoadError = '音游脚本加载失败：dlc/RhythmGame/main.js';
  };
  document.body.appendChild(s);
}

function rhythmExitToMenu() {
  if (typeof rhythmShutdown === 'function') {
    try { rhythmShutdown(); } catch (e) { console.error(e); }
  }
  rhythmScriptLoading = false;
  rhythmLoadError = '';
  state.scene = 'menu';
  rhythmResumeCoreAudio();
}

function rhythmFallbackRects() {
  const panel = { x: (CFG.W - 760) / 2, y: (CFG.H - 280) / 2, w: 760, h: 280 };
  return { panel, back: { x: (CFG.W - 320) / 2, y: panel.y + 190, w: 320, h: 64 } };
}

function renderRhythmFallback() {
  const bg = imgs['theme_bg_' + SETTINGS.theme] || imgs.bg;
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
  const m = rhythmFallbackRects();
  drawPanel(m.panel);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('音游', CFG.W / 2, m.panel.y + 70);
  ctx.font = rhythmLoadError ? '28px sans-serif' : '30px sans-serif';
  ctx.fillStyle = rhythmLoadError ? '#ffb3b3' : '#fff';
  ctx.fillText(rhythmLoadError || '正在加载音游...', CFG.W / 2, m.panel.y + 142);
  if (rhythmLoadError) drawButton(m.back, '返回主菜单');
}

function rhythmFallbackClick(p) {
  if (!rhythmLoadError) return;
  if (inRect(p, rhythmFallbackRects().back)) rhythmExitToMenu();
}

function stopAllAudio() {
  pendingMusic = null;
  for (const a of Object.values(MUSIC)) a.pause();
  winMusic.pause();
}

function applyTheme(name) {
  SETTINGS.theme = name;
  writeSettings();
  if (imgs['theme_bg_' + name]) imgs.splash_bg = imgs['theme_bg_' + name];
  bindThemeAudio();
  setTransTheme(name);
  stopAllAudio();
  splashReset();
  state.scene = 'splash';
  splashEnterPhase2();
}

function startThemeSwitch(name) {
  stopThemeMusic();
  preloadThemeAudio(name);
  transPlay(() => applyTheme(name), name);
}

function playMenuBgm() {
  menuBgm.currentTime = 0;
  playMusic(menuBgm);
}

function setMenu(open) {
  state.menuOpen = open;
  if (open) bgm.pause();
  else if (!state.deckPhase && !state.story) playBgm();
}

function enterRun(key) {
  menuBgm.pause();
  if (INFO.tracklist[key].cardMax) unlockCardsTo(INFO.tracklist[key].cardMax);
  const mouse = state.mouse;
  state.bgmAt = bgm.currentTime;
  const slot = SLOTS[key];
  state = slot;
  slot.mouse = mouse;
  slot.scene = 'game';
  slot.debugBuf = '';
  slot.debugWinUsed = false;
  if (INFO.tracklist[key].test !== true) { slot.opts.noNatural = false; slot.opts.noCool = false; }
  slot.ceremony = null;
  slot.unknownDlcAsk = false;
  slot.loading = true;
  loadRun(key).then(status => {
    slot.loading = false;
    if (status === 'unknownDlc') {
      slot.resumeAsk = false;
      slot.menuOpen = false;
      slot.confirmRestart = false;
      slot.result = null;
      slot.story = null;
      slot.deckPhase = null;
      slot.ceremony = null;
      slot.selected = null;
      slot.net = false;
      slot.beltSel = -1;
      slot.debugBuf = '';
      slot.lineup = [];
      slot.flights = [];
      slot.rmb = false;
      slot.unknownDlcAsk = true;
      bgm.pause();
      stopPickMusic();
      bgm = musicFor(levelBgm(key));
      bgm.pause();
      return;
    }
    bgm = musicFor(levelBgm(key));
    seekMusic(bgm, slot.bgmAt);
    if (status === 'empty') {
      resetRun();
      beginRun();
      return;
    }
    if (hasRunRecord(slot)) {
      slot.resumeAsk = true;
      return;
    }
    beginRun();
  });
}

function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function toLocal(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * CFG.W / r.width,
    y: (e.clientY - r.top) * CFG.H / r.height,
  };
}

function drawPanel(r, solid) {
  ctx.fillStyle = solid ? 'rgba(70,50,25,1)' : 'rgba(70,50,25,0.95)';
  roundRect(r.x, r.y, r.w, r.h, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(r, label) {
  ctx.fillStyle = 'rgba(70,50,25,0.65)';
  roundRect(r.x, r.y, r.w, r.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold ' + Math.min(40, r.h * 0.6) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
}

function drawTip(cx, top, lines) {
  const t = CFG.tip;
  ctx.font = 'bold ' + t.font + 'px sans-serif';
  let w = 0;
  for (const l of lines) w = Math.max(w, ctx.measureText(l).width);
  w += t.padX * 2;
  const h = lines.length * t.lineH + t.padY * 2;
  const x = cx - w / 2;
  ctx.fillStyle = t.bg;
  roundRect(x, top, w, h, t.r);
  ctx.fill();
  ctx.strokeStyle = t.border;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x + w / 2, top + t.padY + t.lineH * (i + 0.5));
}

canvas.addEventListener('mousemove', e => {
  state.mouse = toLocal(e);
  if (state.scene === 'rhythm') {
    if (typeof rhythmHover === 'function') rhythmHover(); else canvas.style.cursor = 'default';
    return;
  }
  if (state.scene === 'menu') menuVolMove(state.mouse);
  else if (state.scene === 'game') testVolMove(state.mouse);
  if (state.scene === 'splash') splashHover(); else if (state.scene === 'menu') menuHover(); else if (state.scene === 'testlist') listHover(); else if (state.scene === 'reward') rewardHover(); else testHover();
});

canvas.addEventListener('click', e => {
  if (pendingMusic) {
    const a = pendingMusic;
    pendingMusic = null;
    if (a.paused && (a !== titleBgm || splash.phase === 1)) playMusic(a);
  }
  if (trans) return;
  const p = toLocal(e);
  if (state.scene === 'rhythm') {
    if (typeof rhythmClick === 'function') rhythmClick(p); else rhythmFallbackClick(p);
    return;
  }
  if (state.scene === 'splash') splashClick(); else if (state.scene === 'menu') menuClick(p); else if (state.scene === 'testlist') listClick(p); else if (state.scene === 'reward') rewardClick(p); else testClick(p);
});

canvas.addEventListener('contextmenu', e => {
  e.preventDefault();
  if (state.scene === 'rhythm') return;
  if (state.scene === 'game' && state.unknownDlcAsk) return;
  if (state.ceremony) return;
  state.selected = null;
  state.beltSel = -1;
  state.net = false;
});

canvas.addEventListener('mousedown', e => {
  if (state.scene === 'rhythm') {
    if (e.button === 0) {
      const p = toLocal(e);
      if (typeof rhythmMouseDown === 'function') rhythmMouseDown(p);
    }
    return;
  }
  if (state.scene === 'game' && state.unknownDlcAsk) return;
  if (e.button === 2) state.rmb = true;
  if (e.button === 0) {
    const p = toLocal(e);
    if (state.scene === 'menu') menuVolDown(p);
    else if (state.scene === 'game') testVolDown(p);
  }
});
window.addEventListener('mouseup', e => {
  if (state.scene === 'rhythm') {
    if (e.button === 0 && typeof rhythmMouseUp === 'function') rhythmMouseUp();
    return;
  }
  if (e.button === 2) state.rmb = false;
  if (e.button === 0) {
    menuVolUp();
    testVolUp();
  }
});

window.addEventListener('keydown', e => {
  if (state.scene === 'rhythm') {
    if (trans) return;
    if (typeof rhythmKeyDown === 'function') rhythmKeyDown(e);
    return;
  }
  if (state.scene !== 'game') return;
  if (trans) return;
  testKey(e);
});

window.addEventListener('keyup', e => {
  if (state.scene !== 'rhythm') return;
  if (typeof rhythmKeyUp === 'function') rhythmKeyUp(e);
});

let bgmTimer = null;

// 每帧按剩余时间重排定时器，到点精确 seek；暂停/回跳/换关由下一帧自动重排
function armBgmLoop(bl) {
  clearTimeout(bgmTimer);
  const t = bgm.currentTime;
  if (t >= bl.at) { bgm.currentTime = bl.to; return; }
  bgmTimer = setTimeout(function fire() {
    if (bgm.paused || INFO.tracklist[state.slot].bgmLoop !== bl) return;
    const ct = bgm.currentTime;
    if (ct >= bl.at) bgm.currentTime = bl.to;
    else bgmTimer = setTimeout(fire, (bl.at - ct) * 1000);
  }, (bl.at - t) * 1000);
}

let prev = performance.now();

function loop(t) {
  if (!pickBgm.paused && pickBgm.currentTime >= CFG.pickMusic.loopAt) pickBgm.currentTime = pickBgm.currentTime % CFG.pickMusic.loopAt;
  const bl = INFO.tracklist[state.slot].bgmLoop;
  if (bl && !bgm.paused) armBgmLoop(bl); else clearTimeout(bgmTimer);
  const raw = Math.min(50, t - prev) / 1000;
  const real = (t - prev) / 1000;
  prev = t;
  transUpdate(real);
  const tf = !!(trans && trans.fired);
  if (state.scene === 'splash') {
    splashUpdate(real);
    renderSplash();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.scene === 'menu') {
    renderMenu();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.scene === 'testlist') {
    renderTestList();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.scene === 'rhythm') {
    if (typeof rhythmUpdate === 'function') rhythmUpdate(raw);
    if (typeof rhythmRender === 'function') rhythmRender(); else renderRhythmFallback();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.scene === 'reward') {
    rewardPage.t += raw;
    renderReward();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.unknownDlcAsk) {
    render();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.deckPhase) {
    if (!tf) updateDeck(raw);
    render();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (state.story) {
    if (!tf && !(state.menuOpen || state.resumeAsk || state.loading || state.result)) updateStory(raw);
    render();
    drawTrans();
    requestAnimationFrame(loop);
    return;
  }
  if (!(tf || state.menuOpen || state.resumeAsk || state.loading || state.result)) updateGame(raw);
  render();
  drawTrans();
  requestAnimationFrame(loop);
}

function loadAllAssets() {
  return Promise.all([
    loadImage('bg', 'images/backgrounds/test.png'),
    loadImage('splash_logo', themeAssets(SETTINGS.theme).logo),
    ...THEME_NAMES.map(name => loadImage('theme_logo_' + name, CFG.themes[name].logo)),
    ...THEME_NAMES.map(name => loadImage('theme_bg_' + name, themeAssets(name).bg)),
    ...Object.keys(INFO.tracklist).map(k => loadImage('bg_' + k, INFO.tracklist[k].bg)),
    ...Object.keys(INFO.bullets).map(k => loadImage(k, INFO.bullets[k].img)),
    loadImage('milk', INFO.milk.img),
    loadImage('net_err', 'images/others/net_err.png'),
    loadImage('reward_base', themeAssets(SETTINGS.theme).bg),
    loadImage('chara_left', CFG.reward.page.charaLeft),
    loadImage('chara_right', CFG.reward.page.charaRight),
    loadImage('golden_milk', 'images/others/golden_milk.png'),
    loadImage('flag_meter', 'images/others/FlagMeter.png'),
    loadImage('sync', 'images/others/sync.png'),
    loadImage('icetrap', CFG.monster.freezeTrap.img),
    ...CFG.meter.ranks.map(r => loadImage('allclear_' + r, 'images/others/UI_MSS_Allclear_Icon_' + r + '.png')),
    ...Object.keys(INFO.monsters).map(k => loadImage('enm_' + k, INFO.monsters[k].img)),
    ...Object.keys(INFO.armors).map(k => loadImage('arm_' + k, INFO.armors[k].img)),
    ...Object.keys(INFO.rewards).map(k => loadImage('rew_' + k, INFO.rewards[k].img)),
    loadImage('note_img', CFG.reward.note.img),
    ...Object.keys(INFO.rewards).filter(k => INFO.rewards[k].note).map(k => loadImage('notebg_' + k, INFO.rewards[k].note.bg)),
    ...CARDS.map(c => loadImage('card_' + c.key, c.info.cardImg)),
    ...CARDS.map(c => loadImage('ptn_' + c.key, c.info.ptnImg)),
    ...CARDS.filter(c => c.info.effect).map(c => loadImage('eff_' + c.key, c.info.effect.img)),
    ...CARDS.filter(c => c.info.place).map(c => loadImage('plc_' + c.key, c.info.place.img)),
    ...Object.keys(ANIM_XIBA.actions).flatMap(k => {
      const a = ANIM_XIBA.actions[k];
      return Array.from({ length: a.frames }, (_, i) => {
        const n = a.prefix + '_' + String(i).padStart(a.pad, '0');
        return loadImage('xi_' + n, ANIM_XIBA.dir + n + '.png');
      });
    }),
    ...dlcHooks('assets').map(a => loadImage(a.name, a.src)),
    ...Object.keys(INFO.cutscenes).map(k => loadImage('cut_' + k, INFO.cutscenes[k].img)),
  ]).then(() => {
    for (const s of Object.values(SLOTS)) {
      s.milkInterval = randMilkInterval();
      resetGmilks(s);
    }
  });
}

Promise.all([
  loadImage('splash_bg', themeAssets(SETTINGS.theme).bg),
  loadImage('splash_logo', themeAssets(SETTINGS.theme).logo),
]).then(() => {
  transInit();
  splashInit();
  state.scene = 'splash';
  titleBgm.currentTime = 0;
  playMusic(titleBgm);
  requestAnimationFrame(loop);
});
