/* Bingo — 75-ball bingo against three computer players; mark the called numbers and shout BINGO first */
Game.start = function (ui) {
  const { el, msg, lab, shuffle, getLang } = SEL; ui.rules('');
  ui.css(`.bi{display:flex;flex-direction:column;align-items:center;gap:10px;user-select:none;-webkit-user-select:none}
  .bi-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center}
  .bi-ball{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff 0 18%,var(--bc,#e53935) 60%);color:#222;font:900 1.9rem/1 system-ui;box-shadow:0 4px 10px rgba(0,0,0,.35)}
  .bi-ball small{display:block;font-size:.85rem;text-align:center}
  .bi-ball span{background:#fff;border-radius:50%;width:56px;height:56px;display:grid;place-items:center}
  .bi-hist{display:flex;gap:5px}
  .bi-hist b{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:800 .8rem system-ui;color:#fff;opacity:.85}
  .bi-cards{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
  .bi-card{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;width:min(92vw,340px);background:#283593;padding:6px;border-radius:12px;box-shadow:var(--shadow)}
  .bi-card.two{width:min(92vw,290px)}
  .bi-card .hd{color:#fff;font:900 1.3rem system-ui;text-align:center}
  .bi-card button{aspect-ratio:1;border:0;border-radius:8px;background:#fff;color:#1a237e;font:800 clamp(1rem,5.4vw,1.5rem) system-ui;cursor:pointer;position:relative;padding:0}
  .bi-card button.m{background:#ffeb3b}
  .bi-card button.m::after{content:'';position:absolute;inset:14%;border-radius:50%;background:rgba(229,57,53,.55)}
  .bi-card button.fr{background:#ffeb3b;font-size:.75rem}
  .bi-card button.win{outline:3px solid #00c853}
  .bi-ctl{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .bi-go{font:900 1.4rem system-ui!important;padding:10px 26px!important;background:#e53935!important;color:#fff!important;border-color:#b71c1c!important}
  .bi-bots{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font-size:.9rem}
  .bi-bots span{padding:3px 10px;border-radius:999px;background:var(--bg2);border:1px solid var(--line)}
  .bi-bots span.hot{background:#ffe0b2;border-color:#fb8c00}`);
  ui.option('cards', 'Your cards', [['1', '1 card'], ['2', '2 cards']], '1');
  ui.option('pat', 'To win', [['line', 'A line'], ['full', 'Full card']], 'line');
  ui.option('speed', 'Speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], 'normal');
  ui.option('auto', 'Mark numbers', [['no', 'I mark them'], ['yes', 'Automatic']], 'no');
  ui.option('voice', 'Read numbers aloud', [['no', 'Off'], ['yes', 'On']], 'no');
  const LET = 'BINGO', BCOL = ['#1e88e5', '#e53935', '#43a047', '#fb8c00', '#8e24aa'], BOTS = ['Rosa', 'Arjun', 'Hana'];
  const DELAY = { slow: 5200, normal: 3600, fast: 2200 };
  const LINES = []; for (let i = 0; i < 5; i++) { LINES.push([0, 1, 2, 3, 4].map(j => i * 5 + j)); LINES.push([0, 1, 2, 3, 4].map(j => j * 5 + i)); } LINES.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  const ball = el('div', { class: 'bi-ball' }), hist = el('div', { class: 'bi-hist' }), countEl = el('div', { style: 'font-weight:700' });
  const cardsEl = el('div', { class: 'bi-cards' }), bots = el('div', { class: 'bi-bots' });
  const goBtn = el('button', { class: 'btn bi-go', text: 'BINGO!', onclick: () => claim() }), pauseBtn = el('button', { class: 'btn', onclick: () => togglePause() });
  ui.root.append(el('div', { class: 'bi' }, el('div', { class: 'bi-top' }, ball, el('div', {}, hist, countEl)), cardsEl, el('div', { class: 'bi-ctl' }, goBtn, pauseBtn), bots));
  let mine, marks, botCards, called, bag, over, paused, timer = null, gen = 0, botClaim = null;
  const letterOf = n => Math.floor((n - 1) / 15);
  function makeCard() { const c = []; for (let col = 0; col < 5; col++) { const nums = shuffle([...Array(15)].map((_, i) => col * 15 + i + 1)).slice(0, 5); nums.forEach((n, row) => { c[row * 5 + col] = n; }); } c[12] = 0; return c; }
  const need = (card, has) => { const pat = ui.opt('pat'); if (pat === 'full') return card.filter((n, i) => i !== 12 && !has(n)).length; return Math.min(...LINES.map(L => L.filter(i => i !== 12 && !has(card[i])).length)); };
  const winLine = (card, has) => ui.opt('pat') === 'full' ? (card.every((n, i) => i === 12 || has(n)) ? [...Array(25).keys()] : null) : (LINES.find(L => L.every(i => i === 12 || has(card[i]))) || null);
  function newGame() {
    gen++; clearTimeout(timer); timer = null; botClaim = null;
    const k = +ui.opt('cards') || 1; mine = []; marks = []; for (let i = 0; i < k; i++) { mine.push(makeCard()); marks.push(new Set()); }
    botCards = BOTS.map(() => makeCard()); called = []; bag = shuffle([...Array(75)].map((_, i) => i + 1)); over = false; paused = true; ui.live = false;
    drawCards(); drawTop(); drawBots(); pauseBtn.textContent = '▶ ' + lab('Start'); ui.status('Press Start. Tap the called numbers on your card, then press BINGO!');
  }
  function drawTop() {
    const n = called[called.length - 1];
    ball.innerHTML = ''; ball.style.setProperty('--bc', n ? BCOL[letterOf(n)] : '#9e9e9e');
    ball.append(el('span', {}, n ? el('div', {}, el('small', { text: LET[letterOf(n)] }), String(n)) : '?'));
    hist.innerHTML = ''; called.slice(-7, -1).reverse().forEach(x => { const b = el('b', { text: String(x) }); b.style.background = BCOL[letterOf(x)]; hist.append(b); });
    countEl.textContent = msg(`Called: ${called.length} of 75`);
  }
  function drawCards() {
    cardsEl.innerHTML = ''; const auto = ui.opt('auto') === 'yes';
    mine.forEach((card, ci) => {
      const has = n => marks[ci].has(n) || (auto && called.includes(n)), w = winLine(card, n => has(n) && called.includes(n));
      const box = el('div', { class: 'bi-card' + (mine.length > 1 ? ' two' : ''), dir: 'ltr' }); LET.split('').forEach(L => box.append(el('div', { class: 'hd', text: L })));
      card.forEach((n, i) => { const b = el('button', { class: (n === 0 ? 'fr' : has(n) ? 'm' : '') + (w && w.includes(i) ? ' win' : ''), text: n === 0 ? '★' : String(n), 'aria-label': n === 0 ? 'free' : LET[Math.floor(i % 5)] + ' ' + n }); if (n) b.onclick = () => mark(ci, n); box.append(b); });
      cardsEl.append(box);
    });
  }
  function drawBots() {
    bots.innerHTML = ''; botCards.forEach((c, i) => { const k = need(c, n => called.includes(n)); bots.append(el('span', { class: k <= 1 ? 'hot' : '', text: msg(`${BOTS[i]}: needs ${k}`) })); });
  }
  function mark(ci, n) {
    if (over) return; if (!called.includes(n)) { ui.toast(msg('That number has not been called yet.'), 1100); return; }
    ui.markLive(); if (marks[ci].has(n)) marks[ci].delete(n); else marks[ci].add(n); drawCards();
  }
  function speak(n) {
    if (ui.opt('voice') !== 'yes' || !window.speechSynthesis) return;
    const L = { en: 'en-US', zh: 'zh-CN', hi: 'hi-IN', es: 'es-ES', ar: 'ar-SA', fr: 'fr-FR', de: 'de-DE', ja: 'ja-JP', ko: 'ko-KR' }[getLang()] || 'en-US';
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(LET[letterOf(n)] + ', ' + n); u.lang = L; u.rate = .9; speechSynthesis.speak(u); } catch (e) { /* no voice */ }
  }
  function callNext() {
    if (over || !bag.length) return;
    const n = bag.pop(); called.push(n); drawTop(); drawCards(); drawBots(); speak(n);
    ui.status(msg(`${LET[letterOf(n)]} ${n}`));
    // a computer player who completes the pattern shouts after a short reaction time
    if (!botClaim) { const w = botCards.findIndex(c => winLine(c, x => called.includes(x))); if (w >= 0) { const g = gen; botClaim = w; setTimeout(() => { if (g === gen && !over && !paused) botWins(w); else if (g === gen && !over) botClaim = -1 - w; }, window.__fast ? 0 : 900 + Math.random() * 1200); } }
    if (!bag.length) ui.status('All 75 numbers have been called.');
  }
  function loop() { clearTimeout(timer); if (over || paused) return; callNext(); const g = gen; timer = setTimeout(() => { if (g === gen) loop(); }, DELAY[ui.opt('speed')] || 3600); }
  function togglePause() {
    if (over) return; paused = !paused; ui.markLive();
    if (botClaim != null && botClaim < 0 && !paused) return botWins(-1 - botClaim);
    pauseBtn.textContent = paused ? '▶ ' + lab('Continue') : '⏸ ' + lab('Pause');
    if (!paused) loop(); else { clearTimeout(timer); ui.status('Paused.'); }
  }
  function claim() {
    if (over || !called.length) return; ui.markLive(); const auto = ui.opt('auto') === 'yes';
    const ci = mine.findIndex((c, i) => winLine(c, n => called.includes(n) && (auto || marks[i].has(n))));
    if (ci < 0) { ui.toast(msg('Not yet! Check your card.'), 1300); return; }
    over = true; clearTimeout(timer); drawCards(); ui.record(true, { metric: called.length, label: 'Fewest numbers called', lower: true, onlyWin: true });
    ui.status('BINGO! You win!'); ui.win('BINGO! 🎉', `<p>${msg(`You won after ${called.length} numbers.`)}</p>`);
  }
  function botWins(w) {
    if (over) return; over = true; clearTimeout(timer); drawBots(); ui.record(false);
    ui.status(msg(`${BOTS[w]} shouts BINGO!`)); ui.lose(msg(`${BOTS[w]} shouts BINGO!`), `<p>${msg('Keep an eye on the called numbers and press BINGO as soon as you have it.')}</p>`);
  }
  window.__bi = { get mine() { return mine; }, get marks() { return marks; }, get bots() { return botCards; }, get called() { return called; }, get over() { return over; }, get paused() { return paused; }, callNext, claim, mark, start: () => { if (paused) togglePause(); }, pause: () => { if (!paused) togglePause(); }, set bag(v) { bag = v; } };
  ui.onNew(newGame); newGame();
};
