/* Bingo 90 — the 90-ball bingo played in Spain, the UK and Germany: first a line, then the full card */
Game.start = function (ui) {
  const { el, msg, lab, shuffle, getLang } = SEL; ui.rules('');
  ui.css(`.b9{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .b9-top{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center}
  .b9-ball{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff 0 18%,#c62828 60%);color:#222;font:900 2.1rem/1 system-ui;box-shadow:0 4px 10px rgba(0,0,0,.35)}
  .b9-ball span{background:#fff;border-radius:50%;width:56px;height:56px;display:grid;place-items:center}
  .b9-hist{display:flex;gap:5px;flex-wrap:wrap;max-width:260px}
  .b9-hist b{min-width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#c62828;color:#fff;font:700 .85rem system-ui}
  .b9-phase{font-weight:800;background:#fff3e0;color:#e65100;border-radius:999px;padding:3px 12px}
  .b9-cards{display:flex;flex-direction:column;gap:10px;align-items:center;width:100%}
  .b9-t{display:grid;grid-template-columns:repeat(9,1fr);gap:3px;width:min(96vw,520px);background:#c62828;padding:5px;border-radius:10px}
  .b9-t>*{aspect-ratio:1/1.05;border:0;border-radius:5px;font:800 clamp(.85rem,4.4vw,1.35rem) system-ui;display:grid;place-items:center;padding:0}
  .b9-t>i{background:#ffcdd2}
  .b9-t>button{background:#fff;color:#222;cursor:pointer}
  .b9-t>button.m{background:#1565c0;color:#fff;box-shadow:inset 0 0 0 3px #90caf9}
  .b9-t>button.win{background:#2e7d32;color:#fff}
  .b9-ctl{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .b9-go{font:900 1.3rem system-ui!important;padding:10px 22px!important;background:#e53935!important;color:#fff!important;border-color:#b71c1c!important}
  .b9-bots{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font-size:.9rem}
  .b9-bots span{padding:3px 10px;border-radius:999px;background:var(--bg2);border:1px solid var(--line)}
  .b9-bots span.hot{background:#ffe0b2;border-color:#fb8c00}`);
  ui.option('cards', 'Your cards', [['1', '1 card'], ['2', '2 cards'], ['3', '3 cards']], '1');
  ui.option('speed', 'Speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], 'normal');
  ui.option('auto', 'Mark numbers', [['no', 'I mark them'], ['yes', 'Automatic']], 'no');
  ui.option('voice', 'Read numbers aloud', [['no', 'Off'], ['yes', 'On']], 'no');
  const BOTS = ['Carmen', 'Klaus', 'Pilar'], DELAY = { slow: 5200, normal: 3600, fast: 2200 };
  const ball = el('div', { class: 'b9-ball' }), hist = el('div', { class: 'b9-hist' }), countEl = el('div', { style: 'font-weight:700' }), phaseEl = el('div', { class: 'b9-phase' });
  const cardsEl = el('div', { class: 'b9-cards' }), bots = el('div', { class: 'b9-bots' });
  const lineBtn = el('button', { class: 'btn b9-go', onclick: () => claim('line') }), bingoBtn = el('button', { class: 'btn b9-go', text: 'BINGO!', onclick: () => claim('bingo') }), pauseBtn = el('button', { class: 'btn', onclick: () => togglePause() });
  ui.root.append(el('div', { class: 'b9' }, el('div', { class: 'b9-top' }, ball, el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, hist, countEl, phaseEl)), cardsEl, el('div', { class: 'b9-ctl' }, lineBtn, bingoBtn, pauseBtn), bots));
  let mine, marks, botCards, called, bag, over, paused, phase, lineBy, timer = null, gen = 0, botPending = null;
  // a ticket: 3 rows × 9 columns, 5 numbers per row, column j holds 10j..10j+9 (1–9 and 80–90 at the ends)
  function makeTicket() {
    const cnt = Array(9).fill(1); let extra = 6; while (extra) { const j = Math.floor(Math.random() * 9); if (cnt[j] < 3) { cnt[j]++; extra--; } }
    const lay = [[], [], []], rowN = [0, 0, 0];
    const combos = k => k === 3 ? [[0, 1, 2]] : k === 2 ? shuffle([[0, 1], [0, 2], [1, 2]]) : shuffle([[0], [1], [2]]);
    const rec = j => { if (j === 9) return rowN.every(n => n === 5); for (const cb of combos(cnt[j])) { if (cb.some(r => rowN[r] >= 5)) continue; cb.forEach(r => { rowN[r]++; lay[r][j] = true; }); if (rec(j + 1)) return true; cb.forEach(r => { rowN[r]--; lay[r][j] = false; }); } return false; };
    if (!rec(0)) return makeTicket();
    const t = Array(27).fill(0);
    for (let j = 0; j < 9; j++) { const lo = j === 0 ? 1 : j * 10, hi = j === 8 ? 90 : j * 10 + 9; const nums = shuffle([...Array(hi - lo + 1)].map((_, i) => lo + i)).slice(0, cnt[j]).sort((a, b) => a - b); let k = 0; for (let r = 0; r < 3; r++) if (lay[r][j]) t[r * 9 + j] = nums[k++]; }
    return t;
  }
  const rowsOf = t => [0, 1, 2].map(r => t.slice(r * 9, r * 9 + 9).filter(Boolean));
  const need = (t, has) => phase === 'line' ? Math.min(...rowsOf(t).map(r => r.filter(n => !has(n)).length)) : t.filter(n => n && !has(n)).length;
  const done = (t, has, what) => what === 'line' ? rowsOf(t).some(r => r.every(has)) : t.every(n => !n || has(n));
  function newGame() {
    gen++; clearTimeout(timer); timer = null; botPending = null;
    const k = +ui.opt('cards') || 1; mine = []; marks = []; for (let i = 0; i < k; i++) { mine.push(makeTicket()); marks.push(new Set()); }
    botCards = BOTS.map(() => makeTicket()); called = []; bag = shuffle([...Array(90)].map((_, i) => i + 1)); over = false; paused = true; phase = 'line'; lineBy = null; ui.live = false;
    drawAll(); pauseBtn.textContent = '▶ ' + lab('Start'); ui.status('Press Start. Mark the called numbers; claim a line first, then BINGO for the full card.');
  }
  function drawAll() { drawTop(); drawCards(); drawBots(); }
  function drawTop() {
    const n = called[called.length - 1]; ball.innerHTML = ''; ball.append(el('span', { text: n ? String(n) : '?' }));
    hist.innerHTML = ''; called.slice(-7, -1).reverse().forEach(x => hist.append(el('b', { text: String(x) })));
    countEl.textContent = msg(`Called: ${called.length} of 90`);
    phaseEl.textContent = phase === 'line' ? msg('Now playing for: a line') : msg('Now playing for: BINGO (full card)');
    lineBtn.textContent = lab('LINE!'); lineBtn.style.display = phase === 'line' ? '' : 'none';
  }
  function drawCards() {
    cardsEl.innerHTML = ''; const auto = ui.opt('auto') === 'yes';
    mine.forEach((t, ci) => {
      const has = n => called.includes(n) && (auto || marks[ci].has(n));
      const winRows = new Set([0, 1, 2].filter(r => t.slice(r * 9, r * 9 + 9).filter(Boolean).every(has)));
      const box = el('div', { class: 'b9-t', dir: 'ltr' });
      t.forEach((n, i) => { if (!n) return box.append(el('i')); const b = el('button', { class: (winRows.has(Math.floor(i / 9)) ? 'win' : has(n) ? 'm' : ''), text: String(n) }); b.onclick = () => mark(ci, n); box.append(b); });
      cardsEl.append(box);
    });
  }
  function drawBots() { bots.innerHTML = ''; botCards.forEach((t, i) => { const k = need(t, n => called.includes(n)); bots.append(el('span', { class: k <= 1 ? 'hot' : '', text: msg(`${BOTS[i]}: needs ${k}`) })); }); }
  function mark(ci, n) {
    if (over) return; if (!called.includes(n)) { ui.toast(msg('That number has not been called yet.'), 1100); return; }
    ui.markLive(); if (marks[ci].has(n)) marks[ci].delete(n); else marks[ci].add(n); drawCards();
  }
  function speak(n) {
    if (ui.opt('voice') !== 'yes' || !window.speechSynthesis) return;
    const L = { en: 'en-GB', zh: 'zh-CN', hi: 'hi-IN', es: 'es-ES', ar: 'ar-SA', fr: 'fr-FR', de: 'de-DE', ja: 'ja-JP', ko: 'ko-KR' }[getLang()] || 'en-GB';
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(n)); u.lang = L; u.rate = .9; speechSynthesis.speak(u); } catch (e) { /* no voice */ }
  }
  function botCheck() {
    if (botPending != null) return; const w = botCards.findIndex(t => done(t, x => called.includes(x), phase)); if (w < 0) return;
    const g = gen, what = phase; botPending = { w, what };
    setTimeout(() => { if (g !== gen || over || phase !== what) { botPending = null; return; } if (paused) return; botPending = null; botClaims(w, what); }, window.__fast ? 0 : 900 + Math.random() * 1200);
  }
  function callNext() {
    if (over || !bag.length) return; const n = bag.pop(); called.push(n); drawAll(); speak(n); ui.status(String(n)); botCheck();
  }
  function loop() { clearTimeout(timer); if (over || paused) return; callNext(); const g = gen; timer = setTimeout(() => { if (g === gen) loop(); }, DELAY[ui.opt('speed')] || 3600); }
  function togglePause() {
    if (over) return; paused = !paused; ui.markLive(); pauseBtn.textContent = paused ? '▶ ' + lab('Continue') : '⏸ ' + lab('Pause');
    if (!paused && botPending) { const p = botPending; botPending = null; if (phase === p.what) return botClaims(p.w, p.what); }
    if (!paused) loop(); else { clearTimeout(timer); ui.status('Paused.'); }
  }
  function claim(what) {
    if (over || !called.length || what !== phase && !(what === 'bingo' && phase === 'line')) return; ui.markLive(); const auto = ui.opt('auto') === 'yes';
    const ok = mine.some((t, i) => done(t, n => called.includes(n) && (auto || marks[i].has(n)), what));
    if (!ok) { ui.toast(msg('Not yet! Check your card.'), 1300); return; }
    if (what === 'line') { lineBy = -1; phase = 'bingo'; botPending = null; drawAll(); ui.toast('LINE! Well done — now play on for BINGO.', 2200); ui.status('You have the line! Now the full card.'); botCheck(); return; }
    over = true; clearTimeout(timer); drawCards(); ui.record(true, { metric: called.length, label: 'Fewest numbers called', lower: true, onlyWin: true });
    ui.status('BINGO! You win!'); ui.win('BINGO! 🎉', `<p>${msg(`You won after ${called.length} numbers.`)}</p>` + (lineBy === -1 ? `<p>${msg('You also won the line.')}</p>` : ''));
  }
  function botClaims(w, what) {
    if (over) return;
    if (what === 'line') { lineBy = w; phase = 'bingo'; drawAll(); ui.toast(msg(`${BOTS[w]} has a line!`), 2200); ui.status(msg(`${BOTS[w]} has a line! Play on for BINGO.`)); botCheck(); return; }
    over = true; clearTimeout(timer); drawBots(); ui.record(false);
    ui.status(msg(`${BOTS[w]} shouts BINGO!`)); ui.lose(msg(`${BOTS[w]} shouts BINGO!`), `<p>${msg('Keep an eye on the called numbers and press BINGO as soon as you have it.')}</p>`);
  }
  window.__b9 = { get mine() { return mine; }, get marks() { return marks; }, get bots() { return botCards; }, get called() { return called; }, get over() { return over; }, get phase() { return phase; }, get lineBy() { return lineBy; }, makeTicket, callNext, claim, mark, start: () => { if (paused) togglePause(); }, pause: () => { if (!paused) togglePause(); }, set bag(v) { bag = v; } };
  ui.onNew(newGame); newGame();
};
