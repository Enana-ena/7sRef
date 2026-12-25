let listPage = 0;

function openTestList() {
  listPage = 0;
  state.scene = 'testlist';
}

function listPages() {
  const all = Object.keys(INFO.tracklist);
  return [all.filter(k => INFO.tracklist[k].test === true), all.filter(k => INFO.tracklist[k].test !== true)];
}

function listRects() {
  const pages = listPages();
  const keys = pages[listPage];
  const maxRows = Math.ceil(Math.max(pages[0].length, pages[1].length) / 2);
  const ph = 130 + maxRows * 100 + 64 + 36;
  const panel = { x: (CFG.W - 800) / 2, y: (CFG.H - ph) / 2, w: 800, h: ph };
  const back = { x: CFG.menu.btnPad, y: CFG.menu.btnY, w: CFG.menu.btnW, h: CFG.menu.btnH };
  const rows = keys.map((k, i) => ({
    x: panel.x + 60 + (i % 2) * 360,
    y: panel.y + 130 + Math.floor(i / 2) * 100,
    w: 320,
    h: 64,
  }));
  const py = panel.y + 130 + maxRows * 100;
  const prev = { x: panel.x + 60, y: py, w: 200, h: 64 };
  const next = { x: panel.x + panel.w - 60 - 200, y: py, w: 200, h: 64 };
  return {
    pages,
    keys,
    panel,
    back,
    rows,
    prev,
    next,
    prevOn: listPage > 0,
    nextOn: listPage < pages.length - 1,
  };
}

function listHover() {
  const m = listRects();
  const ptr = inRect(state.mouse, m.back) || m.rows.some(r => inRect(state.mouse, r)) ||
    (m.prevOn && inRect(state.mouse, m.prev)) || (m.nextOn && inRect(state.mouse, m.next));
  canvas.style.cursor = ptr ? 'pointer' : 'default';
}

function listClick(p) {
  const m = listRects();
  if (inRect(p, m.back)) {
    state.scene = 'menu';
    return;
  }
  if (inRect(p, m.prev)) {
    if (m.prevOn) listPage--;
    return;
  }
  if (inRect(p, m.next)) {
    if (m.nextOn) listPage++;
    return;
  }
  for (let i = 0; i < m.rows.length; i++) {
    if (inRect(p, m.rows[i])) {
      transPlay(() => enterRun(m.keys[i]));
      return;
    }
  }
}

function renderTestList() {
  const m = listRects();
  const bg = imgs['theme_bg_' + SETTINGS.theme] || imgs.bg;
  const bl = CFG.bgBlur;
  ctx.save();
  ctx.filter = 'blur(' + bl + 'px)';
  ctx.drawImage(bg, -bl, -bl, CFG.W + bl * 2, CFG.H + bl * 2);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawPanel(m.panel);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('测试关卡', m.panel.x + m.panel.w / 2, m.panel.y + 60);
  for (let i = 0; i < m.rows.length; i++) drawButton(m.rows[i], INFO.tracklist[m.keys[i]].name);
  drawButton(m.prev, '上一页');
  drawButton(m.next, '下一页');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(`第 ${listPage + 1} / ${m.pages.length} 页`, m.panel.x + m.panel.w / 2, m.prev.y + m.prev.h / 2);
  drawButton(m.back, '返回');
}
