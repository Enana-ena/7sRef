const DLC_HOOKS = {
  assets: [],
  themes: [],
  stateInit: [],
  stateReset: [],
  saveOut: [],
  saveCheck: [],
  saveIn: [],
  worldStep: [],
  worldDraw: [],
  monsterInit: [],
  damageMul: [],
  damageDone: [],
  plantBlocks: [],
};

const DLC_LOADED = new Set();
function registerDlc(id) {
  if (typeof id === 'string' && id) DLC_LOADED.add(id);
}

(function () {
  if (typeof DLC_MANIFEST === 'undefined' || !Array.isArray(DLC_MANIFEST) || DLC_MANIFEST.length === 0) return;
  for (const src of DLC_MANIFEST) {
    if (typeof src !== 'string' || !src) continue;
    document.write('<script src="' + src + '"><\/script>');
  }
})();
