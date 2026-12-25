const PROGRESS_KEY = 'apollo7s:progress';

const progressByDlc = {};

function defaultProgress() {
  const firstCards = [];
  firstCards[1] = true;
  return { cleared: {}, slots: null, cards: firstCards, net: false, adv: { id: 101, status: 0 } };
}

let progress = defaultProgress();

function readProgress(key) {
  let o = null;
  try {
    o = JSON.parse(cacheRead(key) || '{}');
  } catch (e) {
    console.warn('全局记录解析失败', e);
  }
  if (!o || typeof o !== 'object') o = {};
  const d = defaultProgress();
  const a = o.adv && typeof o.adv === 'object' ? o.adv : {};
  return {
    cleared: o.cleared && typeof o.cleared === 'object' ? o.cleared : d.cleared,
    slots: typeof o.slots === 'number' ? o.slots : d.slots,
    cards: Array.isArray(o.cards) ? o.cards : d.cards,
    net: o.net === true,
    adv: { id: typeof a.id === 'number' ? a.id : 101, status: typeof a.status === 'number' ? a.status : 0 },
  };
}

function initProgress() {
  progress = readProgress(PROGRESS_KEY);
}

function dlcProgress(dlcId) {
  if (!progressByDlc[dlcId]) progressByDlc[dlcId] = readProgress(progressStorageKey(dlcId));
  return progressByDlc[dlcId];
}

function saveProgress(dlcId, p) {
  cacheWrite(progressStorageKey(dlcId), JSON.stringify(p));
}

function isCleared(key) {
  const dlc = slotDlc(key);
  if (dlc) return dlcProgress(dlc).cleared[key] === true;
  return progress.cleared[key] === true;
}

function markCleared(key) {
  const dlc = slotDlc(key);
  if (dlc) {
    const p = dlcProgress(dlc);
    p.cleared[key] = true;
    saveProgress(dlc, p);
    return;
  }
  progress.cleared[key] = true;
  saveProgress(null, progress);
}

function getSlots() {
  return progress.slots === null ? CFG.cardSlots : progress.slots;
}

function setSlots(n) {
  progress.slots = Math.min(Math.max(n, CFG.cardSlots), CFG.cardSlotsMax);
  saveProgress(null, progress);
}

function isCardUnlocked(id) {
  const dlc = cardDlc(id);
  if (dlc) return dlcProgress(dlc).cards[id] === true;
  return progress.cards[id] === true;
}

function unlockCard(id) {
  const dlc = cardDlc(id);
  if (dlc) {
    const p = dlcProgress(dlc);
    p.cards[id] = true;
    saveProgress(dlc, p);
    return;
  }
  progress.cards[id] = true;
  saveProgress(null, progress);
}

function unlockCardsTo(n) {
  progress.cards = [];
  for (let id = 1; id <= n; id++) progress.cards[id] = true;
  saveProgress(null, progress);
}

function netUnlocked() {
  const lv = INFO.tracklist[state.slot];
  return !lv.noNet;
}

function nextAdvId(id) {
  let n = null;
  for (const k of Object.keys(INFO.tracklist)) {
    const lv = INFO.tracklist[k];
    if (lv.dlc) continue;
    const v = lv.id;
    if (typeof v === 'number' && v > id && (n === null || v < n)) n = v;
  }
  return n;
}

function markAdvDone(id) {
  if (progress.adv.id === id) {
    const n = nextAdvId(id);
    progress.adv = n === null ? { id, status: 1 } : { id: n, status: 0 };
  }
  saveProgress(null, progress);
}

initProgress();
