let noticeEl = null;
let noticeStage = null;
let noticeResizeHandler = null;
let noticeObserver = null;

function noticeOverlayOpen() {
  return noticeEl !== null;
}

function sortedNotices() {
  if (typeof NOTICES === 'undefined') return [];
  return NOTICES.slice().sort((a, b) => a.order - b.order);
}

let noticeMathRegistered = false;

function findNoticeMathStart(src) {
  for (let i = 0; i < src.length; i++) {
    if (src[i] !== '$') continue;
    let backslashes = 0;
    for (let j = i - 1; j >= 0 && src[j] === '\\'; j--) backslashes++;
    if (backslashes % 2 === 0) return i;
  }
  return undefined;
}

function ensureNoticeMath() {
  if (noticeMathRegistered) return;
  if (typeof marked === 'undefined' || typeof katex === 'undefined') return;
  noticeMathRegistered = true;
  marked.use({
    extensions: [
      {
        name: 'noticeBlockMath',
        level: 'block',
        tokenizer(src) {
          const m = /^ {0,3}\$\$((?:\\[\s\S]|[^\\$])+?)\$\$[ \t]*(?:\n+|$)/.exec(src);
          if (!m) return;
          return { type: 'noticeBlockMath', raw: m[0], text: m[1] };
        },
        renderer(token) {
          return katex.renderToString(token.text, { displayMode: true, throwOnError: false, strict: 'ignore' });
        },
      },
      {
        name: 'noticeInlineMath',
        level: 'inline',
        start(src) {
          return findNoticeMathStart(src);
        },
        tokenizer(src) {
          let m = /^\$\$((?:\\[\s\S]|[^\\$])+?)\$\$/.exec(src);
          if (m) return { type: 'noticeInlineMath', raw: m[0], text: m[1], displayMode: true };
          m = /^\$(?!\$)((?:\\[\s\S]|[^\\$\n])+?)\$(?!\$)/.exec(src);
          if (m) return { type: 'noticeInlineMath', raw: m[0], text: m[1], displayMode: false };
        },
        renderer(token) {
          return katex.renderToString(token.text, { displayMode: !!token.displayMode, throwOnError: false, strict: 'ignore' });
        },
      },
    ],
  });
}

function syncNoticeOverlay() {
  if (!noticeEl || !noticeStage) return;
  const r = canvas.getBoundingClientRect();
  noticeEl.style.left = r.left + 'px';
  noticeEl.style.top = r.top + 'px';
  noticeEl.style.width = r.width + 'px';
  noticeEl.style.height = r.height + 'px';
  const scale = r.width > 0 ? r.width / CFG.W : 1;
  noticeStage.style.transform = 'scale(' + scale + ')';
}

function closeNotice() {
  if (!noticeEl) return;
  if (noticeResizeHandler) window.removeEventListener('resize', noticeResizeHandler);
  if (noticeObserver) noticeObserver.disconnect();
  noticeResizeHandler = null;
  noticeObserver = null;
  if (noticeEl.parentNode) noticeEl.parentNode.removeChild(noticeEl);
  else if (noticeEl.remove) noticeEl.remove();
  noticeEl = null;
  noticeStage = null;
  canvas.style.cursor = 'default';
}

