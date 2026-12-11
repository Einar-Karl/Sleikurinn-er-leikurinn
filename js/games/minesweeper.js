/* Minesweeper */
Game.start = function (ui) {
  const { el, store, fmtTime } = SEL;
  ui.rules(`<p><b>Goal:</b> uncover every square that doesn't hide a mine.</p>
  <ul><li>A number shows how many mines touch that square (including diagonals).</li>
  <li><b>Click</b> to reveal. <b>Right-click</b> or <b>long-press</b> (or use Flag mode) to place a flag 🚩.</li>
  <li>Click a revealed number whose flags are all placed to reveal its other neighbours ("chording").</li>
  <li>Your first click is always safe.</li></ul>`);
  ui.css(`.ms-wrap{overflow-x:auto;padding-bottom:6px;max-width:100%}.ms{display:grid;margin:0 auto;width:max-content;background:#9aa0ad;padding:4px;border-radius:8px;gap:1px;user-select:none;-webkit-user-select:none;touch-action:manipulation}
  .ms b{display:grid;place-items:center;width:var(--s);height:var(--s);font-size:calc(var(--s)*.58);font-weight:800;background:#d6dae3;cursor:pointer;line-height:1;font-family:system-ui,sans-serif;box-shadow:inset 2px 2px 0 #f5f6fa,inset -2px -2px 0 #8b92a3}
  .ms b.o{background:#eceef3;box-shadow:none;cursor:default}.ms b.x{background:#ff8a8a;box-shadow:none}.ms b.bad{background:#ffd0d0;box-shadow:none}
  .ms b.n1{color:#1976d2}.ms b.n2{color:#2e7d32}.ms b.n3{color:#d32f2f}.ms b.n4{color:#283593}.ms b.n5{color:#8e2c1a}.ms b.n6{color:#00838f}.ms b.n7{color:#222}.ms b.n8{color:#777}
  .ms-bar{display:flex;gap:10px;justify-content:center;margin-bottom:8px;flex-wrap:wrap}`);
  const LV = { b: ['Beginner', 9, 9, 10], i: ['Intermediate', 16, 16, 40], e: ['Expert', 30, 16, 99] };
  ui.option('lv', 'Level', [['b', 'Beginner 9×9 (easy)'], ['i', 'Intermediate 16×16 (medium)'], ['e', 'Expert 30×16 (hard)']], 'b', { ladder: ['b', 'i', 'e'] });
  const bar = el('div', { class: 'ms-bar' });
  const flagBtn = el('button', { class: 'btn sm', text: '🚩 Flag mode: off' });
  bar.append(flagBtn);
  const wrap = el('div', { class: 'ms-wrap' }); const bd = el('div', { class: 'ms' }); wrap.append(bd);
  ui.root.append(bar, wrap);
  let R, C, M, cells, mines, placed, over, flags, revealed, started, flagMode = false, lv;
  flagBtn.onclick = () => { flagMode = !flagMode; flagBtn.textContent = '🚩 Flag mode: ' + (flagMode ? 'on' : 'off'); flagBtn.classList.toggle('primary', flagMode); };

  function newGame() {
    lv = ui.opt('lv') || 'b'; [, C, R, M] = LV[lv];
    const avail = Math.max(240, (ui.root.clientWidth || 360) - 20);
    const s = Math.max(24, Math.min(40, Math.floor(avail / C) - 1));
    bd.style.setProperty('--s', s + 'px'); bd.style.gridTemplateColumns = `repeat(${C}, var(--s))`;
    bd.innerHTML = ''; cells = []; over = false; flags = 0; revealed = 0; started = false; placed = false; ui.live = false;
    for (let i = 0; i < R * C; i++) { const b = el('b'); b.dataset.i = i; bd.append(b); cells.push({ mine: false, open: false, flag: false, n: 0, el: b }); }
    ui.resetClock(); ui.status('Reveal squares, flag mines. First click is safe.'); score();
  }
  const best = () => store.get('ms.best.' + lv, null);
  function score() { ui.showScore([['Mines', M - flags], ['Best', best() == null ? '–' : fmtTime(best())]]); }
  const nb = i => { const r = (i / C) | 0, c = i % C, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < R && cc >= 0 && cc < C) out.push(rr * C + cc); } return out; };
  function place(first) {
    const ban = new Set([first, ...nb(first)]); let n = 0;
    while (n < M) { const i = Math.floor(Math.random() * R * C); if (ban.has(i) || cells[i].mine) continue; cells[i].mine = true; n++; }
    cells.forEach((c, i) => { c.n = nb(i).filter(j => cells[j].mine).length; });
    placed = true;
  }
  function open(i) {
    const st = [i];
    while (st.length) {
      const k = st.pop(), c = cells[k]; if (c.open || c.flag) continue;
      c.open = true; revealed++; c.el.classList.add('o');
      if (c.mine) continue;
      if (c.n) { c.el.textContent = c.n; c.el.classList.add('n' + c.n); } else nb(k).forEach(j => { if (!cells[j].open) st.push(j); });
    }
  }
  function lose(hit) {
    over = true; ui.stopClock();
    cells.forEach((c, i) => { if (c.mine && !c.flag) { c.el.classList.add('o'); c.el.textContent = '💣'; } else if (!c.mine && c.flag) { c.el.classList.add('bad'); c.el.textContent = '✖'; } });
    cells[hit].el.classList.add('x'); ui.record(false); ui.status('💥 Boom! You hit a mine.');
  }
  function win() {
    over = true; ui.stopClock(); const t = Math.round(ui.elapsed());
    cells.forEach(c => { if (c.mine && !c.flag) { c.flag = true; c.el.textContent = '🚩'; } }); flags = M; score();
    const b = best(); const newBest = b == null || t < b; if (newBest) store.set('ms.best.' + lv, t);
    ui.record(true); score(); ui.status('🎉 Cleared in ' + fmtTime(t) + (newBest ? ' — new best!' : ''));
    ui.win('Cleared! 🎉', `<p>${LV[lv][0]} cleared in <b>${fmtTime(t)}</b>${newBest ? ' — a new best time!' : ''}.</p>`);
  }
  function check() { if (revealed === R * C - M) win(); }
  function reveal(i) {
    const c = cells[i]; if (over || c.flag) return;
    if (!started) { started = true; ui.markLive(); ui.startClock(); }
    if (!placed) place(i);
    if (c.open) { // chord
      if (!c.n) return; const ns = nb(i); if (ns.filter(j => cells[j].flag).length !== c.n) return;
      for (const j of ns) { if (cells[j].flag || cells[j].open) continue; if (cells[j].mine) { cells[j].open = true; return lose(j); } open(j); }
      return check();
    }
    if (c.mine) { c.open = true; return lose(i); }
    open(i); check();
  }
  function flag(i) {
    const c = cells[i]; if (over || c.open) return;
    c.flag = !c.flag; c.el.textContent = c.flag ? '🚩' : ''; flags += c.flag ? 1 : -1; score();
  }
  let lp = null, lpFired = false;
  bd.addEventListener('contextmenu', e => e.preventDefault());
  bd.addEventListener('pointerdown', e => {
    const b = e.target.closest('b'); if (!b) return; const i = +b.dataset.i; lpFired = false;
    if (e.button === 2) { flag(i); lpFired = true; return; }
    lp = setTimeout(() => { lpFired = true; flag(i); if (navigator.vibrate) navigator.vibrate(15); }, 420);
  });
  const cancelLp = () => { clearTimeout(lp); };
  bd.addEventListener('pointerup', e => {
    cancelLp(); const b = e.target.closest('b'); if (!b || lpFired || e.button === 2) return; const i = +b.dataset.i;
    if (flagMode && !cells[i].open) flag(i); else reveal(i);
  });
  bd.addEventListener('pointerleave', cancelLp); bd.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; });
  window.__T = { get cells() { return cells; }, reveal, flag, get over() { return over; }, get R() { return R; }, get C() { return C; } };
  ui.onNew(newGame); newGame();
};
