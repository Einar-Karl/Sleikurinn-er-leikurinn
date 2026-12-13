/* Word Scramble — put the mixed-up letters back in order */
Game.start = function (ui) {
  const { el, shuffle, getLang, msg } = SEL; ui.rules('');
  ui.css(`.sc{display:flex;flex-direction:column;align-items:center;gap:18px;user-select:none;-webkit-user-select:none}
  .sc-theme{font-size:1.15rem;font-weight:700;opacity:.85}
  .sc-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;min-height:64px}
  .sc-t{width:min(13vw,60px);height:min(13vw,60px);border-radius:10px;display:grid;place-items:center;font:800 min(6.4vw,1.8rem)/1 system-ui,sans-serif;border:2px solid var(--line);background:var(--bg2);color:var(--ink);cursor:pointer;padding:0}
  .sc-slot{border-style:dashed}
  .sc-slot.on{border-style:solid;border-color:var(--accent2)}
  .sc-tile{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border:0;box-shadow:var(--shadow)}
  .sc-tile.used{visibility:hidden}
  .sc-row.ok .sc-slot{background:#2e7d32;border-color:#2e7d32;color:#fff}
  .sc-row.bad{animation:scS .35s}@keyframes scS{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
  .sc-bar{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}`);
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  const lang = getLang(), D = SEL_WORDS.get(lang), sp = SEL_WORDS.split, ROUND = 8;
  const IDIOM = { zh: '成语', ja: '四字熟語', ko: '사자성어' }[D.lang];
  const box = el('div', { class: 'sc', 'data-nopop': '' }), themeEl = el('div', { class: 'sc-theme' }), slotsEl = el('div', { class: 'sc-row', dir: D.rtl ? 'rtl' : 'ltr' }), tilesEl = el('div', { class: 'sc-row', dir: D.rtl ? 'rtl' : 'ltr' });
  const hintBtn = el('button', { class: 'btn', text: msg('💡 Hint'), onclick: () => hint() }), skipBtn = el('button', { class: 'btn', text: msg('Skip'), onclick: () => skip() });
  box.append(themeEl, slotsEl, tilesEl, el('div', { class: 'sc-bar' }, hintBtn, skipBtn)); ui.root.append(box);
  let list, idx, word, L, tiles, slots, score, solved, hintsUsed, busy, over;
  function pool(lv) {
    const max = { easy: 5, medium: 7, hard: 99 }[lv], min = D.kb ? 4 : 3;
    if (IDIOM) return D.guess.map(w => ({ w, th: IDIOM }));
    return D.themes.flatMap(t => t.words.map(w => ({ w, th: t.name }))).filter(x => { const n = sp(x.w).length; return n >= min && n <= max; });
  }
  function newGame() {
    const lv = ui.opt('lv') || 'easy'; list = shuffle(pool(lv)).slice(0, ROUND); idx = 0; score = 0; solved = 0; over = false; ui.live = false;
    next(); ui.status('Tap the letters in the right order to spell the word.');
  }
  function next() {
    busy = false; hintsUsed = 0; const it = list[idx]; word = it.w; L = sp(word);
    let order; do { order = shuffle(L.map((_, i) => i)); } while (L.length > 1 && order.every((v, i) => L[v] === L[i]));
    tiles = order.map(i => ({ ch: L[i], used: false })); slots = L.map(() => null);
    themeEl.textContent = '📚 ' + it.th; draw(); show();
  }
  function draw() {
    slotsEl.className = 'sc-row'; slotsEl.innerHTML = ''; tilesEl.innerHTML = '';
    slots.forEach((t, i) => slotsEl.append(el('button', { class: 'sc-t sc-slot' + (t != null ? ' on' : ''), text: t != null ? tiles[t].ch : '', 'aria-label': 'Slot ' + (i + 1), onclick: () => unplace(i) })));
    tiles.forEach((t, i) => tilesEl.append(el('button', { class: 'sc-t sc-tile' + (t.used ? ' used' : ''), text: t.ch, onclick: () => place(i) })));
  }
  const show = () => ui.showScore([['Word', Math.min(idx + 1, list.length) + '/' + list.length], ['Score', score]]);
  function place(i) {
    if (busy || over || tiles[i].used) return; const s = slots.indexOf(null); if (s < 0) return;
    slots[s] = i; tiles[i].used = true; ui.markLive(); draw(); if (!slots.includes(null)) check();
  }
  function unplace(s) { if (busy || over || slots[s] == null || slots[s].locked) return; if (typeof slots[s] === 'number') { tiles[slots[s]].used = false; slots[s] = null; draw(); } }
  function check() {
    const got = slots.map(t => tiles[t].ch).join('');
    if (got === L.join('')) {
      busy = true; const pts = Math.max(5, L.length * 10 - hintsUsed * 10); score += pts; solved++; show(); slotsEl.classList.add('ok'); ui.toast('✔ +' + pts, 1000);
      setTimeout(advance, window.__fast ? 0 : 900);
    } else { slotsEl.classList.remove('bad'); void slotsEl.offsetWidth; slotsEl.classList.add('bad'); ui.toast('Not quite — try again', 1200); }
  }
  function advance() { idx++; if (idx >= list.length) finish(); else next(); }
  function hint() {
    if (busy || over) return; ui.markLive();
    // clear wrong letters, then put the next correct one in place
    slots.forEach((t, s) => { if (t != null && tiles[t].ch !== L[s]) { tiles[t].used = false; slots[s] = null; } });
    const s = slots.findIndex((t, k) => t == null); if (s < 0) return;
    const t = tiles.findIndex(x => !x.used && x.ch === L[s]); if (t < 0) return;
    // move any later correct-but-misplaced letters back so order stays valid
    slots[s] = t; tiles[t].used = true; hintsUsed++; draw(); if (!slots.includes(null)) check();
  }
  function skip() {
    if (busy || over) return; busy = true; ui.markLive();
    slots = L.map(ch => { const t = tiles.findIndex(x => x.ch === ch && !x.taken); tiles[t].taken = true; return t; }); tiles.forEach(t => { t.used = true; });
    draw(); ui.toast(word, 1400); setTimeout(advance, window.__fast ? 0 : 1300);
  }
  function finish() {
    over = true; const won = solved >= Math.ceil(list.length / 2);
    ui.record(won, { metric: score, label: 'Best score' }); ui.status('Round over');
    const html = `<p>Words solved: <b>${solved}/${list.length}</b> · Score: <b>${score}</b></p>`;
    if (won) ui.win('Well done!', html); else ui.lose('Round over', html);
  }
  window.__sc = { get word() { return word; }, get tiles() { return tiles; }, get idx() { return idx; }, get score() { return score; }, get list() { return list; }, place, hint, skip,
    solve() { L.forEach((ch, s) => { if (slots[s] != null) return; const t = tiles.findIndex(x => !x.used && x.ch === ch); place(t); }); } };
  ui.onNew(newGame); newGame();
};
