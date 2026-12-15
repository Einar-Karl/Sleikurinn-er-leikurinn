/* Code Breaker — guess the hidden colour code; black pegs = right colour in the right place, white = right colour in the wrong place */
Game.start = function (ui) {
  const { el, msg, lab } = SEL; ui.rules('');
  ui.css(`.ck{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .ck-rows{display:flex;flex-direction:column;gap:5px;width:min(100%,420px)}
  .ck-row{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:10px;background:var(--bg2);border:1px solid var(--line)}
  .ck-row.cur{outline:3px solid var(--accent)}
  .ck-row .n{width:1.6em;text-align:center;font-weight:700;color:var(--muted)}
  .ck-pegs{display:flex;gap:6px;flex:1}
  .ck-p{width:var(--pz,40px);height:var(--pz,40px);border-radius:50%;border:2px solid rgba(0,0,0,.25);display:grid;place-items:center;font:800 .95rem system-ui;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);background:#e0e0e0;padding:0}
  .ck-p.e{background:transparent;border-style:dashed}
  .ck-fb{display:grid;grid-template-columns:repeat(3,12px);gap:3px;width:42px}
  .ck-fb i{width:12px;height:12px;border-radius:50%;border:1px solid #999;background:transparent}
  .ck-fb i.b{background:#111;border-color:#111}.ck-fb i.w{background:#fff;border-color:#555}
  .ck-pal{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:420px}
  .ck-pal .ck-p{--pz:48px;cursor:pointer}
  .ck-tools{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .ck-secret .ck-p{--pz:36px}`);
  ui.option('lv', 'Difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'easy', { ladder: ['easy', 'medium', 'hard'] });
  // colours carry a number too, so the game works for colour-blind players
  const COLS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#6d4c41', '#00acc1'];
  const CONF = { easy: { len: 4, n: 6, dup: false, tries: 10 }, medium: { len: 4, n: 6, dup: true, tries: 10 }, hard: { len: 5, n: 8, dup: true, tries: 12 } };
  const rowsEl = el('div', { class: 'ck-rows' }), pal = el('div', { class: 'ck-pal' }), secretEl = el('div', { class: 'ck-row ck-secret' });
  const checkBtn = el('button', { class: 'btn primary', onclick: () => submit() }), backBtn = el('button', { class: 'btn', onclick: () => back() });
  ui.root.append(el('div', { class: 'ck' }, secretEl, rowsEl, pal, el('div', { class: 'ck-tools' }, backBtn, checkBtn)));
  let cf, secret, rows, cur, over;
  const peg = (c, extra) => { const b = el('div', { class: 'ck-p' + (c == null ? ' e' : '') + (extra || '') }); if (c != null) { b.style.background = COLS[c]; b.textContent = c + 1; } return b; };
  // feedback: [black, white]
  function score(code, guess) {
    let b = 0; const a = {}, g = {};
    code.forEach((c, i) => { if (c === guess[i]) b++; else { a[c] = (a[c] || 0) + 1; g[guess[i]] = (g[guess[i]] || 0) + 1; } });
    let w = 0; Object.keys(g).forEach(k => { w += Math.min(g[k], a[k] || 0); }); return [b, w];
  }
  function newGame() {
    cf = CONF[ui.opt('lv')] || CONF.easy; const pool = [...Array(cf.n).keys()];
    secret = []; for (let i = 0; i < cf.len; i++) { if (cf.dup) secret.push(Math.floor(Math.random() * cf.n)); else secret.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); }
    rows = []; cur = []; over = false; ui.live = false; ui.resetClock(); draw();
    ui.status(cf.dup ? msg(`Find the ${cf.len}-colour code. Colours may repeat.`) : msg(`Find the ${cf.len}-colour code. Each colour is used once.`));
  }
  function draw() {
    secretEl.innerHTML = ''; secretEl.append(el('span', { class: 'n', text: '🔒' }));
    const sp = el('div', { class: 'ck-pegs' }); secret.forEach(c => sp.append(over ? peg(c) : el('div', { class: 'ck-p', text: '?', style: 'background:#757575' }))); secretEl.append(sp);
    rowsEl.innerHTML = '';
    for (let r = 0; r < cf.tries; r++) {
      const done = rows[r], isCur = r === rows.length && !over, row = el('div', { class: 'ck-row' + (isCur ? ' cur' : '') });
      row.append(el('span', { class: 'n', text: String(r + 1) }));
      const pegs = el('div', { class: 'ck-pegs' }), g = done ? done.g : isCur ? cur : [];
      for (let i = 0; i < cf.len; i++) { const p = peg(g[i] == null ? null : g[i]); if (isCur && g[i] != null) p.onclick = () => { cur.splice(i, 1); draw(); }; pegs.append(p); }
      const fb = el('div', { class: 'ck-fb' }); if (done) { for (let k = 0; k < done.f[0]; k++) fb.append(el('i', { class: 'b' })); for (let k = 0; k < done.f[1]; k++) fb.append(el('i', { class: 'w' })); for (let k = done.f[0] + done.f[1]; k < cf.len; k++) fb.append(el('i')); }
      row.append(pegs, fb); rowsEl.append(row);
    }
    pal.innerHTML = ''; for (let c = 0; c < cf.n; c++) { const p = peg(c); p.setAttribute('role', 'button'); p.onclick = () => add(c); pal.append(p); }
    checkBtn.textContent = '✔ ' + lab('Check'); checkBtn.disabled = over || cur.length !== cf.len; backBtn.textContent = '⌫ ' + lab('Erase'); backBtn.disabled = over || !cur.length;
    ui.showScore([['Guesses', rows.length + '/' + cf.tries]]);
    const c = rowsEl.querySelector('.cur'); if (c && c.scrollIntoView && rows.length > 5) c.scrollIntoView({ block: 'nearest' });
  }
  function add(c) { if (over || cur.length >= cf.len) return; if (!ui.live) { ui.markLive(); ui.startClock(); } cur.push(c); draw(); }
  function back() { if (over || !cur.length) return; cur.pop(); draw(); }
  function submit() {
    if (over || cur.length !== cf.len) return;
    const f = score(secret, cur); rows.push({ g: cur.slice(), f }); cur = [];
    if (f[0] === cf.len) { over = true; ui.stopClock(); draw(); ui.record(true, { metric: rows.length, label: 'Fewest guesses', lower: true }); ui.status('You cracked the code!'); ui.win('You cracked the code! 🎉', `<p>${msg(`Solved in ${rows.length} guesses.`)}</p>`); return; }
    if (rows.length >= cf.tries) { over = true; ui.stopClock(); draw(); ui.record(false); ui.status('Out of guesses.'); ui.lose('Out of guesses', `<p>${msg('The code is shown at the top.')}</p>`); return; }
    draw(); ui.status(msg(`${f[0]} right place, ${f[1]} wrong place.`));
  }
  window.addEventListener('keydown', e => { if (!document.contains(pal)) return; const d = +e.key; if (d >= 1 && d <= cf.n) add(d - 1); else if (e.key === 'Backspace') back(); else if (e.key === 'Enter') submit(); });
  window.__ck = { get secret() { return secret; }, set secret(v) { secret = v; draw(); }, get rows() { return rows; }, get over() { return over; }, score, add, submit, get cf() { return cf; } };
  ui.onNew(newGame); newGame();
};
