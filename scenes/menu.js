const RHYTHM_MENU_LABEL = '超市入口';

let menuSettingsOpen = false;
let volDrag = false;
let themePanelOpen = false;
let themeAsk = null;

function levelKeyById(id) {
  for (const k of Object.keys(INFO.tracklist)) if (INFO.tracklist[k].id === id) return k;
  return null;
}

function advKey() {
  const k = levelKeyById(progress.adv.id);
  return k && progress.adv.status === 0 ? k : null;
}

function menuRects() {
  const panel = { x: (CFG.W - 640) / 2, y: (CFG.H - 530) / 2, w: 640, h: 530 };
  const notice = { x: (CFG.W - 640) / 2, y: (CFG.H - 260) / 2, w: 640, h: 260 };
  const mb = CFG.menu;
  const settings = { x: CFG.W - mb.btnPad - mb.btnW, y: mb.btnY, w: mb.btnW, h: mb.btnH };
  const noticeBtn = { x: mb.btnPad, y: mb.btnY, w: mb.btnW, h: mb.btnH };
  const sp = { x: (CFG.W - 760) / 2, y: (CFG.H - 700) / 2, w: 760, h: 700 };
  const tr = { x: sp.x + 70, y: sp.y + 100, w: 400, h: 16 };
  const kr = 20;
  const bw = mb.btnW, bh = mb.btnH, gap = mb.btnGap;
  const bx = sp.x + (sp.w - (bw * 3 + gap * 2)) / 2;
  const by = sp.y + 460;
  const tp = { x: (CFG.W - 760) / 2, y: (CFG.H - 850) / 2, w: 760, h: 850 };
  const themeRowY = i => tp.y + 120 + i * 130;
  const themeRowBtn = i => ({ x: tp.x + 530, y: themeRowY(i) - 32, w: 190, h: 64 });
  const themeLogo = i => ({ x: tp.x + 40, y: themeRowY(i) - 30, w: 140, h: 60 });
  return {
    panel,
    notice,
    settingsBtn: settings,
    noticeBtn,
    start: { x: panel.x + (panel.w - 320) / 2, y: panel.y + 148, w: 320, h: 64 },
    testList: { x: panel.x + (panel.w - 320) / 2, y: panel.y + 256, w: 320, h: 64 },
    rhythm: { x: panel.x + (panel.w - 320) / 2, y: panel.y + 364, w: 320, h: 64 },
    progressText: { x: panel.x + panel.w / 2, y: panel.y + 116 },
    back: { x: notice.x + (notice.w - 320) / 2, y: notice.y + 150, w: 320, h: 64 },
    askYes: { x: notice.x + 60, y: notice.y + 150, w: 240, h: 64 },
    askNo: { x: notice.x + 340, y: notice.y + 150, w: 240, h: 64 },
    settingsPanel: sp,
    volTrack: tr,
    volKnobR: kr,
    volHit: { x: tr.x - kr, y: tr.y + tr.h / 2 - 30, w: tr.w + kr * 2, h: 60 },
    volLabel: { x: tr.x + tr.w + 40, y: tr.y + tr.h / 2 },
    settingOpt: i => ({ x: sp.x + 70, y: sp.y + 160 + i * 84, w: sp.w - 140, h: 60 }),
    themeBtn: { x: sp.x + (sp.w - 320) / 2, y: sp.y + 350, w: 320, h: 64 },
    importBtn: { x: bx, y: by, w: bw, h: bh },
    exportBtn: { x: bx + bw + gap, y: by, w: bw, h: bh },
    clearBtn: { x: bx + (bw + gap) * 2, y: by, w: bw, h: bh },
    settingsBack: { x: sp.x + (sp.w - 320) / 2, y: sp.y + 570, w: 320, h: 64 },
    themePanel: tp,
    themeRowY,
    themeRowBtn,
    themeLogo,
    themeNameX: tp.x + 355,
    themeBack: { x: tp.x + (tp.w - 320) / 2, y: tp.y + 750, w: 320, h: 64 },
  };
}

function volumeAtX(x) {
  const tr = menuRects().volTrack;
  return Math.max(0, Math.min(100, Math.round((x - tr.x) / tr.w * 100)));
}

function setVolumeAt(x) {
  setVolume(volumeAtX(x));
}

function menuVolDown(p) {
  if (state.scene !== 'menu' || !menuSettingsOpen || state.clearAsk || themePanelOpen || themeAsk) return;
  if (!inRect(p, menuRects().volHit)) return;
  volDrag = true;
  setVolumeAt(p.x);
}

