function startStory(flow) {
  state.story = { flow, step: -1, stage: 'delay', t: 0, cut: null, line: 0, typed: 0, cool: 0, hint: null, until: null };
  nextStoryStep();
}

function nextStoryStep() {
  const s = state.story;
  s.step++;
  const st = s.flow[s.step];
  if (!st) {
    state.story = null;
    playBgm();
    return;
  }
  s.t = 0;
  s.cool = 0;
  if (st.type === 'delay') {
    s.stage = 'delay';
  } else if (st.type === 'cut') {
    s.stage = 'enter';
    s.cut = st.cut;
    s.line = 0;
    s.typed = 0;
  } else if (st.type === 'wait') {
    s.stage = 'wait';
    s.hint = st.hint;
    s.until = st.until;
  }
}

function updateStory(raw) {
  const s = state.story;
  const c = CFG.cut;
  s.cool = Math.max(0, s.cool - raw);
  s.t += raw;
  if (s.stage === 'delay') {
    if (s.t >= c.startDelay) nextStoryStep();
  } else if (s.stage === 'enter') {
    if (s.t >= c.enterDur) { s.stage = 'lines'; s.t = 0; }
  } else if (s.stage === 'lines') {
    const len = INFO.cutscenes[s.cut].lines[s.line].length;
    s.typed = Math.min(len, s.typed + raw * c.typeSpeed);
  } else if (s.stage === 'exit') {
    if (s.t >= c.exitDur) nextStoryStep();
  } else if (s.stage === 'wait') {
    if (s.until()) {
      state.net = false;
      nextStoryStep();
    }
  }
}

function storyClick() {
  const s = state.story;
  if (s.stage !== 'lines' || s.cool > 0) return;
  s.cool = CFG.cut.clickCd;
  const lines = INFO.cutscenes[s.cut].lines;
  if (s.typed < lines[s.line].length) {
    s.typed = lines[s.line].length;
    return;
  }
  s.line++;
  s.typed = 0;
  if (s.line >= lines.length) {
    s.stage = 'exit';
    s.t = 0;
  }
}

function wrapCutLines(text) {
  const b = CFG.cut.bubble;
  ctx.font = 'bold ' + b.font + 'px sans-serif';
  const maxW = b.maxW - 2 * b.padX;
  const out = [];
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (cur && ctx.measureText(cur + ch).width > maxW) {
      out.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function renderStoryOverlay() {
  const s = state.story;
  const c = CFG.cut;
  if (s.stage === 'delay') return;
  if (s.stage === 'wait') {
    drawHint(s.hint, c.hintY);
    return;
  }
  const img = imgs['cut_' + s.cut];
  const w = c.charH * img.width / img.height;
  let cx = c.charX;
  if (s.stage === 'enter') cx = -w / 2 + (c.charX + w / 2) * smooth(Math.min(1, s.t / c.enterDur));
  else if (s.stage === 'exit') cx = c.charX + (-w / 2 - c.charX) * smooth(Math.min(1, s.t / c.exitDur));
  const left = cx - w / 2;
  const top = c.charBottom - c.charH;
  ctx.drawImage(img, left, top, w, c.charH);
  if (s.stage !== 'lines') return;
  const b = c.bubble;
  const lines = wrapCutLines(INFO.cutscenes[s.cut].lines[s.line]);
  let maxW = 0;
  for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
  const bw = maxW + b.padX * 2;
  const lineH = b.font * b.lineH;
  const bh = lines.length * lineH + b.padY * 2;
  const bx = left + w + b.dx;
  const by = top + b.dy;
  const ty = by + bh * 0.40;
  ctx.fillStyle = b.bg;
  ctx.strokeStyle = b.border;
  ctx.lineWidth = b.borderW;
  ctx.beginPath();
  ctx.moveTo(bx, ty - b.tail / 2);
  ctx.lineTo(bx - b.tail * 1.5, ty);
  ctx.lineTo(bx, ty + b.tail / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  roundRect(bx, by, bw, bh, b.r);
  ctx.fillStyle = b.bg;
  ctx.fill();
  ctx.strokeStyle = b.border;
  ctx.lineWidth = b.borderW;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.font = 'bold ' + b.font + 'px sans-serif';
  ctx.fillStyle = b.color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let shown = Math.floor(s.typed);
  for (let i = 0; i < lines.length && shown > 0; i++) {
    const l = lines[i];
    const n = Math.min(l.length, shown);
    ctx.fillText(l.substring(0, n), bx + b.padX, by + b.padY + lineH * (i + 0.5));
    shown -= l.length;
  }
}
