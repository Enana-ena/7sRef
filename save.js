const SAVE_KEYS = ['clock', 'wave', 'waveGap', 'waveHp', 'spawnQueue', 'spawnT', 'bigWarned', 'banners', 'rowLast', 'rowSecondLast', 'lastSpawn', 'lastMilk', 'milkInterval', 'milkDropped', 'milk', 'milkShown',
  'deck', 'cool', 'plants', 'bullets', 'balls', 'milks', 'effects', 'gmilks', 'bgmAt', 'reward',
  'belt', 'beltT', 'beltLast', 'beltLayers', 'beltPresetAt', 'beltSel', 'beltScroll', 'deaths', 'ashes', 'embers', 'placeTimes', 'milkClicked', 'monSeq', 'debugWinUsed'];

const LS_PREFIX = 'apollo7s:save:';

function cacheRead(key) {
  try {
    return localStorage.getItem(LS_PREFIX + key);
  } catch (e) {
    console.warn('浏览器缓存读取失败 ' + key, e);
    return null;
  }
}

function cacheWrite(key, text) {
  try {
    localStorage.setItem(LS_PREFIX + key, text);
  } catch (e) {
    console.warn('浏览器缓存写入失败 ' + key, e);
  }
}

function cacheErase(key) {
  try {
    localStorage.removeItem(LS_PREFIX + key);
  } catch (e) {
    console.warn('浏览器缓存清除失败 ' + key, e);
  }
}

const SETTINGS_KEY = 'apollo7s:settings';
const THEME_NAMES = ['CiRCLE', 'PRiSM', 'BUDDiES', 'FESTiVAL', 'UNiVERSE'];
const THEME_DEFAULT = 'CiRCLE';

function readSettings() {
  let o = null;
  try {
    o = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch (e) {
    console.warn('全局设置读取失败', e);
  }
  if (!o || typeof o !== 'object') o = {};
  return {
    autoCollect: o.autoCollect === true,
    debugMode: o.debugMode === true,
    volume: typeof o.volume === 'number' && isFinite(o.volume) ? Math.max(0, Math.min(100, Math.round(o.volume))) : 100,
    theme: THEME_NAMES.includes(o.theme) ? o.theme : THEME_DEFAULT,
  };
}

const SETTINGS = readSettings();

function writeSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS));
  } catch (e) {
    console.warn('全局设置写入失败', e);
  }
}

function setVolume(v) {
  const n = Math.max(0, Math.min(100, Math.round(v)));
  if (SETTINGS.volume === n) return;
  SETTINGS.volume = n;
  writeSettings();
  applyVolume();
}

function clearSaves() {
  for (const key of Object.keys(SLOTS)) cacheErase(key);
  cacheErase(PROGRESS_KEY);
  initProgress();
  for (const key of Object.keys(SLOTS)) Object.assign(SLOTS[key], makeRun(key));
  for (const key of Object.keys(SLOTS)) SLOTS[key].milkInterval = randMilkInterval();
}

function snapshotRun(s) {
  const o = { slot: s.slot };
  for (const k of SAVE_KEYS) o[k] = s[k];
  // atkTarget 只存 uid：对象引用会经 monster.eat 指回伙伴，JSON 成环
  o.plants = s.plants.map(p => {
    const rec = {};
    for (const k of Object.keys(p)) rec[k] = k === 'atkTarget' ? (p.atkTarget ? p.atkTarget.uid : null) : p[k];
    return rec;
  });
  o.embers = s.embers.map(e => {
    const rec = {};
    for (const k of Object.keys(e)) rec[k] = k === 'wave' ? { hits: [...e.wave.hits] } : e[k];
    return rec;
  });
  o.monsters = s.monsters.map(m => {
    const rec = {};
    for (const k of Object.keys(m)) if (k !== 'eat') rec[k] = m[k];
    return rec;
  });
  return o;
}

function writeRun() {
  if (state.story) { cacheErase(state.slot); return; }
  cacheWrite(state.slot, JSON.stringify(snapshotRun(state), null, 2));
}

function applyRunText(key, text) {
  if (!text) return false;
  let o;
  try {
    o = JSON.parse(text);
  } catch (e) {
    console.warn('存档解析失败 ' + key, e);
    return false;
  }
  if (!o || !Array.isArray(o.plants) || !Array.isArray(o.monsters) || !o.plants.every(p => CARDS[p.card]) || !o.monsters.every(m => INFO.monsters[m.type] && typeof m.speed === 'number') ||
    (o.embers !== undefined && (!Array.isArray(o.embers) || !o.embers.every(e => typeof e.row === 'number' && typeof e.x === 'number' && typeof e.dmg === 'number'))) ||
    !Array.isArray(o.deck) || !o.deck.every(ci => ci === null || CARDS[ci])) {
    console.warn('存档数据无效 ' + key);
    return false;
  }
  const s = SLOTS[key];
  for (const k of SAVE_KEYS) if (o[k] !== undefined) s[k] = o[k];
  const n = slotCount(key);
  const oc = Array.isArray(o.cool) ? o.cool : [];
  const deck = [];
  const cool = [];
  for (let i = 0; i < n; i++) {
    deck.push(o.deck[i] === undefined ? null : o.deck[i]);
    cool.push(typeof oc[i] === 'number' ? oc[i] : 0);
  }
  s.deck = deck;
  s.cool = cool;
  s.beltSel = Math.max(-1, Math.min(s.beltSel, s.belt.length - 1));
  if (!s.reward || !INFO.rewards[s.reward.key] || typeof s.reward.x !== 'number' || typeof s.reward.y !== 'number') s.reward = null;
  if (s.reward && s.reward.arc) {
    s.reward.x = s.reward.arc.tx;
    s.reward.y = s.reward.arc.ty;
    s.reward.arc = null;
  }
  s.monsters = o.monsters.map(m => Object.assign({}, m));
  if (Array.isArray(o.embers)) s.embers = o.embers.map(e => Object.assign({}, e, { wave: { hits: new Set(e.wave && Array.isArray(e.wave.hits) ? e.wave.hits : []) } }));
  for (const p of s.plants) if (typeof p.atkTarget === 'number') p.atkTarget = s.monsters.find(m => m.uid === p.atkTarget) || null;
  return true;
}

function loadRun(key) {
  return Promise.resolve().then(() => {
    applyRunText(key, cacheRead(key));
  });
}

function chooseDir(mode) {
  if (!window.showDirectoryPicker) {
    console.warn('该浏览器不支持选择文件夹');
    return Promise.resolve(null);
  }
  return window.showDirectoryPicker({ mode: mode }).catch(() => null);
}

function exportRuns() {
  return chooseDir('readwrite').then(dir => {
    if (!dir) return;
    return Promise.all(Object.keys(SLOTS).filter(key => hasRunRecord(SLOTS[key])).map(key => dir
      .getFileHandle('save_' + key + '.json', { create: true })
      .then(fh => fh.createWritable())
      .then(w => w.write(JSON.stringify(snapshotRun(SLOTS[key]), null, 2)).then(() => w.close()))));
  }).catch(e => console.warn('导出失败', e));
}

function importRuns() {
  return chooseDir('read').then(dir => {
    if (!dir) return;
    const keys = Object.keys(SLOTS);
    return Promise.all(keys.map(key => dir.getFileHandle('save_' + key + '.json')
      .then(fh => fh.getFile())
      .then(f => f.text())
      .catch(() => null))).then(texts => {
      for (let i = 0; i < keys.length; i++) {
        if (applyRunText(keys[i], texts[i])) cacheWrite(keys[i], texts[i]);
      }
    });
  }).catch(e => console.warn('导入失败', e));
}
