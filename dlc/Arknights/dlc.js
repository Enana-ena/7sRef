(function () {
  const DLC_ID = 'Arknights';
  if (typeof registerDlc === 'function') registerDlc(DLC_ID);
  else if (typeof DLC_LOADED !== 'undefined' && DLC_LOADED && typeof DLC_LOADED.add === 'function') DLC_LOADED.add(DLC_ID);

  const ELEMENT_CFG = {
    max: 100,
    type: 'burn',
    talulahRate: 0.11,
    bursts: {
      burn: {
        duration: 10,
        damage: 200,
        vulnMul: 1.2,
      },
    },
  };
  const TALULAH_SRC = 'talulah';

  function makeElement() {
    return { value: ELEMENT_CFG.max, max: ELEMENT_CFG.max, type: ELEMENT_CFG.type, bursting: false, burstT: 0 };
  }

  function validElement(st) {
    if (!st || typeof st !== 'object' || Array.isArray(st)) return false;
    if (!Number.isInteger(st.value) || !Number.isInteger(st.max)) return false;
    if (st.max !== ELEMENT_CFG.max || st.value < 0 || st.value > st.max) return false;
    if (typeof st.type !== 'string' || !Object.prototype.hasOwnProperty.call(ELEMENT_CFG.bursts, st.type)) return false;
    if (typeof st.bursting !== 'boolean') return false;
    if (typeof st.burstT !== 'number' || !Number.isFinite(st.burstT) || st.burstT < 0) return false;
    if (st.bursting && st.value !== 0) return false;
    return true;
  }

  function resetElementBurst(st) {
    if (!st) return;
    st.bursting = false;
    st.burstT = 0;
    st.value = st.max;
  }

  function elementVulnMul(st) {
    if (!st || !st.bursting) return 1;
    const fx = ELEMENT_CFG.bursts[st.type];
    return fx ? fx.vulnMul : 1;
  }

  function stepElement(st, dt) {
    if (!st || !st.bursting) return;
    st.burstT = Math.max(0, st.burstT - dt);
    if (st.burstT <= 0) {
      st.bursting = false;
      st.burstT = 0;
      st.value = st.max;
    }
  }

  function triggerElementBurst(m, part, st) {
    const fx = ELEMENT_CFG.bursts[st.type];
    if (!fx) return;
    st.value = 0;
    if (part === 'body') hurtBody(m, fx.damage);
    else hurtArmor2(m, fx.damage);
    const alive = part === 'body' ? m.hp > 0 : m.a2hp > 0;
    if (!alive) {
      st.bursting = false;
      st.burstT = 0;
      st.value = 0;
      return;
    }
    st.value = 0;
    st.bursting = true;
    st.burstT = fx.duration;
  }

  function applyTalulahElement(m, part, damage) {
    const st = part === 'body' ? m.elem : m.elem2;
    if (!st || st.bursting || !(damage > 0)) return;
    const dec = Math.round(damage * ELEMENT_CFG.talulahRate);
    st.value = Math.max(0, st.value - dec);
    if (st.value > 0) return;
    if (part === 'body') {
      if (m.hp <= 0) return;
    } else if (!(m.a2hp > 0)) {
      return;
    }
    triggerElementBurst(m, part, st);
  }

  const ANIM_TALULAH = {
    fps: 30, baseCanvas: 500, drawH: 458.13,
    dir: 'dlc/Arknights/images/anim/Talulah/',
    actions: {
      start: { prefix: 'Start', pad: 2, frames: 31, rect: [0, 0, 500, 500], anchor: [280, 400] },
      idle: { prefix: 'Idle', pad: 3, frames: 145, rect: [0, 0, 500, 500], anchor: [280, 400] },
      attack: { prefix: 'Attack', pad: 2, frames: 37, hitFrame: 11, rect: [0, 0, 500, 500], anchor: [280, 400] },
      begin: { prefix: 'Skill_3_Begin', pad: 2, frames: 19, rect: [0, 0, 500, 500], anchor: [280, 400] },
      loop: { prefix: 'Skill_3_Loop', pad: 2, frames: 73, rect: [0, 0, 500, 500], anchor: [280, 400] },
      end: { prefix: 'Skill_3_End', pad: 2, frames: 22, rect: [0, 0, 500, 500], anchor: [280, 400] },
    },
  };

  const CFG_TALULAH = {
    emberImg: 'dlc/Arknights/images/partners/ptn_らん_red.png',
    emberSize: 96, dx: 40,
    bars: { w: 160, h: 8, bottom: 2, track: 'rgba(0,0,0,0.55)', hp: '#8cbaff', cd: '#2ec4b6', act: '#ff9f1c', over: '#9b1b1b' },
  };

  function talulahTarget(p) {
    const g = CFG.grid;
    const rx = g.x + p.col * g.cw;
    const rw = g.cw * 2;
    const ry = g.y + p.row * g.ch;
    let best = null;
    for (const m of state.monsters) {
      if (m.row !== p.row) continue;
      const hb = hitBox(m);
      if (hb.x - hb.w / 2 < rx + rw && hb.x + hb.w / 2 > rx && hb.y - hb.h / 2 < ry + g.ch && hb.y + hb.h / 2 > ry) {
        if (!best || m.x < best.x) best = m;
      }
    }
    return best;
  }

  function spawnEmberWave(p, info) {
    const sk = info.skill;
    const over = p.waveN > sk.overWaves;
    const rows = [];
    if (over || CFG.rows < sk.rows) {
      for (let r = 0; r < CFG.rows; r++) rows.push(r);
    } else {
      const start = Math.min(Math.max(p.row - 1, 0), CFG.rows - sk.rows);
      for (let r = start; r < start + sk.rows; r++) rows.push(r);
    }
    const wave = { hits: new Set() };
    const dmg = info.atk * sk.atkMul * sk.skillRate;
    for (const r of rows) state.embers.push({ row: r, x: sk.spawnX, dmg, wave });
  }

  function stepAnim(p, dt) {
    const A = ANIM_TALULAH;
    const a = A.actions[p.anim.act];
    p.anim.t += dt;
    const dur = a.frames / A.fps;
    if (p.anim.act === 'idle' || p.anim.act === 'loop') {
      while (p.anim.t >= dur) p.anim.t -= dur;
      return;
    }
    if (p.anim.t >= dur) {
      if (p.anim.act === 'start') p.anim = { act: 'idle', t: 0 };
      else if (p.anim.act === 'attack') {
        const t = p.skPhase === 'cd' ? talulahTarget(p) : null;
        p.atkTarget = t;
        p.anim = t ? { act: 'attack', t: 0 } : { act: 'idle', t: 0 };
      }
      else if (p.anim.act === 'begin') p.anim = { act: 'loop', t: 0 };
      else if (p.anim.act === 'end') { p.anim = { act: 'idle', t: 0 }; p.skPhase = 'cd'; }
    }
  }

  function stepSkill(p, info, dt) {
    const sk = info.skill;
    const A = ANIM_TALULAH;
    if (p.skPhase === 'cd' || p.skPhase === 'end') p.skT -= dt;
    if (p.skPhase === 'cd' && p.skT <= 0 && (p.anim.act === 'idle' || p.anim.act === 'attack')) {
      p.skPhase = 'act';
      p.durT = sk.dur;
      p.emberT = 0;
      p.waveN = 0;
      p.atkTarget = null;
      p.anim = { act: 'begin', t: 0 };
    }
    if (p.skPhase === 'act') {
      p.durT -= dt;
      if (p.durT <= 0) {
        p.skPhase = 'end';
        p.skT = sk.cd;
        p.anim = { act: 'end', t: 0 };
      } else {
        p.emberT -= dt;
        while (p.emberT <= 0) {
          p.waveN++;
          spawnEmberWave(p, info);
          p.emberT += (p.waveN + 1 > sk.overWaves) ? sk.overGap : sk.gap;
        }
      }
    }
    if (p.skPhase === 'cd' && (p.anim.act === 'idle' || p.anim.act === 'attack')) {
      if (p.anim.act === 'idle') {
        const t = talulahTarget(p);
        if (t) { p.atkTarget = t; p.anim = { act: 'attack', t: 0 }; }
      } else {
        const hf = A.actions.attack.hitFrame - 1;
        const f0 = Math.floor(p.anim.t * A.fps);
        const f1 = Math.floor((p.anim.t + dt) * A.fps);
        if (f0 < hf && f1 >= hf && p.atkTarget && state.monsters.includes(p.atkTarget)) {
          hurtBody(p.atkTarget, info.atk * info.atkRate, TALULAH_SRC);
        }
      }
    }
    stepAnim(p, dt);
  }

  function drawTalulah(p, cx, feetY) {
    const A = ANIM_TALULAH;
    const a = A.actions[p.anim.act];
    const f = Math.min(a.frames - 1, Math.floor(p.anim.t * A.fps));
    const img = imgs['tl_' + a.prefix + '_' + String(f).padStart(a.pad, '0')];
    const k = A.drawH / A.actions.idle.rect[3] * CARDS[p.card].info.scale;
    const dw = a.rect[2] * k;
    const dh = a.rect[3] * k;
    const dx = cx + CFG_TALULAH.dx - (a.anchor[0] - a.rect[0]) * k;
    const dy = feetY - (a.anchor[1] - a.rect[1]) * k;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function drawTalulahBars(p) {
    const b = CFG_TALULAH.bars;
    const info = CARDS[p.card].info;
    const sk = info.skill;
    const c = cellCenter(p.row, p.col);
    const x = c.x - b.w / 2;
    const bottom = CFG.grid.y + (p.row + 1) * CFG.grid.ch - b.bottom;
    const actT = sk.dur - p.durT;
    const t8 = (sk.overWaves - 1) * sk.gap + sk.overGap;
    let frac, color;
    if (p.skPhase === 'act' && p.waveN >= sk.overWaves + 1) {
      frac = 1 - (actT - t8) / (sk.dur - t8);
      color = b.over;
    } else if (p.skPhase === 'act') {
      frac = 1 - actT / t8;
      color = b.act;
    } else {
      frac = 1 - p.skT / sk.cd;
      color = b.cd;
    }
    frac = Math.min(1, Math.max(0, frac));
    const hpFrac = Math.max(0, p.hp) / info.hp;
    const bars = [
      { y: bottom - b.h * 2, frac: hpFrac, color: b.hp },
      { y: bottom - b.h, frac, color },
    ];
    for (const r of bars) {
      ctx.fillStyle = b.track;
      ctx.fillRect(x, r.y, b.w, b.h);
      ctx.fillStyle = r.color;
      ctx.fillRect(x, r.y, b.w * r.frac, b.h);
    }
  }

  INFO.cards.talulah = {
    id: 201,
    name: '塔露拉',
    desc: '整合运动曾经的领袖',
    hp: 2910,
    atk: 965,
    atkRate: 0.1,
    cd: 'very slow',
    costmilk: 325,
    immune: false,
    ash: false,
    flip: false,
    deckExclude: true,
    dlc: DLC_ID,
    cardImg: 'dlc/Arknights/images/cards/card_Talulah.png',
    ptnImg: 'dlc/Arknights/images/partners/ptn_Talulah.png',
    scale: 1.00,
    skill: {
      firstCd: 7, dur: 36, cd: 45, atkMul: 2.4, skillRate: 0.25,
      gap: 2.67, overGap: 2, overWaves: 7, rows: 3,
      speed: 3, spawnX: 0, chip: 0.15, radius: 0.75,
    },
    mech: {
      init(p, info) {
        p.skPhase = 'cd';
        p.skT = info.skill.firstCd;
        p.durT = 0;
        p.emberT = 0;
        p.waveN = 0;
        p.atkTarget = null;
        p.anim = { act: 'start', t: 0 };
      },
      step: stepSkill,
      draw: drawTalulah,
      drawOverlay: drawTalulahBars,
    },
  };

  const ANGELINA_SRC = 'angelina';
  const ANIM_ANGELINA = {
    fps: 30, baseCanvas: 500, drawH: 458.13, dx: 40,
    dir: 'dlc/Arknights/images/anim/Angelina the Mellow Wish/',
    actions: {
      start: { prefix: 'Start', pad: 2, frames: 31, rect: [0, 0, 500, 500], anchor: [280, 400] },
      idle: { prefix: 'Idle', pad: 3, frames: 121, rect: [0, 0, 500, 500], anchor: [280, 400] },
      attack: { prefix: 'Attack', pad: 2, frames: 46, hitFrame: 12, rect: [0, 0, 500, 500], anchor: [280, 400] },
      begin: { prefix: 'Skill_3_Begin', pad: 2, frames: 31, rect: [0, 0, 500, 500], anchor: [280, 400] },
      skillIdle: { prefix: 'Skill_3_Idle', pad: 3, frames: 121, rect: [0, 0, 500, 500], anchor: [280, 400] },
      skillAttack: { prefix: 'Skill_3_Attack', pad: 2, frames: 46, hitFrame: 15, rect: [0, 0, 500, 500], anchor: [280, 400] },
      end: { prefix: 'Skill_3_End', pad: 2, frames: 31, rect: [0, 0, 500, 500], anchor: [280, 400] },
    },
  };

  const ANGELINA_FIGURE_OFFSETS = [];
  for (const [dr, lo, hi] of [[-2, 0, 2], [-1, 0, 3], [0, 0, 4], [1, 0, 3], [2, 0, 2]]) {
    for (let dc = lo; dc <= hi; dc++) ANGELINA_FIGURE_OFFSETS.push([dr, dc]);
  }
  const ANGELINA_SELF_OFFSETS = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) ANGELINA_SELF_OFFSETS.push([dr, dc]);
  }

  const CFG_ANGELINA = {
    atkInterval: 1.5,
    spStart: 24,
    spMax: 30,
    spRegen: 1,
    skillCd: 30,
    ammoMax: 33,
    flyBonus: 0.13,
    skillBonus: 0.30,
    groundMainRate: 0.10,
    skillMainRate: 0.38,
    extraRate: 0.035,
    flyHeight: 50,
    bulletSpeedCells: 5,
    breakSize: null,
    bars: { w: 160, h: 8, bottom: 2, track: 'rgba(0,0,0,0.55)', hp: '#8cbaff', sp: '#2ec4b6', ammo: '#ff9f1c' },
    range: {
      figure: { offsets: ANGELINA_FIGURE_OFFSETS, anchor(p) { return { row: p.row, col: p.col }; } },
      self: { offsets: ANGELINA_SELF_OFFSETS, anchor(p) { return { row: p.row, col: p.col }; } },
    },
  };

  function isAngelinaCard(c) {
    return !!(c && (c.key === 'angelina' || (c.info && c.info.id === 202)));
  }

  function angelinaComponentCells(comp, p) {
    const anchor = comp.anchor(p);
    return comp.offsets.map(o => ({ row: anchor.row + o[0], col: anchor.col + o[1] }));
  }

  function angelinaSkillRangeCells(p) {
    const merged = new Map();
    for (const comp of [CFG_ANGELINA.range.figure, CFG_ANGELINA.range.self]) {
      for (const cell of angelinaComponentCells(comp, p)) {
        const key = cell.row + ',' + cell.col;
        if (!merged.has(key)) merged.set(key, cell);
      }
    }
    return Array.from(merged.values()).filter(cell =>
      cell.row >= 0 && cell.row < CFG.rows && cell.col >= 0 && cell.col < CFG.cols);
  }

  function groundTarget(p) {
    const g = CFG.grid;
    const lastCol = Math.min(p.col + 2, CFG.cols - 1);
    const left = g.x + p.col * g.cw;
    const right = g.x + (lastCol + 1) * g.cw;
    let best = null;
    for (const m of state.monsters) {
      if (!(m.hp > 0) || m.row !== p.row) continue;
      const hb = hitBox(m);
      if (hb.x - hb.w / 2 < right && hb.x + hb.w / 2 > left) {
        if (!best || m.x < best.x) best = m;
      }
    }
    return best;
  }

  function skillTargets(p) {
    const cells = angelinaSkillRangeCells(p);
    const byRow = new Map();
    for (const c of cells) {
      if (!byRow.has(c.row)) byRow.set(c.row, []);
      byRow.get(c.row).push(c.col);
    }
    const g = CFG.grid;
    const out = [];
    for (const m of state.monsters) {
      if (!(m.hp > 0)) continue;
      const cols = byRow.get(m.row);
      if (!cols) continue;
      const hb = hitBox(m);
      const left = hb.x - hb.w / 2;
      const right = hb.x + hb.w / 2;
      for (const col of cols) {
        const x0 = g.x + col * g.cw;
        if (left < x0 + g.cw && right > x0) { out.push(m); break; }
      }
    }
    out.sort((a, b) => (a.x - b.x) || (a.uid - b.uid));
    return out;
  }

  function angelinaDrawRect(p, cx, feetY) {
    const A = ANIM_ANGELINA;
    const a = A.actions[p.anim.act] || A.actions.idle;
    const k = A.drawH / A.actions.idle.rect[3] * CARDS[p.card].info.scale;
    const w = a.rect[2] * k;
    const h = a.rect[3] * k;
    return {
      x: cx + A.dx - (a.anchor[0] - a.rect[0]) * k,
      y: feetY - (p.lift || 0) - (a.anchor[1] - a.rect[1]) * k,
      w, h,
    };
  }

  function angelinaCenter(p, cx, feetY) {
    const r = angelinaDrawRect(p, cx, feetY);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  function angelinaPlantPoint(p) {
    const g = CFG.grid;
    return { cx: cellCenter(p.row, p.col).x, feetY: g.y + (p.row + 1) * g.ch - CFG.footMargin };
  }

  function angelinaFrame(p) {
    const A = ANIM_ANGELINA;
    const act = p.anim && p.anim.act;
    const a = A.actions[act] || A.actions.idle;
    const t = p.anim ? p.anim.t : 0;
    if (p.anim && p.anim.rev) {
      const maxRev = a.hitFrame ? a.hitFrame - 2 : a.frames - 1;
      return Math.max(0, Math.min(maxRev, Math.ceil(t * A.fps - 1e-9) - 1));
    }
    const raw = Math.floor(t * A.fps + 1e-6);
    if (act === 'idle' || act === 'skillIdle') return ((raw % a.frames) + a.frames) % a.frames;
    return Math.max(0, Math.min(a.frames - 1, raw));
  }

  function drawAngelina(p, cx, feetY) {
    const A = ANIM_ANGELINA;
    const act = p.anim && p.anim.act;
    const a = A.actions[act] || A.actions.idle;
    const f = angelinaFrame(p);
    const img = imgs['ag_' + a.prefix + '_' + String(f).padStart(a.pad, '0')];
    const r = angelinaDrawRect(p, cx, feetY);
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
  }

  function drawAngelinaBars(p) {
    const b = CFG_ANGELINA.bars;
    const info = CARDS[p.card].info;
    const c = cellCenter(p.row, p.col);
    const x = c.x - b.w / 2;
    const bottom = CFG.grid.y + (p.row + 1) * CFG.grid.ch - b.bottom;
    const hpFrac = Math.min(1, Math.max(0, p.hp / info.hp));
    let frac, color;
    if (p.phase === 'charge') {
      frac = Math.min(1, Math.max(0, p.sp / CFG_ANGELINA.spMax));
      color = b.sp;
    } else {
      frac = Math.min(1, Math.max(0, p.ammo / CFG_ANGELINA.ammoMax));
      color = b.ammo;
    }
    const bars = [
      { y: bottom - b.h * 2, frac: hpFrac, color: b.hp },
      { y: bottom - b.h, frac, color },
    ];
    for (const r of bars) {
      ctx.fillStyle = b.track;
      ctx.fillRect(x, r.y, b.w, b.h);
      ctx.fillStyle = r.color;
      ctx.fillRect(x, r.y, b.w * r.frac, b.h);
    }
  }

  function drawAngelinaRangeDebug(p) {
    if (typeof SETTINGS === 'undefined' || !SETTINGS || !SETTINGS.debugMode) return;
    if (!p.airborne) return;
    const g = CFG.grid;
    ctx.save();
    ctx.fillStyle = 'rgba(255,159,28,0.16)';
    ctx.strokeStyle = 'rgba(255,159,28,0.55)';
    ctx.lineWidth = 1;
    for (const cell of angelinaSkillRangeCells(p)) {
      const x = g.x + cell.col * g.cw;
      const y = g.y + cell.row * g.ch;
      ctx.fillRect(x, y, g.cw, g.ch);
      ctx.strokeRect(x, y, g.cw, g.ch);
    }
    ctx.restore();
  }

  function angelinaAtk(info, air) {
    const bonus = air ? (CFG_ANGELINA.flyBonus + CFG_ANGELINA.skillBonus) : 0;
    return info.atk * (1 + bonus);
  }

  function angelinaTargetPoint(m) {
    const b = monsterBox(m);
    return { x: b.x, y: b.y };
  }

  function spawnAngelinaBullet(p, target, air, main, extra) {
    if (!Array.isArray(state.angBullets)) state.angBullets = [];
    const pp = angelinaPlantPoint(p);
    const c = angelinaCenter(p, pp.cx, pp.feetY);
    const tp = angelinaTargetPoint(target);
    state.angBullets.push({
      row: target.row,
      targetUid: target.uid,
      x: c.x,
      y: c.y,
      lastX: tp.x,
      lastY: tp.y,
      air: !!air,
      main,
      extra,
    });
  }

  function resolveAngelinaAttack(p, info, act) {
    if (act === 'attack') {
      const target = groundTarget(p);
      if (!target) return false;
      const atk = angelinaAtk(info, false);
      spawnAngelinaBullet(p, target, false, atk * CFG_ANGELINA.groundMainRate, atk * CFG_ANGELINA.extraRate);
      return true;
    }
    const targets = skillTargets(p).slice(0, 3);
    if (targets.length === 0) return false;
    const atk = angelinaAtk(info, true);
    const main = atk * CFG_ANGELINA.skillMainRate;
    const extra = atk * CFG_ANGELINA.extraRate;
    for (const t of targets) spawnAngelinaBullet(p, t, true, main, extra);
    p.ammo = Math.max(0, p.ammo - 1);
    return true;
  }

  function applyAngelinaHit(m, b, kind) {
    if (kind === 2) {
      hurtArmor2(m, b.main, ANGELINA_SRC);
      if (m.a2hp > 0) hurtArmor2(m, b.extra, ANGELINA_SRC);
      else if (m.hp > 0) hurtBody(m, b.extra, ANGELINA_SRC);
      return;
    }
    hurtBody(m, b.main, ANGELINA_SRC);
    if (m.hp > 0) hurtBody(m, b.extra, ANGELINA_SRC);
  }

  function angelinaHitKind(b, m) {
    if (b.air) return bodyHit(m, b) ? 1 : 0;
    if (armor2Hit(m, b)) return 2;
    return bodyHit(m, b) ? 1 : 0;
  }

  function stepAngelinaBullets(state, dt) {
    if (!Array.isArray(state.angBullets) || state.angBullets.length === 0) return;
    const speed = CFG.grid.cw * CFG_ANGELINA.bulletSpeedCells;
    const stepMax = Math.max(1, CFG.hitDist / 4);
    for (let i = state.angBullets.length - 1; i >= 0; i--) {
      const b = state.angBullets[i];
      let target = null;
      for (const m of state.monsters) {
        if (m.uid === b.targetUid) { target = m; break; }
      }
      const live = !!(target && target.hp > 0 && target.x > -60);
      if (live) {
        const tp = angelinaTargetPoint(target);
        b.lastX = tp.x;
        b.lastY = tp.y;
      }
      let move = speed * dt;
      if (!live) {
        const dx = b.lastX - b.x;
        const dy = b.lastY - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= move + 1e-9 || dist <= 1e-9) {
          b.x = b.lastX;
          b.y = b.lastY;
          state.angBullets.splice(i, 1);
        } else {
          b.x += dx / dist * move;
          b.y += dy / dist * move;
        }
        continue;
      }
      let hit = false;
      let guard = 0;
      while (guard++ < 10000) {
        const kind = angelinaHitKind(b, target);
        if (kind) {
          applyAngelinaHit(target, b, kind);
          hit = true;
          break;
        }
        const dx = b.lastX - b.x;
        const dy = b.lastY - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 1e-9 || move <= 1e-9) break;
        const sub = Math.min(move, stepMax, dist);
        b.x += dx / dist * sub;
        b.y += dy / dist * sub;
        move -= sub;
      }
      if (hit) state.angBullets.splice(i, 1);
    }
  }

  function drawAngelinaBullets(state) {
    if (!Array.isArray(state.angBullets)) return;
    const img = imgs.ag_break;
    const size = CFG_ANGELINA.breakSize || CFG.bulletSize;
    const w = size * img.width / img.height;
    for (const b of state.angBullets) {
      ctx.drawImage(img, b.x - w / 2, b.y - size / 2, w, size);
    }
  }

  function startAngelinaSkill(p) {
    p.phase = 'begin';
    p.airborne = true;
    p.ammo = CFG_ANGELINA.ammoMax;
    p.sp = CFG_ANGELINA.spMax;
    p.atkT = CFG_ANGELINA.atkInterval;
    p.lift = 0;
    p.anim = { act: 'begin', t: 0, rev: false };
  }

  function updateAngelinaLift(p) {
    const A = ANIM_ANGELINA;
    if (p.phase === 'begin') {
      const dur = A.actions.begin.frames / A.fps;
      p.lift = Math.min(1, Math.max(0, p.anim.t / dur)) * CFG_ANGELINA.flyHeight;
    } else if (p.phase === 'skill') {
      p.lift = CFG_ANGELINA.flyHeight;
    } else if (p.phase === 'end') {
      const dur = A.actions.end.frames / A.fps;
      p.lift = (1 - Math.min(1, Math.max(0, p.anim.t / dur))) * CFG_ANGELINA.flyHeight;
    } else {
      p.lift = 0;
    }
  }

  function stepAngelinaAnim(p, info, dt) {
    const A = ANIM_ANGELINA;
    const anim = p.anim;
    const act = anim.act;
    const a = A.actions[act] || A.actions.idle;
    if (anim.rev) {
      anim.t -= dt;
      if (anim.t <= 1e-9) {
        if (act === 'attack') p.anim = { act: 'idle', t: 0, rev: false };
        else p.anim = { act: 'skillIdle', t: 0, rev: false };
      }
      return;
    }
    const dur = a.frames / A.fps;
    const before = anim.t;
    const next = before + dt;
    if (a.hitFrame) {
      const hitIdx = a.hitFrame - 1;
      const f0 = Math.floor(before * A.fps + 1e-6);
      const f1 = Math.floor(next * A.fps + 1e-6);
      if (f0 < hitIdx && f1 >= hitIdx) {
        const ok = resolveAngelinaAttack(p, info, act);
        if (!ok) {
          p.anim = { act, t: hitIdx / A.fps, rev: true };
          return;
        }
      }
    }
    if (act === 'idle' || act === 'skillIdle') {
      p.anim.t = next % dur;
      return;
    }
    if (next >= dur - 1e-9) {
      if (act === 'start' || act === 'attack') {
        p.anim = { act: 'idle', t: 0, rev: false };
      } else if (act === 'begin') {
        p.phase = 'skill';
        p.anim = { act: 'skillIdle', t: 0, rev: false };
      } else if (act === 'skillAttack') {
        if (p.ammo <= 0) {
          p.phase = 'end';
          p.atkT = CFG_ANGELINA.atkInterval;
          p.lift = CFG_ANGELINA.flyHeight;
          p.anim = { act: 'end', t: 0, rev: false };
        } else {
          p.anim = { act: 'skillIdle', t: 0, rev: false };
        }
      } else if (act === 'end') {
        p.phase = 'charge';
        p.airborne = false;
        p.lift = 0;
        p.sp = 0;
        p.ammo = 0;
        p.anim = { act: 'idle', t: 0, rev: false };
      }
    } else {
      p.anim.t = next;
    }
  }

  function stepAngelina(p, info, dt) {
    if (p.phase === 'charge') {
      p.sp = Math.min(CFG_ANGELINA.spMax, p.sp + CFG_ANGELINA.spRegen * dt);
      if (p.sp >= CFG_ANGELINA.spMax - 1e-9) {
        p.sp = CFG_ANGELINA.spMax;
        startAngelinaSkill(p);
        return;
      }
    }
    p.atkT = Math.max(0, p.atkT - dt);
    stepAngelinaAnim(p, info, dt);
    updateAngelinaLift(p);
    if (p.phase === 'charge') {
      if (p.anim.act === 'idle' && p.atkT <= 1e-9 && groundTarget(p)) {
        p.atkT = CFG_ANGELINA.atkInterval;
        p.anim = { act: 'attack', t: 0, rev: false };
      }
    } else if (p.phase === 'skill') {
      if (p.anim.act === 'skillIdle' && p.atkT <= 1e-9 && p.ammo > 0 && skillTargets(p).length > 0) {
        p.atkT = CFG_ANGELINA.atkInterval;
        p.anim = { act: 'skillAttack', t: 0, rev: false };
      }
    }
  }

  function initAngelina(p) {
    p.sp = CFG_ANGELINA.spStart;
    p.ammo = 0;
    p.phase = 'charge';
    p.airborne = false;
    p.lift = 0;
    p.atkT = 0;
    p.anim = { act: 'start', t: 0, rev: false };
  }

  const ANGELINA_ACTS = ['start', 'idle', 'attack', 'begin', 'skillIdle', 'skillAttack', 'end'];

  function validAngelinaPlant(p) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
    if (typeof p.sp !== 'number' || !Number.isFinite(p.sp) || p.sp < 0 || p.sp > CFG_ANGELINA.spMax) return false;
    if (!Number.isInteger(p.ammo) || p.ammo < 0 || p.ammo > CFG_ANGELINA.ammoMax) return false;
    if (p.phase !== 'charge' && p.phase !== 'begin' && p.phase !== 'skill' && p.phase !== 'end') return false;
    if (typeof p.airborne !== 'boolean' || p.airborne !== (p.phase !== 'charge')) return false;
    if (typeof p.lift !== 'number' || !Number.isFinite(p.lift) || p.lift < 0 || p.lift > CFG_ANGELINA.flyHeight) return false;
    if (typeof p.atkT !== 'number' || !Number.isFinite(p.atkT) || p.atkT < 0 || p.atkT > CFG_ANGELINA.atkInterval + 1e-6) return false;
    const anim = p.anim;
    if (!anim || typeof anim !== 'object' || Array.isArray(anim)) return false;
    if (!ANGELINA_ACTS.includes(anim.act)) return false;
    if (typeof anim.t !== 'number' || !Number.isFinite(anim.t) || anim.t < 0) return false;
    if (typeof anim.rev !== 'boolean') return false;
    const a = ANIM_ANGELINA.actions[anim.act];
    if (anim.t > a.frames / ANIM_ANGELINA.fps + 1e-6) return false;
    if (anim.rev && anim.act !== 'attack' && anim.act !== 'skillAttack') return false;
    if (p.phase === 'charge') {
      if (p.ammo !== 0 || p.lift !== 0) return false;
      if (anim.act !== 'start' && anim.act !== 'idle' && anim.act !== 'attack') return false;
    } else if (p.phase === 'begin') {
      if (p.sp !== CFG_ANGELINA.spMax || p.ammo !== CFG_ANGELINA.ammoMax) return false;
      if (anim.act !== 'begin') return false;
    } else if (p.phase === 'skill') {
      if (p.sp !== CFG_ANGELINA.spMax || p.lift !== CFG_ANGELINA.flyHeight) return false;
      if (anim.act !== 'skillIdle' && anim.act !== 'skillAttack') return false;
    } else if (p.phase === 'end') {
      if (p.sp !== CFG_ANGELINA.spMax || p.ammo !== 0) return false;
      if (anim.act !== 'end') return false;
    }
    return true;
  }

  function validAngBullet(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return false;
    if (!Number.isInteger(b.row) || b.row < 0 || b.row >= CFG.rows) return false;
    if (!Number.isInteger(b.targetUid)) return false;
    for (const k of ['x', 'y', 'lastX', 'lastY', 'main', 'extra']) {
      if (typeof b[k] !== 'number' || !Number.isFinite(b[k])) return false;
    }
    if (b.main < 0 || b.extra < 0) return false;
    if (typeof b.air !== 'boolean') return false;
    return true;
  }

  INFO.cards.angelina = {
    id: 202,
    name: '予愿安洁莉娜',
    desc: '罗德岛术师干员、信使安洁莉娜。',
    hp: 2685,
    atk: 836,
    cd: 'very slow',
    costmilk: 275,
    immune: false,
    ash: false,
    flip: false,
    deckExclude: true,
    dlc: DLC_ID,
    cardImg: 'dlc/Arknights/images/cards/card_Angelina_the_Mellow_Wish.png',
    ptnImg: 'dlc/Arknights/images/partners/ptn_Angelina_the_Mellow_Wish.png',
    scale: 1.00,
    mech: {
      init: initAngelina,
      step: stepAngelina,
      draw: drawAngelina,
      drawOverlay(p) {
        drawAngelinaBars(p);
        drawAngelinaRangeDebug(p);
      },
      center: angelinaCenter,
      skillRangeCells: angelinaSkillRangeCells,
    },
  };

  INFO.tracklist.test4 = {
    name: '测试场景4',
    id: null,
    test: true,
    hintEvents: false,
    bg: 'images/backgrounds/test.png',
    bgm: 'sounds/bgm/Ultimate Battle.mp3',
    bgmLoop: { at: 112, to: 8 },
    startMilk: 325,
    waves: 20,
    firstGap: 18000,
    firstReward: null,
    spawnMul: 10,
    spawnTable: ['chunipenguin', 'chunipenguin_prs', 'chunipenguin_ftr'],
    showMonsters: true,
    conveyor: false,
    cardSlots: 2,
    deckSelect: false,
    cardMax: null,
    deckForce: ['talulah', 'angelina'],
    dlc: DLC_ID,
  };

  const assets = [];
  for (const k of Object.keys(ANIM_TALULAH.actions)) {
    const a = ANIM_TALULAH.actions[k];
    for (let i = 0; i < a.frames; i++) {
      const n = a.prefix + '_' + String(i).padStart(a.pad, '0');
      assets.push({ name: 'tl_' + n, src: ANIM_TALULAH.dir + n + '.png' });
    }
  }
  assets.push({ name: 'talulah_ember', src: CFG_TALULAH.emberImg });
  for (const k of Object.keys(ANIM_ANGELINA.actions)) {
    const a = ANIM_ANGELINA.actions[k];
    for (let i = 0; i < a.frames; i++) {
      const n = a.prefix + '_' + String(i).padStart(a.pad, '0');
      assets.push({ name: 'ag_' + n, src: ANIM_ANGELINA.dir + n + '.png' });
    }
  }
  assets.push({ name: 'ag_break', src: 'dlc/Arknights/images/others/break.png' });
  DLC_HOOKS.assets.push(...assets);

  DLC_HOOKS.stateInit.push(run => { run.embers = []; run.angBullets = []; });
  DLC_HOOKS.stateReset.push(run => { run.embers = []; run.angBullets = []; });

  DLC_HOOKS.plantBlocks.push(p => {
    if (!p || !CARDS[p.card]) return true;
    if (isAngelinaCard(CARDS[p.card]) && p.airborne) return false;
    return true;
  });

  DLC_HOOKS.monsterInit.push(m => {
    m.elem = makeElement();
    const mi = INFO.monsters[m.type];
    if (mi && mi.armor2) m.elem2 = makeElement();
    else delete m.elem2;
  });

  DLC_HOOKS.damageMul.push((m, part) => {
    if (part === 'body') return elementVulnMul(m.elem);
    if (part === 'armor2') return m.a2hp ? elementVulnMul(m.elem2) : 1;
    return 1;
  });

  DLC_HOOKS.damageDone.push((m, part, damage, source) => {
    if (m.hp <= 0) {
      resetElementBurst(m.elem);
      if (m.elem2) resetElementBurst(m.elem2);
    } else if (m.elem2 && !(m.a2hp > 0)) {
      resetElementBurst(m.elem2);
    }
    if (source !== TALULAH_SRC) return;
    if (part !== 'body' && part !== 'armor2') return;
    applyTalulahElement(m, part, damage);
  });

  DLC_HOOKS.saveOut.push((rec, run) => {
    const embers = Array.isArray(run.embers) ? run.embers : [];
    rec.embers = embers.map(e => {
      const out = {};
      for (const k of Object.keys(e)) out[k] = k === 'wave' ? { hits: [...e.wave.hits] } : e[k];
      return out;
    });
    const angBullets = Array.isArray(run.angBullets) ? run.angBullets : [];
    rec.angBullets = angBullets.map(b => Object.assign({}, b));
    const hasElem = (Array.isArray(run.monsters) && run.monsters.some(m => m && (m.elem || m.elem2))) ||
      (Array.isArray(run.spawnQueue) && run.spawnQueue.some(m => m && (m.elem || m.elem2)));
    if (hasElem || embers.length > 0 || angBullets.length > 0) {
      if (typeof addSaveDlc === 'function') addSaveDlc(rec, DLC_ID);
      else {
        if (!Array.isArray(rec.dlcs)) rec.dlcs = [];
        if (!rec.dlcs.includes(DLC_ID)) rec.dlcs.push(DLC_ID);
      }
    }
  });

  DLC_HOOKS.saveCheck.push(raw => {
    if (raw.embers !== undefined && (!Array.isArray(raw.embers) ||
      !raw.embers.every(e => e && typeof e.row === 'number' && typeof e.x === 'number' && typeof e.dmg === 'number'))) return false;
    const validMon = m => {
      if (!m || typeof m !== 'object') return false;
      const mi = m.type && INFO.monsters[m.type];
      if (!mi) return false;
      if (!validElement(m.elem)) return false;
      if (mi.armor2) return validElement(m.elem2);
      return true;
    };
    if (!Array.isArray(raw.monsters) || !raw.monsters.every(validMon)) return false;
    if (raw.spawnQueue !== undefined) {
      if (!Array.isArray(raw.spawnQueue) || !raw.spawnQueue.every(validMon)) return false;
    }
    if (Array.isArray(raw.plants)) {
      for (const p of raw.plants) {
        if (!p || typeof p !== 'object') return false;
        if (isAngelinaCard(CARDS[p.card]) && !validAngelinaPlant(p)) return false;
      }
    }
    const hasAng = (Array.isArray(raw.deck) && raw.deck.some(ci => ci !== null && isAngelinaCard(CARDS[ci]))) ||
      (Array.isArray(raw.plants) && raw.plants.some(p => p && isAngelinaCard(CARDS[p.card])));
    const isArk = Array.isArray(raw.dlcs) && raw.dlcs.includes(DLC_ID);
    if (raw.angBullets !== undefined || hasAng || isArk) {
      if (!Array.isArray(raw.angBullets) || !raw.angBullets.every(validAngBullet)) return false;
    }
    return true;
  });

  DLC_HOOKS.saveIn.push((raw, run) => {
    if (Array.isArray(raw.embers)) run.embers = raw.embers.map(e => Object.assign({}, e, { wave: { hits: new Set(e.wave && Array.isArray(e.wave.hits) ? e.wave.hits : []) } }));
    if (Array.isArray(raw.angBullets)) run.angBullets = raw.angBullets.map(b => Object.assign({}, b));
    else if (!Array.isArray(run.angBullets)) run.angBullets = [];
  });

  DLC_HOOKS.worldStep.push((state, dt) => {
    const esk = INFO.cards.talulah.skill;
    for (const e of state.embers) e.x += CFG.grid.cw * esk.speed * dt;
    for (let i = state.embers.length - 1; i >= 0; i--) {
      const e = state.embers[i];
      let direct = null;
      for (const m of state.monsters) if (armor2Hit(m, e)) { direct = m; break; }
      if (direct) {
        const dmg = e.wave.hits.has(direct.uid) ? e.dmg * esk.chip : e.dmg;
        e.wave.hits.add(direct.uid);
        hurtArmor2(direct, dmg, TALULAH_SRC);
        state.embers.splice(i, 1);
        continue;
      }
      let trig = false;
      for (const m of state.monsters) if (bodyHit(m, e)) { trig = true; break; }
      if (trig) {
        for (const m of state.monsters) {
          if (Math.abs(m.x - e.x) <= CFG.grid.cw * esk.radius && Math.abs(m.row - e.row) <= 1) {
            const dmg = e.wave.hits.has(m.uid) ? e.dmg * esk.chip : e.dmg;
            e.wave.hits.add(m.uid);
            hurtArea(m, dmg, false, TALULAH_SRC);
          }
        }
        state.embers.splice(i, 1);
        continue;
      }
      if (e.x > CFG.W + 60) state.embers.splice(i, 1);
    }
  });

  DLC_HOOKS.worldStep.push((state, dt) => {
    for (const m of state.monsters) {
      if (m.hp <= 0) continue;
      stepElement(m.elem, dt);
      if (m.elem2 && m.a2hp > 0) stepElement(m.elem2, dt);
    }
  });

  DLC_HOOKS.worldDraw.push(state => {
    const es = CFG_TALULAH.emberSize;
    for (const e of state.embers) {
      const img = imgs.talulah_ember;
      const w = es * img.width / img.height;
      const cy = cellCenter(e.row, 0).y;
      ctx.drawImage(img, e.x - w / 2, cy - es / 2, w, es);
    }
  });

  DLC_HOOKS.worldStep.push((state, dt) => {
    stepAngelinaBullets(state, dt);
  });

  DLC_HOOKS.worldDraw.push(state => {
    drawAngelinaBullets(state);
  });
})();
