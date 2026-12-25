let rewardPage = null;

function rewardRects() {
  const pg = CFG.reward.page;
  const rw = INFO.rewards[rewardPage.key];
  if (rw.note) {
    return {
      btn: { x: (CFG.W - pg.btn.w) / 2, y: CFG.reward.note.btnY, w: pg.btn.w, h: pg.btn.h },
    };
  }
  const panel = { x: (CFG.W - pg.panel.w) / 2, y: (CFG.H - pg.panel.h) / 2, w: pg.panel.w, h: pg.panel.h };
  return {
    panel,
    btn: { x: panel.x + (panel.w - pg.btn.w) / 2, y: panel.y + pg.btn.dy, w: pg.btn.w, h: pg.btn.h },
  };
}

function openRewardPage(key, slot) {
  const lv = INFO.tracklist[slot];
  const adv = lv.test !== true && key === lv.firstReward;
  rewardPage = { key, slot, adv, t: 0 };
  state.scene = 'reward';
  winMusic.pause();
  if (INFO.rewards[key].note) {
    if (pendingMusic === clearBgm) pendingMusic = null;
    clearBgm.pause();
    return;
  }
  clearBgm.currentTime = 0;
  playMusic(clearBgm);
}

function renderReward() {
  const pg = CFG.reward.page;
  const rw = INFO.rewards[rewardPage.key];
  if (rw.note) {
    const nt = CFG.reward.note;
    const bg = imgs['notebg_' + rewardPage.key];
    ctx.drawImage(bg, 0, 0, CFG.W, CFG.H);
    const img = imgs.note_img;
    const nw = nt.w;
    const nh = nw * img.height / img.width;
    ctx.drawImage(img, CFG.W / 2 - nw / 2, nt.cy - nh / 2, nw, nh);
    ctx.fillStyle = nt.color;
    ctx.font = 'bold ' + nt.font + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rw.note.text, CFG.W / 2, nt.cy);
    drawButton(rewardRects().btn, '下一关');
    const black = Math.max(0, 1 - rewardPage.t / nt.fadeIn);
    if (black > 0) {
      ctx.fillStyle = 'rgba(0,0,0,' + black + ')';
      ctx.fillRect(0, 0, CFG.W, CFG.H);
    }
    return;
  }
  const m = rewardRects();
  ctx.drawImage(imgs.reward_base, 0, 0, CFG.W, CFG.H);
  ctx.drawImage(imgs.chara_left, 0, 0);
  ctx.drawImage(imgs.chara_right, CFG.W - imgs.chara_right.width, 0);
  ctx.fillStyle = pg.panel.fill;
  roundRect(m.panel.x, m.panel.y, m.panel.w, m.panel.h, pg.panel.r);
  ctx.fill();
  ctx.strokeStyle = pg.panel.border;
  ctx.lineWidth = pg.panel.borderW;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = m.panel.x + m.panel.w / 2;
  if (rewardPage.adv) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + pg.topFont + 'px sans-serif';
    ctx.fillText(pg.advTop, cx, m.panel.y + pg.topDy);
  }
  const cy = m.panel.y + pg.imgDy;
  if (rewardPage.key === 'moneybag') {
    const img = imgs['rew_' + rewardPage.key];
    ctx.drawImage(img, cx - img.width / 2, cy - img.height / 2, img.width, img.height);
  } else {
    drawRewardFace(cx, cy, rewardPage.key, pg.imgH / rewardSize(rewardPage.key).h);
  }
  if (rw.unlock) {
    const name = INFO.cards[CARDS_BY_ID[rw.unlock].key].name;
    ctx.fillStyle = '#fff';
    ctx.font = pg.nameFont + 'px sans-serif';
    ctx.fillText(name, cx, m.panel.y + pg.nameDy);
  }
  const desc = rewardPage.adv ? (rw.unlock ? INFO.cards[CARDS_BY_ID[rw.unlock].key].desc : rw.desc) : '';
  if (desc) {
    ctx.fillStyle = '#fff';
    ctx.font = pg.descFont + 'px sans-serif';
    ctx.fillText(desc, cx, m.panel.y + pg.descDy);
  }
  drawButton(m.btn, rewardPage.adv ? pg.advBtn : pg.testBtn);
}

function rewardHover() {
  canvas.style.cursor = inRect(state.mouse, rewardRects().btn) ? 'pointer' : 'default';
}

function rewardClick(p) {
  if (!inRect(p, rewardRects().btn)) return;
  if (rewardPage.adv) {
    const k = advKey();
    if (k) transPlay(() => { clearBgm.pause(); enterRun(k); });
    else { clearBgm.pause(); state.scene = 'menu'; playMenuBgm(); }
  } else {
    transPlay(() => {
      clearBgm.pause();
      openTestList();
      playMenuBgm();
    });
  }
}