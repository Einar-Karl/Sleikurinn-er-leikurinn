/* Word Guess — find the hidden word in six tries; colours show which letters are right */
Game.start = function (ui) {
  const { el, shuffle, getLang, msg } = SEL; ui.rules('');
  ui.css(`.wg{display:flex;flex-direction:column;align-items:center;gap:14px;user-select:none;-webkit-user-select:none}
  .wg-board{display:grid;gap:6px}
  .wg-row{display:grid;gap:6px;grid-template-columns:repeat(var(--n),1fr)}
  .wg-c{width:var(--cw);height:var(--cw);display:grid;place-items:center;border:2px solid var(--line);border-radius:8px;font:800 calc(var(--cw)*.5)/1 system-ui,sans-serif;background:var(--bg2);color:var(--ink);text-transform:uppercase}
  .wg-c.t{border-color:var(--ink)}
  .wg-c.g,.wg-k.g{background:#2e7d32;border-color:#2e7d32;color:#fff}
  .wg-c.y,.wg-k.y{background:#f9a825;border-color:#f9a825;color:#1a1a1a}
  .wg-c.x,.wg-k.x{background:#616161;border-color:#616161;color:#fff}
  .wg-kb{display:flex;flex-direction:column;gap:6px;width:min(100%,560px)}
  .wg-kr{display:flex;gap:4px;justify-content:center}
  .wg-k{flex:1 1 0;min-width:0;max-width:48px;height:54px;padding:0 2px;border:1px solid var(--line);border-radius:8px;background:var(--bg2);color:var(--ink);font:700 1.2rem system-ui,sans-serif;cursor:pointer}
  .wg-k.w{flex:1.7 1 0;max-width:84px;font-size:.95rem}
  .wg-row.bad{animation:wgS .35s}@keyframes wgS{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}`);
  const D = SEL_WORDS.get(getLang()), sp = SEL_WORDS.split, ROWS = 6, N = D.len;
  const box = el('div', { class: 'wg', 'data-nopop': '' }), board = el('div', { class: 'wg-board', dir: D.rtl ? 'rtl' : 'ltr' }), kb = el('div', { class: 'wg-kb', dir: D.rtl ? 'rtl' : 'ltr' });
  box.append(board, kb); ui.root.append(box);
  board.style.setProperty('--n', N); board.style.setProperty('--cw', N >= 5 ? 'min(15vw,62px)' : 'min(19vw,70px)');
  let answer, A, rows, cur, over, keys, keyState;
  function newGame() {
    answer = D.guess[Math.floor(Math.random() * D.guess.length)]; A = sp(answer); rows = []; cur = []; over = false; keyState = {}; ui.live = false;
    if (D.kb) keys = D.kb.map(r => r.split(''));
    else {
      const pool = [...new Set(D.guess.flatMap(sp))].filter(c => !A.includes(c));
      const pad = D.rtl ? [...new Set(D.guess.flatMap(sp))].sort((a, b) => a.localeCompare(b, 'ar')) : shuffle([...new Set(A)].concat(shuffle(pool).slice(0, 18 - new Set(A).size)));
      const per = Math.ceil(pad.length / 3); keys = [0, 1, 2].map(i => pad.slice(i * per, i * per + per));
    }
    drawKb(); draw(); show(); ui.status(`Guess the hidden word in ${ROWS} tries.`);
  }
  function drawKb() {
    kb.innerHTML = '';
    keys.forEach((r, i) => {
      const row = el('div', { class: 'wg-kr' });
      if (i === keys.length - 1) row.append(el('button', { class: 'wg-k w', text: msg('Enter'), onclick: enter }));
      r.forEach(k => row.append(el('button', { class: 'wg-k ' + (keyState[k] || ''), text: k, onclick: () => type(k) })));
      if (i === keys.length - 1) row.append(el('button', { class: 'wg-k w', text: '⌫', 'aria-label': 'Delete', onclick: back }));
      kb.append(row);
    });
  }
  function draw() {
    board.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      const row = el('div', { class: 'wg-row' }); const g = rows[r];
      for (let i = 0; i < N; i++) {
        if (g) row.append(el('div', { class: 'wg-c ' + g.res[i], text: g.L[i] }));
        else if (r === rows.length && !over) row.append(el('div', { class: 'wg-c' + (cur[i] ? ' t' : ''), text: cur[i] || '' }));
        else row.append(el('div', { class: 'wg-c' }));
      }
      board.append(row);
    }
  }
  const show = () => ui.showScore([['Try', Math.min(rows.length + 1, ROWS) + '/' + ROWS]]);
  function type(k) { if (over || cur.length >= N) return; cur.push(k); ui.markLive(); draw(); }
  function back() { if (over) return; cur.pop(); draw(); }
  function score(L) {
    const res = Array(N).fill('x'), left = {};
    A.forEach((c, i) => { if (L[i] === c) res[i] = 'g'; else left[c] = (left[c] || 0) + 1; });
    L.forEach((c, i) => { if (res[i] !== 'g' && left[c]) { res[i] = 'y'; left[c]--; } });
    return res;
  }
  function enter() {
    if (over) return;
    if (cur.length < N) { ui.toast('Not enough letters', 1200); const row = board.children[rows.length]; if (row) { row.classList.remove('bad'); void row.offsetWidth; row.classList.add('bad'); } return; }
    const L = cur.slice(), res = score(L); rows.push({ L, res }); cur = [];
    const rank = { x: 1, y: 2, g: 3 }; L.forEach((c, i) => { if (!keyState[c] || rank[res[i]] > rank[keyState[c]]) keyState[c] = res[i]; });
    const won = res.every(x => x === 'g');
    if (won || rows.length >= ROWS) over = true;
    draw(); drawKb(); show();
    if (won) { ui.record(true, { metric: rows.length, lower: true, label: 'Guesses' }); ui.status('You found the word!'); ui.win('You found the word!', `<p><b>${answer}</b> · ${rows.length}/${ROWS}</p>`); }
    else if (over) { ui.record(false); ui.status('The word was ' + answer); ui.lose('Out of tries', `<p>The word was <b>${answer}</b></p>`); }
  }
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') { e.preventDefault(); enter(); } else if (e.key === 'Backspace') { e.preventDefault(); back(); }
    else if (D.kb && /^[a-z]$/i.test(e.key)) type(e.key.toUpperCase());
    else if (!D.kb && e.key.length >= 1 && keys.flat().includes(e.key)) type(e.key);
  });
  window.__wg = { get answer() { return answer; }, get rows() { return rows; }, get keys() { return keys; }, type, enter, back, score: (w, ans) => { const keep = A; if (ans) A = sp(ans); const r = score(sp(w)); A = keep; return r.join(''); } };
  ui.onNew(newGame); newGame();
};