function menuVolMove(p) {
  if (!volDrag || !menuSettingsOpen || state.clearAsk || themePanelOpen || themeAsk) return;
  setVolumeAt(p.x);
}

function menuVolUp() {
  volDrag = false;
}

function menuHover() {
  if (typeof noticeOverlayOpen === 'function' && noticeOverlayOpen()) {
    canvas.style.cursor = 'default';
    return;
  }
  const m = menuRects();
  let ptr;
  if (menuSettingsOpen) {
    if (state.clearAsk) ptr = inRect(state.mouse, m.askYes) || inRect(state.mouse, m.askNo);
    else if (themeAsk) ptr = inRect(state.mouse, m.askYes) || inRect(state.mouse, m.askNo);
    else if (themePanelOpen) {
      ptr = inRect(state.mouse, m.themeBack) ||
        THEME_NAMES.some((name, i) => name !== SETTINGS.theme && inRect(state.mouse, m.themeRowBtn(i)));
    } else ptr = inRect(state.mouse, m.volHit) || GLOBAL_OPT_KEYS.some((k, i) => inRect(state.mouse, m.settingOpt(i))) ||
      inRect(state.mouse, m.themeBtn) || inRect(state.mouse, m.importBtn) || inRect(state.mouse, m.exportBtn) ||
      inRect(state.mouse, m.clearBtn) || inRect(state.mouse, m.settingsBack);
  } else if (state.notice) {
    ptr = inRect(state.mouse, m.back);
  } else {
    ptr = inRect(state.mouse, m.settingsBtn) || inRect(state.mouse, m.noticeBtn) || inRect(state.mouse, m.start) || inRect(state.mouse, m.testList) || inRect(state.mouse, m.rhythm);
  }
  canvas.style.cursor = ptr ? 'pointer' : 'default';
}

function menuClick(p) {
  if (typeof noticeOverlayOpen === 'function' && noticeOverlayOpen()) return;
  const m = menuRects();
  if (menuSettingsOpen) {
    if (state.clearAsk) {
      if (inRect(p, m.askYes)) {
        clearSaves();
        state.clearAsk = false;
      } else if (inRect(p, m.askNo)) {
        state.clearAsk = false;
      }
      return;
    }
    if (themeAsk) {
      if (inRect(p, m.askYes)) {
        const target = themeAsk;
        themeAsk = null;
        themePanelOpen = false;
        menuSettingsOpen = false;
        startThemeSwitch(target);
      } else if (inRect(p, m.askNo)) {
        themeAsk = null;
      }
      return;
    }
    if (themePanelOpen) {
      for (let i = 0; i < THEME_NAMES.length; i++) {
        if (THEME_NAMES[i] === SETTINGS.theme) continue;
        if (inRect(p, m.themeRowBtn(i))) {
          themeAsk = THEME_NAMES[i];
          return;
        }
      }
      if (inRect(p, m.themeBack)) themePanelOpen = false;
      return;
    }
    if (inRect(p, m.volHit)) {
      setVolumeAt(p.x);
      return;
    }
    for (let i = 0; i < GLOBAL_OPT_KEYS.length; i++) {
      if (inRect(p, m.settingOpt(i))) {
        toggleOpt(GLOBAL_OPT_KEYS[i]);
        return;
      }
    }
    if (inRect(p, m.themeBtn)) {
      themePanelOpen = true;
      return;
    }
    if (inRect(p, m.importBtn)) {
      importRuns();
      return;
    }
    if (inRect(p, m.exportBtn)) {
      exportRuns();
      return;
    }
    if (inRect(p, m.clearBtn)) {
      state.clearAsk = true;
      return;
    }
    if (inRect(p, m.settingsBack)) {
      menuSettingsOpen = false;
      return;
    }
    return;
  }
  if (state.notice) {
    if (inRect(p, m.back)) state.notice = false;
    return;
  }
  if (inRect(p, m.settingsBtn)) {
    menuSettingsOpen = true;
    return;
  }
  if (inRect(p, m.noticeBtn)) {
    openNotice();
    return;
  }
  if (inRect(p, m.start)) {
    const k = advKey();
    if (k) transPlay(() => enterRun(k)); else state.notice = true;
  } else if (inRect(p, m.testList)) openTestList();
  else if (inRect(p, m.rhythm)) transPlay(() => enterRhythmGame());
}

