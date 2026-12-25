const SAVE_KEYS = ['clock', 'wave', 'waveGap', 'waveHp', 'spawnQueue', 'spawnT', 'bigWarned', 'banners', 'rowLast', 'rowSecondLast', 'lastSpawn', 'lastMilk', 'milkInterval', 'milkDropped', 'milk', 'milkShown',
  'deck', 'cool', 'plants', 'bullets', 'balls', 'milks', 'effects', 'gmilks', 'bgmAt', 'reward',
  'belt', 'beltT', 'beltLast', 'beltLayers', 'beltPresetAt', 'beltSel', 'beltScroll', 'deaths', 'ashes', 'placeTimes', 'milkClicked', 'monSeq', 'debugWinUsed'];

function slotDlc(slotKey) {
  const lv = INFO.tracklist[slotKey];
  return lv && typeof lv.dlc === 'string' ? lv.dlc : null;
}

function cardDlc(id) {
  const c = INFO.cards[id] || Object.values(INFO.cards).find(x => x.id === id);
  return c && typeof c.dlc === 'string' ? c.dlc : null;
}

function saveStorageKey(slotKey) {
  const dlc = slotDlc(slotKey);
  return dlc ? 'apollo7s:dlc:' + dlc + ':save:' + slotKey : 'apollo7s:save:' + slotKey;
}

function progressStorageKey(dlcId) {
  return dlcId ? 'apollo7s:dlc:' + dlcId + ':progress' : 'apollo7s:progress';
}

function dlcHooks(name) {
  return typeof DLC_HOOKS !== 'undefined' && Array.isArray(DLC_HOOKS[name]) ? DLC_HOOKS[name] : [];
}

function dlcLoaded(id) {
  return typeof DLC_LOADED !== 'undefined' && DLC_LOADED && typeof DLC_LOADED.has === 'function' && DLC_LOADED.has(id);
}

function pushDlc(list, id) {
  if (typeof id === 'string' && id && !list.includes(id)) list.push(id);
}

function addSaveDlc(rec, id) {
  if (!Array.isArray(rec.dlcs)) rec.dlcs = [];
  pushDlc(rec.dlcs, id);
}

function collectRunDlcs(s) {
  const out = [];
  pushDlc(out, slotDlc(s.slot));
  for (const ci of (Array.isArray(s.deck) ? s.deck : [])) {
    if (ci !== null && CARDS[ci] && CARDS[ci].info) pushDlc(out, CARDS[ci].info.dlc);
  }
  for (const p of (Array.isArray(s.plants) ? s.plants : [])) {
    if (p && CARDS[p.card] && CARDS[p.card].info) pushDlc(out, CARDS[p.card].info.dlc);
  }
  for (const b of (Array.isArray(s.belt) ? s.belt : [])) {
    if (b) pushDlc(out, cardDlc(b.id));
  }
  for (const b of (Array.isArray(s.bullets) ? s.bullets : [])) {
    if (b && INFO.bullets[b.type]) pushDlc(out, INFO.bullets[b.type].dlc);
  }
  for (const b of (Array.isArray(s.balls) ? s.balls : [])) {
    if (b && CARDS[b.card] && CARDS[b.card].info) pushDlc(out, CARDS[b.card].info.dlc);
  }
  for (const e of (Array.isArray(s.effects) ? s.effects : [])) {
    if (e && INFO.cards[e.key]) pushDlc(out, INFO.cards[e.key].dlc);
  }
  for (const arr of [s.monsters, s.spawnQueue, s.deaths, s.ashes]) {
    if (!Array.isArray(arr)) continue;
    for (const m of arr) {
      if (m && INFO.monsters[m.type]) pushDlc(out, INFO.monsters[m.type].dlc);
    }
  }
  if (s.reward && typeof s.reward === 'object' && INFO.rewards[s.reward.key]) pushDlc(out, INFO.rewards[s.reward.key].dlc);
  return out;
}

function cacheRead(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('浏览器缓存读取失败 ' + key, e);
    return null;
  }
}

function cacheWrite(key, text) {
  try {
    localStorage.setItem(key, text);
  } catch (e) {
    console.warn('浏览器缓存写入失败 ' + key, e);
  }
}

function cacheErase(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.warn('浏览器缓存清除失败 ' + key, e);
  }
}

const SETTINGS_KEY = 'apollo7s:settings';
const THEME_NAMES = ['CiRCLE'];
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
    theme: typeof o.theme === 'string' && o.theme ? o.theme : THEME_DEFAULT,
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
  const coreKeys = Object.keys(SLOTS).filter(key => slotDlc(key) === null);
  for (const key of coreKeys) cacheErase(saveStorageKey(key));
  cacheErase(progressStorageKey(null));
  initProgress();
  for (const key of coreKeys) Object.assign(SLOTS[key], makeRun(key));
  for (const key of coreKeys) SLOTS[key].milkInterval = randMilkInterval();
}

