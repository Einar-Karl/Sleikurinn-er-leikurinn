/* Mahjong Solitaire (Turtle) */
Game.start = function (ui) {
  const { el, shuffle, sleep, fmtTime, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> remove all 144 tiles by matching free pairs.</p>
  <ul><li>A tile is <b>free</b> when nothing lies on top of it and its left <i>or</i> right side is open.</li>
  <li>Tap two free tiles with the same face. Any two flowers (花) match, and any two seasons (季) match.</li>
  <li><b>Hint</b> shows a matching pair. <b>Shuffle</b> rearranges the tiles that are left (always solvable). Undo has no limit.</li>
  <li>Dimmed tiles are blocked. You can turn this help off in the options.</li></ul>`);
  ui.option('help', 'Dim blocked tiles', [['1', 'On'], ['0', 'Off']], '1');
  ui.css(MJ.CSS + `.mjb{position:relative;margin:6px auto 0;user-select:none;-webkit-user-select:none}
  .mjbar{display:flex;gap:10px;justify-content:center;margin:12px 0;flex-wrap:wrap}`);
  // ---- layout: [x, y, layer] in tile units ----
  const POS = [];
  const row = (y, x0, x1) => { for (let x = x0; x <= x1; x++) POS.push([x, y, 0]); };
  row(0, 1, 12); row(1, 3, 10); row(2, 2, 11); row(3, 1, 12); row(4, 1, 12); row(5, 2, 11); row(6, 3, 10); row(7, 1, 12);
  POS.push([0, 3.5, 0], [13, 3.5, 0], [14, 3.5, 0]);
  for (let y = 1; y <= 6; y++) for (let x = 4; x <= 9; x++) POS.push([x, y, 1]);
  for (let y = 2; y <= 5; y++) for (let x = 5; x <= 8; x++) POS.push([x, y, 2]);
  for (let y = 3; y <= 4; y++) for (let x = 6; x <= 7; x++) POS.push([x, y, 3]);
  POS.push([6.5, 3.5, 4]);
  const N = POS.length; // 144
  const KEYS = []; FACES_INIT();
  function FACES_INIT() { MJ.FACES.forEach(f => { for (let i = 0; i < 4; i++) KEYS.push(f.k); }); }
  // 34 real faces *4 = 136, +4 flowers +4 seasons
  KEYS.length = 0; MJ.FACES.forEach(f => { for (let i = 0; i < 4; i++) KEYS.push({ k: f.k, v: i }); });
  for (let i = 0; i < 4; i++) KEYS.push({ k: 'F', v: i }, { k: 'S', v: i });
  const bd = el('div', { class: 'mjb' }); ui.root.append(bd);
  const bar = el('div', { class: 'mjbar' }); ui.root.append(bar);
  const hintBtn = el('button', { class: 'btn', text: '💡 Hint', onclick: () => hint() });
  const shufBtn = el('button', { class: 'btn', text: '🔀 Shuffle', onclick: () => reshuffle(true) });
  bar.append(hintBtn, shufBtn);
  let tiles, sel, hist, left, tw, g = 0, hintsUsed = 0, hintT;
  const ovl = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  function covered(t) { return tiles.some(o => !o.gone && o.z === t.z + 1 && ovl(o, t)); }
  function sideBlocked(t, dir) { return tiles.some(o => !o.gone && o.z === t.z && o !== t && Math.abs(o.y - t.y) < 1 && (dir < 0 ? (o.x < t.x && t.x - o.x <= 1) : (o.x > t.x && o.x - t.x <= 1))); }
  const isFree = t => !t.gone && !covered(t) && (!sideBlocked(t, -1) || !sideBlocked(t, 1));
  const match = (a, b) => a !== b && a.k === b.k;
  const freeTiles = () => tiles.filter(isFree);
  function pairs() { const f = freeTiles(), out = []; for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (match(f[i], f[j])) out.push([f[i], f[j]]); return out; }
  // assign faces so the deal is solvable: remove random free pairs in reverse
  function assign(ts) {
    const pool = shuffle(KEYS.slice(0, 0).concat(KEYS.map(k => ({ ...k })))); // faces to hand out in pairs (same key)
    const byKey = {}; pool.forEach(f => { (byKey[f.k] = byKey[f.k] || []).push(f); });
    const pairList = []; Object.values(byKey).forEach(a => { shuffle(a); for (let i = 0; i + 1 < a.length; i += 2) pairList.push([a[i], a[i + 1]]); });
    shuffle(pairList);
    const work = ts.map(t => ({ ...t, gone: false })); // temp copies for freedom analysis
    const saved = tiles; tiles = work; let ok = true;
    for (const [fa, fb] of pairList) {
      const fr = work.filter(isFree);
      if (fr.length < 2) { ok = false; break; }
      const a = fr[rand(fr.length)]; let b; do { b = fr[rand(fr.length)]; } while (b === a);
      a.k = fa.k; a.v = fa.v; b.k = fb.k; b.v = fb.v; a.gone = b.gone = true;
    }
    tiles = saved;
    if (!ok) return false;
    ts.forEach((t, i) => { t.k = work[i].k; t.v = work[i].v; }); return true;
  }
  const fit = () => { const W = Math.min(ui.root.clientWidth || 800, 1000); tw = Math.max(18, Math.min(Math.floor((W - 20) / 15.6), Math.floor((window.innerHeight - 250) / 10.4))); return tw; };
  function layout() {
    fit(); const th = tw * 1.3;
    bd.style.width = (15.2 * tw) + 'px'; bd.style.height = (8 * th + 12) + 'px'; bd.style.setProperty('--tw', tw + 'px');
    tiles.forEach(t => { const e = t.el; e.style.width = tw + 'px'; e.style.height = th + 'px'; e.style.left = (t.x * tw + t.z * 3) + 'px'; e.style.top = (t.y * th - t.z * 3 + 4) + 'px'; e.style.zIndex = t.z * 10 + 1 + Math.round(t.y); });
  }
  function paint() {
    const help = ui.opt('help') !== '0';
    tiles.forEach(t => { t.el.classList.toggle('gone', t.gone); t.el.classList.toggle('sel', t === sel); t.el.classList.toggle('blocked', help && !t.gone && !isFree(t)); });
    ui.showScore([['Tiles', left], ['Pairs', pairs().length]]); ui.undoEnabled(hist.length > 0);
  }
  function newGame() {
    g++; clearTimeout(hintT); ui.live = false; ui.resetClock(); sel = null; hist = []; hintsUsed = 0; left = N;
    const base = POS.map(([x, y, z]) => ({ x, y, z, gone: false }));
    let tries = 0; while (!assign(base) && ++tries < 50) { /* retry */ }
    bd.innerHTML = '';
    tiles = base.map((t, i) => { t.i = i; t.el = el('div', { class: 'mjt', role: 'button', html: MJ.tileHTML(t.k, t.v), onclick: () => tap(t) }); t.el.dataset.k = t.k; bd.append(t.el); return t; });
    layout(); paint(); ui.status('Match two free tiles with the same face.');
  }
  function tap(t) {
    if (t.gone || left === 0) return; ui.markLive(); ui.startClock();
    document.querySelectorAll('.mjt.hint').forEach(e => e.classList.remove('hint'));
    if (!isFree(t)) { ui.toast('That tile is blocked', 900); return; }
    if (sel === t) { sel = null; paint(); return; }
    if (!sel) { sel = t; paint(); return; }
    if (match(sel, t)) remove(sel, t); else { sel = t; paint(); }
  }
  function remove(a, b) {
    a.gone = b.gone = true; left -= 2; hist.push([a, b]); sel = null; paint();
    if (left === 0) return finish();
    if (!pairs().length) { ui.status('No moves left — use <b>Shuffle</b> or Undo.'); ui.toast('No more moves — try Shuffle', 2200); } else ui.status('Good! ' + left + ' tiles to go.');
  }
  function undo() { const p = hist.pop(); if (!p) return; p.forEach(t => { t.gone = false; }); left += 2; sel = null; paint(); ui.status('Undone.'); }
  function hint() { const p = pairs(); if (!p.length) { ui.toast('No pairs — try Shuffle', 1500); return; } hintsUsed++; const [a, b] = p[rand(p.length)]; a.el.classList.add('hint'); b.el.classList.add('hint'); }
  function reshuffle(manual) {
    if (left <= 2) return; const rem = tiles.filter(t => !t.gone); const keys = rem.map(t => ({ k: t.k, v: t.v }));
    // re-deal the remaining faces in a solvable way (remove in reverse from the current shape)
    for (let tries = 0; tries < 60; tries++) {
      const pool = shuffle(keys.map(k => ({ ...k }))); const work = rem.map(t => ({ x: t.x, y: t.y, z: t.z, gone: false }));
      const saved = tiles; tiles = work; let ok = true; const byKey = {}; pool.forEach(f => (byKey[f.k] = byKey[f.k] || []).push(f));
      const pl = []; Object.values(byKey).forEach(a => { for (let i = 0; i + 1 < a.length; i += 2) pl.push([a[i], a[i + 1]]); }); shuffle(pl);
      for (const [fa, fb] of pl) { const fr = work.filter(isFree); if (fr.length < 2) { ok = false; break; } const a = fr[rand(fr.length)]; let b; do { b = fr[rand(fr.length)]; } while (b === a); a.k = fa.k; a.v = fa.v; b.k = fb.k; b.v = fb.v; a.gone = b.gone = true; }
      tiles = saved; if (!ok) continue;
      rem.forEach((t, i) => { t.k = work[i].k; t.v = work[i].v; t.el.innerHTML = MJ.tileHTML(t.k, t.v); t.el.dataset.k = t.k; }); break;
    }
    hist = []; sel = null; paint(); if (manual) ui.toast('Tiles shuffled', 1200);
  }
  function finish() {
    ui.stopClock(); const t = Math.round(ui.elapsed()); const best = SEL.store.get('mj.best', null); const nb = best == null || t < best; if (nb) SEL.store.set('mj.best', t);
    ui.record(true, { metric: t, lower: true, label: 'Best time', fmt: 'time' }); ui.status('Cleared! 🎉');
    ui.win('Board cleared! 🀄', `<p>Time <b>${fmtTime(t)}</b>${hintsUsed ? ' · hints used: ' + hintsUsed : ''}.${nb ? ' <b>New best!</b>' : ''}</p>`);
  }
  new ResizeObserver(() => { if (tiles) layout(); }).observe(ui.root);
  ui.setUndo(undo); ui.onNew(() => { if (tiles && ui.live) { /* handled by core */ } newGame(); });
  window.__T = { get tiles() { return tiles; }, isFree, pairs, remove, get left() { return left; }, N, tap, reshuffle };
  newGame();
};