function drawSettingsPanel(m) {
  const sp = m.settingsPanel;
  ctx.fillStyle = 'rgba(70,50,25,1)';
  roundRect(sp.x, sp.y, sp.w, sp.h, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  const tr = m.volTrack;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(tr.x, tr.y, tr.w, tr.h, tr.h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  const kx = tr.x + tr.w * SETTINGS.volume / 100;
  const ky = tr.y + tr.h / 2;
  ctx.beginPath();
  ctx.arc(kx, ky, m.volKnobR, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe14d';
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('音量：' + SETTINGS.volume + '%', m.volLabel.x, m.volLabel.y);
  for (let i = 0; i < GLOBAL_OPT_KEYS.length; i++) {
    const key = GLOBAL_OPT_KEYS[i];
    const r = m.settingOpt(i);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x, r.y + 10, 40, 40);
    if (optOn(key)) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + 30);
      ctx.lineTo(r.x + 17, r.y + 40);
      ctx.lineTo(r.x + 32, r.y + 20);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(OPTS.find(o => o.key === key).label, r.x + 56, r.y + 30);
  }
  ctx.lineWidth = 1;
  drawButton(m.themeBtn, '切换主题');
  drawButton(m.importBtn, '导入');
  drawButton(m.exportBtn, '导出');
  drawButton(m.clearBtn, '清除缓存');
  drawButton(m.settingsBack, '返回');
}

function drawThemePanel(m) {
  drawPanel(m.themePanel, true);
  for (let i = 0; i < THEME_NAMES.length; i++) {
    const name = THEME_NAMES[i];
    const cy = m.themeRowY(i);
    const b = m.themeRowBtn(i);
    const lr = m.themeLogo(i);
    const logo = imgs['theme_logo_' + name];
    if (logo && logo.width && logo.height) {
      const k = Math.min(lr.w / logo.width, lr.h / logo.height);
      const w = logo.width * k, h = logo.height * k;
      ctx.drawImage(logo, lr.x + (lr.w - w) / 2, lr.y + (lr.h - h) / 2, w, h);
    }
    if (name === SETTINGS.theme) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('当前使用', b.x + b.w / 2, cy);
    } else {
      drawButton(b, '切换');
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, m.themeNameX, cy);
  }
  drawButton(m.themeBack, '返回');
}

function drawThemeAsk(m) {
  drawPanel(m.notice, true);
  const msg = '你确定要切换主题为' + themeAsk + '？';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  if (ctx.measureText(msg).width > m.notice.w - 60) ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(msg, m.notice.x + m.notice.w / 2, m.notice.y + 80);
  drawButton(m.askYes, '确定');
  drawButton(m.askNo, '取消');
}

function drawClearAsk(m) {
  drawPanel(m.notice, true);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('确定要清除全部存档吗？', m.notice.x + m.notice.w / 2, m.notice.y + 80);
  drawButton(m.askYes, '确定');
  drawButton(m.askNo, '返回');
}

function renderMenu() {
  const m = menuRects();
  const bg = imgs['theme_bg_' + SETTINGS.theme] || imgs.bg;
  const bl = CFG.bgBlur;
  ctx.save();
  ctx.filter = 'blur(' + bl + 'px)';
  ctx.drawImage(bg, -bl, -bl, CFG.W + bl * 2, CFG.H + bl * 2);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawButton(m.settingsBtn, '设置');
  drawButton(m.noticeBtn, '公告');
  if (state.notice) {
    drawPanel(m.notice);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('你已经完成当前所有关卡！', m.notice.x + m.notice.w / 2, m.notice.y + 80);
    drawButton(m.back, '返回');
    return;
  }
  drawPanel(m.panel);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('主菜单', m.panel.x + m.panel.w / 2, m.panel.y + 60);
  drawButton(m.start, '开始游戏');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  const pk = advKey();
  ctx.fillText(pk ? '当前进度' + INFO.tracklist[pk].name.replace(/^关卡/, '') : '你已经完成了所有关卡！', m.progressText.x, m.progressText.y);
  drawButton(m.testList, '测试关卡');
  drawButton(m.rhythm, RHYTHM_MENU_LABEL);
  if (menuSettingsOpen) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    if (themePanelOpen) drawThemePanel(m); else drawSettingsPanel(m);
    if (themeAsk) drawThemeAsk(m);
    if (state.clearAsk) drawClearAsk(m);
  }
}