function openNotice() {
  if (noticeEl) return;
  if (typeof menuSettingsOpen !== 'undefined' && menuSettingsOpen) return;
  if (state.scene !== 'menu') return;

  const root = document.createElement('div');
  root.className = 'notice-overlay';
  root.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:20;overflow:hidden;background:rgba(0,0,0,0.5);pointer-events:auto;';

  const style = document.createElement('style');
  style.textContent = `
.notice-stage { font-family: sans-serif; color: #fff; }
.notice-panel { box-sizing: border-box; background: rgba(70,50,25,0.95); border: 1px solid rgba(255,255,255,0.35); border-radius: 24px; }
.notice-back { position: absolute; box-sizing: border-box; background: rgba(70,50,25,0.65); border: 1px solid rgba(255,255,255,0.35); border-radius: 16px; color: #fff; font: bold 38px sans-serif; cursor: pointer; padding: 0; }
.notice-list { position: absolute; box-sizing: border-box; background: rgba(0,0,0,0.25); border-radius: 16px; padding: 16px; overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; gap: 10px; }
.notice-item { flex: 0 0 auto; width: 100%; box-sizing: border-box; padding: 18px 20px; border-radius: 14px; border: 2px solid transparent; background: rgba(255,255,255,0.08); color: #fff; font: bold 30px/1.35 sans-serif; text-align: left; white-space: normal; overflow-wrap: anywhere; word-break: break-word; overflow: hidden; cursor: pointer; }
.notice-item.selected { background: rgba(255,225,77,0.25); border-color: #ffe14d; }
.notice-body { position: absolute; box-sizing: border-box; background: rgba(0,0,0,0.18); border-radius: 16px; padding: 32px 36px; overflow-y: auto; overflow-x: hidden; color: #fff; font: 28px/1.6 sans-serif; word-break: break-word; overflow-wrap: anywhere; }
.notice-body > :first-child { margin-top: 0; }
.notice-body > :last-child { margin-bottom: 0; }
.notice-body h1 { font-size: 54px; line-height: 1.25; margin: 0.55em 0 0.4em; }
.notice-body h2 { font-size: 44px; line-height: 1.3; margin: 0.55em 0 0.4em; }
.notice-body h3 { font-size: 36px; line-height: 1.35; margin: 0.55em 0 0.4em; }
.notice-body h4, .notice-body h5, .notice-body h6 { font-size: 30px; line-height: 1.4; margin: 0.55em 0 0.4em; }
.notice-body p { margin: 0.7em 0; }
.notice-body a { color: #ffe14d; text-decoration: underline; }
.notice-body strong { font-weight: bold; }
.notice-body em { font-style: italic; }
.notice-body del { opacity: 0.85; }
.notice-body code { background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 6px; font-family: monospace; font-size: 0.9em; }
.notice-body pre { background: rgba(0,0,0,0.35); padding: 18px 20px; border-radius: 12px; overflow-x: auto; white-space: pre; margin: 0.7em 0; }
.notice-body pre code { background: transparent; padding: 0; }
.notice-body ul, .notice-body ol { padding-left: 1.7em; margin: 0.6em 0; }
.notice-body li { margin: 0.25em 0; }
.notice-body li input[type="checkbox"] { margin-right: 8px; }
.notice-body blockquote { margin: 0.7em 0; padding: 8px 20px; border-left: 6px solid rgba(255,225,77,0.65); background: rgba(0,0,0,0.18); }
.notice-body table { border-collapse: collapse; max-width: 100%; margin: 0.8em 0; }
.notice-body th, .notice-body td { border: 2px solid rgba(255,255,255,0.35); padding: 8px 14px; text-align: left; }
.notice-body th { background: rgba(0,0,0,0.25); }
.notice-body hr { border: 0; border-top: 2px solid rgba(255,255,255,0.35); margin: 1em 0; }
.notice-body img { max-width: 100%; height: auto; display: block; margin: 0.7em 0; }
.notice-empty { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; font-size: 40px; color: #fff; }
`;
  root.appendChild(style);

  const stage = document.createElement('div');
  stage.className = 'notice-stage';
  stage.style.cssText = 'position:absolute;left:0;top:0;width:' + CFG.W + 'px;height:' + CFG.H + 'px;transform-origin:0 0;';
  root.appendChild(stage);

  const pw = 1680, ph = 960;
  const panel = document.createElement('div');
  panel.className = 'notice-panel';
  panel.style.cssText = 'position:absolute;left:' + ((CFG.W - pw) / 2) + 'px;top:' + ((CFG.H - ph) / 2) + 'px;width:' + pw + 'px;height:' + ph + 'px;';
  stage.appendChild(panel);

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'notice-back';
  back.textContent = '返回';
  back.style.cssText = 'right:32px;top:28px;width:160px;height:64px;';
  back.addEventListener('click', e => {
    if (e && e.stopPropagation) e.stopPropagation();
    closeNotice();
  });
  panel.appendChild(back);

  const list = document.createElement('div');
  list.className = 'notice-list';
  list.style.cssText = 'left:32px;top:120px;bottom:32px;width:400px;';
  panel.appendChild(list);

  const content = document.createElement('div');
  content.className = 'notice-body';
  content.style.cssText = 'left:460px;right:32px;top:120px;bottom:32px;';
  panel.appendChild(content);

  const sorted = sortedNotices();
  const items = [];

  function select(index) {
    for (let i = 0; i < items.length; i++) {
      items[i].className = i === index ? 'notice-item selected' : 'notice-item';
    }
    const n = sorted[index];
    ensureNoticeMath();
    content.innerHTML = marked.parse(n.body || '');
    for (const a of content.querySelectorAll('a')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    for (const img of content.querySelectorAll('img')) {
      img.addEventListener('error', () => { img.style.display = 'none'; });
    }
    content.scrollTop = 0;
    content.scrollLeft = 0;
  }

  if (sorted.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'notice-empty';
    empty.textContent = '暂无公告';
    content.appendChild(empty);
  } else {
    for (let i = 0; i < sorted.length; i++) {
      const item = document.createElement('div');
      item.className = 'notice-item';
      item.textContent = sorted[i].title;
      item.addEventListener('click', e => {
        if (e && e.stopPropagation) e.stopPropagation();
        select(i);
      });
      list.appendChild(item);
      items.push(item);
    }
    select(0);
  }

  for (const type of ['mousedown', 'mousemove', 'mouseup', 'click', 'contextmenu']) {
    root.addEventListener(type, e => {
      if (e && e.stopPropagation) e.stopPropagation();
    });
  }

  noticeEl = root;
  noticeStage = stage;
  document.body.appendChild(root);
  syncNoticeOverlay();
  noticeResizeHandler = () => syncNoticeOverlay();
  window.addEventListener('resize', noticeResizeHandler);
  if (typeof ResizeObserver !== 'undefined') {
    noticeObserver = new ResizeObserver(() => syncNoticeOverlay());
    noticeObserver.observe(canvas);
  }
}