function snapshotRun(s) {
  const o = { slot: s.slot };
  for (const k of SAVE_KEYS) o[k] = s[k];
  o.dlcs = collectRunDlcs(s);
  // atkTarget 只存 uid：对象引用会经 monster.eat 指回伙伴，JSON 成环
  o.plants = s.plants.map(p => {
    const rec = {};
    for (const k of Object.keys(p)) rec[k] = k === 'atkTarget' ? (p.atkTarget ? p.atkTarget.uid : null) : p[k];
    return rec;
  });
  for (const hook of dlcHooks('saveOut')) hook(o, s);
  o.monsters = s.monsters.map(m => {
    const rec = {};
    for (const k of Object.keys(m)) if (k !== 'eat') rec[k] = m[k];
    return rec;
  });
  return o;
}

function writeRun() {
  if (state.story) { cacheErase(saveStorageKey(state.slot)); return; }
  cacheWrite(saveStorageKey(state.slot), JSON.stringify(snapshotRun(state), null, 2));
}

function classifyRunText(key, text) {
  if (!text) return { status: 'empty', data: null };
  let o;
  try {
    o = JSON.parse(text);
  } catch (e) {
    console.warn('存档解析失败 ' + key, e);
    return { status: 'invalid', data: null };
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) {
    console.warn('存档数据无效 ' + key);
    return { status: 'invalid', data: null };
  }
  if (o.dlcs !== undefined) {
    if (!Array.isArray(o.dlcs) || !o.dlcs.every(id => typeof id === 'string' && id)) {
      console.warn('存档数据无效 ' + key);
      return { status: 'invalid', data: null };
    }
    if (o.dlcs.some(id => !dlcLoaded(id))) return { status: 'unknownDlc', data: null };
  }
  if (!Array.isArray(o.plants) || !Array.isArray(o.monsters) || !o.plants.every(p => p && CARDS[p.card]) || !o.monsters.every(m => m && INFO.monsters[m.type] && typeof m.speed === 'number') ||
    !Array.isArray(o.deck) || !o.deck.every(ci => ci === null || CARDS[ci])) {
    console.warn('存档数据无效 ' + key);
    return { status: 'invalid', data: null };
  }
  for (const hook of dlcHooks('saveCheck')) {
    if (hook(o) === false) {
      console.warn('存档数据无效 ' + key);
      return { status: 'invalid', data: null };
    }
  }
  return { status: 'ok', data: o };
}

function applyRunText(key, text) {
  const res = classifyRunText(key, text);
  if (res.status !== 'ok') return res.status;
  const o = res.data;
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
  for (const hook of dlcHooks('saveIn')) hook(o, s);
  for (const p of s.plants) if (typeof p.atkTarget === 'number') p.atkTarget = s.monsters.find(m => m.uid === p.atkTarget) || null;
  return 'ok';
}

function loadRun(key) {
  return Promise.resolve().then(() => applyRunText(key, cacheRead(saveStorageKey(key))));
}

function chooseDir(mode) {
  if (!window.showDirectoryPicker) {
    console.warn('该浏览器不支持选择文件夹');
    return Promise.resolve(null);
  }
  return window.showDirectoryPicker({ mode: mode }).catch(() => null);
}

function runFileName(key) {
  const dlc = slotDlc(key);
  return dlc ? 'dlc_' + dlc + '_save_' + key + '.json' : 'save_' + key + '.json';
}

function exportRuns() {
  return chooseDir('readwrite').then(dir => {
    if (!dir) return;
    return Promise.all(Object.keys(SLOTS).filter(key => hasRunRecord(SLOTS[key])).map(key => dir
      .getFileHandle(runFileName(key), { create: true })
      .then(fh => fh.createWritable())
      .then(w => w.write(JSON.stringify(snapshotRun(SLOTS[key]), null, 2)).then(() => w.close()))));
  }).catch(e => console.warn('导出失败', e));
}

function importRuns() {
  return chooseDir('read').then(dir => {
    if (!dir) return;
    const keys = Object.keys(SLOTS);
    return Promise.all(keys.map(key => dir.getFileHandle(runFileName(key))
      .then(fh => fh.getFile())
      .then(f => f.text())
      .catch(() => null))).then(texts => {
      for (let i = 0; i < keys.length; i++) {
        if (applyRunText(keys[i], texts[i]) === 'ok') cacheWrite(saveStorageKey(keys[i]), texts[i]);
      }
    });
  }).catch(e => console.warn('导入失败', e));
}
