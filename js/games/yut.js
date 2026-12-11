/* Yut Nori (윷놀이) */
Game.start = function (ui) {
  const { el, sleep, rand } = SEL;
  ui.rules(`<p><b>Goal:</b> be the first to bring all <b>4 pieces</b> around the board and home.</p>
  <ul><li>Press <b>Throw</b> to throw four sticks. Flat sides up: <b>1 = Do (1 step)</b>, <b>2 = Gae (2)</b>, <b>3 = Geol (3)</b>, <b>4 = Yut (4)</b>, <b>0 = Mo (5)</b>. Yut and Mo give another throw.</li>
  <li>Tap one of your pieces to preview where it would land, tap it again (or the glowing spot) to move. If you have several throws saved, tap the throw you want to use first.</li>
  <li><b>Capture:</b> landing on an opponent piece sends it back to the start — and you throw again.</li>
  <li><b>Stack (업기):</b> landing on your own piece joins them; stacked pieces move together.</li>
  <li><b>Shortcuts:</b> if a piece <i>stops exactly</i> on a corner (the large dots), it turns onto the diagonal through the centre. The diagonal from the right-hand top corner leads to the bottom-left corner; the one from the top-left corner leads straight home.</li>
  <li>Passing the start/finish corner takes a piece home.</li></ul>`);
  ui.css(`.yt{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;max-width:560px;margin:8px auto}
  .yt svg{width:100%;height:auto;display:block;background:#e9c98a;border-radius:14px;box-shadow:var(--shadow);touch-action:manipulation}
  .yt .panel{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center;background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:8px 10px}
  .yt .sticks{display:flex;gap:6px}.yt .stick{width:16px;height:54px;border-radius:8px;background:#f3dfa6;border:2px solid #8a6a2a;display:grid;place-items:center;font-size:.6rem;color:#8a6a2a;transition:transform .3s}
  .yt .stick.flat{background:#fff7dc}.yt .stick.round{background:#8a6a2a;color:#fff}
  .yt .chip{border:2px solid var(--accent2);background:var(--bg2);color:var(--ink);border-radius:999px;padding:4px 14px;font-weight:700}
  .yt .chip.on{background:var(--accent2);color:#fff}
  .yt .tray{display:flex;gap:6px;align-items:center;font-size:.85rem}
  .yt .tk{width:28px;height:28px;border-radius:50%;display:inline-grid;place-items:center;font-weight:800;color:#fff;font-size:.8rem;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4)}
  .yt .tk.me{background:#e53935;cursor:pointer}.yt .tk.cpu{background:#1e5fb3}.yt .tk.sel{outline:3px solid #ffd54a}`);
  const NS = 'http://www.w3.org/2000/svg'; const mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  // ---- board geometry ----
  const XY = {}; const ring = [];
  for (let i = 0; i < 20; i++) { // 0 = start/finish bottom-right, counter-clockwise
    const side = Math.floor(i / 5), k = i % 5; let x, y;
    if (side === 0) { x = 90; y = 90 - 16 * k; } else if (side === 1) { x = 90 - 16 * k; y = 10; } else if (side === 2) { x = 10; y = 10 + 16 * k; } else { x = 10 + 16 * k; y = 90; }
    XY[i] = [x, y];
  }
  XY[20] = [76.7, 23.3]; XY[21] = [63.3, 36.7]; XY[22] = [50, 50]; XY[23] = [63.3, 63.3]; XY[24] = [76.7, 76.7]; XY[25] = [23.3, 23.3]; XY[26] = [36.7, 36.7]; XY[27] = [36.7, 63.3]; XY[28] = [23.3, 76.7];
  const H = 'H'; const RING = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, H];
  const A_REST = [20, 21, 22, 27, 28, 15, 16, 17, 18, 19, H]; const B_REST = [25, 26, 22, 23, 24, H];
  const CORNERS = [0, 5, 10, 15, 22];
  // route semantics: route = nodes still to visit, in order (ending with H)
  function advance(route, k) { // returns { node, route } or { home: true }
    if (k >= route.length || route[k - 1] === H) return { home: true };
    const n = route[k - 1]; let rest = route.slice(k);
    if (n === 5 && routeIsRing(route)) rest = A_REST.slice(); else if (n === 10 && routeIsRing(route)) rest = B_REST.slice();
    return { node: n, route: rest };
  }
  const routeIsRing = r => r.length > 1 && r[0] <= 19 && r[r.length - 2] === 19 && r[r.length - 1] === H;
  const STICK = { 0: ['Mo 모', 5], 1: ['Do 도', 1], 2: ['Gae 개', 2], 3: ['Geol 걸', 3], 4: ['Yut 윷', 4] };
  const wrap = el('div', { class: 'yt' }); ui.root.append(wrap);
  const svg = mk('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': 'Yut board' });
  const panel = el('div', { class: 'panel' }); const sticksEl = el('div', { class: 'sticks' }); const queueEl = el('div', { class: 'tray' }); const throwBtn = el('button', { class: 'btn primary', text: '🎲 Throw', onclick: () => humanThrow() });
  const trayMe = el('div', { class: 'tray' }), trayCpu = el('div', { class: 'tray' });
  panel.append(sticksEl, throwBtn, queueEl); wrap.append(svg, panel, el('div', { class: 'panel' }, trayMe, trayCpu));
  let g = 0, pieces, turn, queue, sel, qsel, canThrow, over, pending = null, preview = null, nextForced = [], busy = false;
  const NAME = ['You', 'Computer']; const viol = [];
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  function drawBoard() {
    svg.innerHTML = ''; const ln = (a, b) => svg.append(mk('line', { x1: XY[a][0], y1: XY[a][1], x2: XY[b][0], y2: XY[b][1], stroke: '#7a5a22', 'stroke-width': 1.3, 'stroke-linecap': 'round' }));
    for (let i = 0; i < 20; i++) ln(i, (i + 1) % 20); [5, 20, 21, 22, 27, 28, 15].reduce((a, b) => { ln(a, b); return b; }); [10, 25, 26, 22, 23, 24, 0].reduce((a, b) => { ln(a, b); return b; });
    Object.keys(XY).forEach(k => { k = +k; const big = CORNERS.includes(k); svg.append(mk('circle', { cx: XY[k][0], cy: XY[k][1], r: big ? 4.6 : 2.8, fill: '#f6e3b4', stroke: '#7a5a22', 'stroke-width': 1, 'data-n': k })); });
    svg.append(mk('text', { x: 97, y: 98, 'text-anchor': 'end', 'font-size': 3, fill: '#7a5a22', 'font-weight': 700 }, null)); svg.lastChild.textContent = 'START / FINISH';
    svg.append(mk('g', { id: 'pcs' }), mk('g', { id: 'pv' }));
  }
  const at = n => pieces.filter(p => p.node === n);
  function stackAt(n, team) { return pieces.filter(p => p.node === n && p.team === team); }
  function render() {
    const gp = svg.querySelector('#pcs'); gp.innerHTML = ''; const pv = svg.querySelector('#pv'); pv.innerHTML = '';
    const nodes = new Set(pieces.filter(p => p.node >= 0 && p.node !== 'H').map(p => p.node));
    nodes.forEach(n => { [0, 1].forEach(team => { const st = pieces.filter(p => p.node === n && p.team === team); if (!st.length) return; const other = pieces.some(p => p.node === n && p.team !== team); const ox = other ? (team ? 3 : -3) : 0; const isSel = sel && st.includes(sel);
      const c = mk('g', { 'data-n': n, 'data-team': team, style: 'cursor:' + (team === 0 ? 'pointer' : 'default') }); c.append(mk('circle', { cx: XY[n][0] + ox, cy: XY[n][1] + ox * 0, r: 4.6, fill: team ? '#1e5fb3' : '#e53935', stroke: isSel ? '#ffd54a' : '#fff', 'stroke-width': isSel ? 1.8 : 1 })); const t = mk('text', { x: XY[n][0] + ox, y: XY[n][1] + 1.6, 'text-anchor': 'middle', 'font-size': 4.6, fill: '#fff', 'font-weight': 800 }); t.textContent = st.length > 1 ? '×' + st.length : (team ? 'C' : 'Y'); c.append(t);
      if (team === 0) c.addEventListener('click', () => tapPiece(st[0])); gp.append(c); }); });
    if (preview != null) { const [x, y] = preview === 'H' ? [90, 90] : XY[preview]; const r = mk('circle', { cx: x, cy: y, r: 6.2, fill: 'rgba(0,200,83,.25)', stroke: '#00c853', 'stroke-width': 1.6, 'stroke-dasharray': '2 1.4', style: 'cursor:pointer' }); r.addEventListener('click', () => confirmMove()); pv.append(r); if (preview === 'H') { const t = mk('text', { x: 90, y: 80, 'text-anchor': 'middle', 'font-size': 4, fill: '#006b2d', 'font-weight': 800 }); t.textContent = 'HOME'; pv.append(t); } }
    trayMe.innerHTML = ''; trayCpu.innerHTML = '';
    [0, 1].forEach(team => { const tr = team ? trayCpu : trayMe; tr.append(el('b', { text: NAME[team] + ':' })); pieces.filter(p => p.team === team).forEach(p => { if (p.node === -1) { const b = el('button', { class: 'tk ' + (team ? 'cpu' : 'me') + (sel === p ? ' sel' : ''), text: team ? 'C' : 'Y', 'aria-label': 'Piece waiting at start' }); if (team === 0) b.onclick = () => tapPiece(p); tr.append(b); } }); const home = pieces.filter(p => p.team === team && p.node === 'H').length; tr.append(el('span', { text: 'waiting ' + pieces.filter(p => p.team === team && p.node === -1).length + ' · home ' + home })); });
    queueEl.innerHTML = ''; queue.forEach((q, i) => { const b = el('button', { class: 'chip' + (i === qsel ? ' on' : ''), text: STICK[q.s][0].split(' ')[0] + ' ' + q.steps, onclick: () => { if (turn === 0 && !busy) { qsel = i; preview = null; sel = null; render(); } } }); queueEl.append(b); });
    throwBtn.disabled = !(pending && pending.type === 'throw'); throwBtn.style.visibility = turn === 0 && !over ? '' : 'hidden';
    ui.showScore([['Your home', pieces.filter(p => p.team === 0 && p.node === 'H').length + '/4'], ['Computer home', pieces.filter(p => p.team === 1 && p.node === 'H').length + '/4']]);
  }
  function showSticks(flats) { sticksEl.innerHTML = ''; for (let i = 0; i < 4; i++) sticksEl.append(el('div', { class: 'stick ' + (i < flats ? 'flat' : 'round'), text: i < flats ? '▬' : '' })); }
  function doThrow() { if (nextForced.length) { const f = nextForced.shift(); return f; } let flats = 0; for (let i = 0; i < 4; i++) if (Math.random() < 0.5) flats++; return flats; }
  const stepsOf = flats => (flats === 0 ? 5 : flats);
  // destination for a piece and throw steps
  function destOf(p, steps) { const route = p.node === -1 ? RING : p.route; return advance(route, steps); }
  function moveStack(p, steps) {
    const st = p.node === -1 ? [p] : pieces.filter(x => x.node === p.node && x.team === p.team); const d = destOf(p, steps); let cap = 0;
    if (d.home) { st.forEach(x => { x.node = 'H'; x.route = []; }); return { home: st.length, cap: 0, to: 'H' }; }
    // capture
    const foes = pieces.filter(x => x.node === d.node && x.team !== p.team); foes.forEach(x => { x.node = -1; x.route = RING; cap++; });
    st.forEach(x => { x.node = d.node; x.route = d.route; });
    return { home: 0, cap, to: d.node };
  }
  function legalPieces(team) { const seen = new Set(); return pieces.filter(p => p.team === team && p.node !== 'H' && (p.node === -1 ? !seen.has('s') && (seen.add('s'), true) : !seen.has(p.node) && (seen.add(p.node), true))); }
  function aiChoose() {
    let best = null, bs = -1e9; queue.forEach((q, qi) => legalPieces(1).forEach(p => {
      const d = destOf(p, q.steps); let s = 0; const st = p.node === -1 ? 1 : pieces.filter(x => x.node === p.node && x.team === 1).length;
      if (d.home) s += 55 * st; else { const foes = pieces.filter(x => x.node === d.node && x.team === 0); s += foes.length * 90; if (pieces.some(x => x.node === d.node && x.team === 1 && x !== p)) s += 12; if (d.node === 5 || d.node === 10) s += 14; if (d.node === 22) s += 6; s += q.steps * 1.2 + (p.node === -1 ? 3 : 0);
        // danger: opponent piece 1-5 steps behind landing
        pieces.filter(x => x.team === 0 && x.node !== -1 && x.node !== 'H').forEach(x => { for (let k = 1; k <= 5; k++) { const dd = advance(x.route, k); if (!dd.home && dd.node === d.node) { s -= 6 * st; break; } } }); }
      s += Math.random(); if (s > bs) { bs = s; best = { qi, p }; } }));
    return best;
  }
  function tapPiece(p) { if (!(pending && pending.type === 'move') || busy) return; if (!queue.length) return; const q = queue[qsel] || queue[0]; if (sel === p && preview != null) return confirmMove(); sel = p; const d = destOf(p, q.steps); preview = d.home ? 'H' : d.node; render(); ui.status('Tap the piece again (or the green spot) to move ' + (d.home ? 'home' : 'there') + '.'); }
  function confirmMove() { if (!(pending && pending.type === 'move') || !sel) return; const pend = pending; pending = null; pend.resolve({ qi: qsel || 0, p: sel }); }
  function humanThrow() { if (!(pending && pending.type === 'throw')) return; const pd = pending; pending = null; pd.resolve(); }
  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; }
    pieces = []; [0, 1].forEach(team => { for (let i = 0; i < 4; i++) pieces.push({ team, node: -1, route: RING, id: team * 4 + i }); }); queue = []; sel = null; preview = null; qsel = 0; over = false; busy = false; ui.live = false; turn = 0; viol.length = 0; drawBoard(); showSticks(2); render();
    try { await loop(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function loop(my) {
    ui.markLive();
    for (;;) {
      queue = []; canThrow = true; sel = null; preview = null; qsel = 0; render();
      while (canThrow || queue.length) {
        if (canThrow) {
          if (turn === 0) { ui.status(queue.length ? 'Throw again!' : 'Your turn — press Throw.'); await new Promise((resolve, reject) => { pending = { type: 'throw', resolve, reject }; render(); }); pending = null; }
          else { ui.status('Computer throws…'); await cancelable(700); }
          busy = true; const flats = doThrow(); showSticks(flats); await cancelable(500); busy = false;
          const steps = stepsOf(flats); queue.push({ s: flats, steps }); canThrow = flats === 4 || flats === 0; ui.status((turn === 0 ? 'You throw ' : 'Computer throws ') + STICK[flats][0] + ' (' + steps + ')' + (canThrow ? ' — throw again!' : '')); render(); await cancelable(canThrow ? 700 : 500); continue;
        }
        // use a throw
        let choice;
        if (turn === 0) { qsel = Math.min(qsel, queue.length - 1); ui.status('Choose a piece to move ' + queue[qsel].steps + ' step' + (queue[qsel].steps > 1 ? 's' : '') + (queue.length > 1 ? ' (or tap another throw above)' : '') + '.'); choice = await new Promise((resolve, reject) => { pending = { type: 'move', resolve, reject }; render(); }); pending = null; }
        else { await cancelable(650); choice = aiChoose(); }
        const q = queue.splice(choice.qi, 1)[0]; qsel = 0; sel = null; preview = null; busy = true;
        const r = moveStack(choice.p, q.steps); render(); await cancelable(550); busy = false;
        const txt = (turn === 0 ? 'You' : 'The computer') + ' move' + (turn === 0 ? '' : 's') + ' ' + q.steps;
        if (r.cap) { canThrow = true; ui.status(txt + ' and capture' + (turn === 0 ? '' : 's') + ' ' + r.cap + ' piece' + (r.cap > 1 ? 's' : '') + '! Throw again.'); await cancelable(700); } else if (r.home) ui.status(txt + ' — ' + r.home + ' piece' + (r.home > 1 ? 's' : '') + ' home!');
        const mineHome = pieces.filter(p => p.team === turn && p.node === 'H').length; if (mineHome === 4) { over = true; queue = []; return finish(turn); }
      }
      turn = 1 - turn;
    }
  }
  function finish(w) { render(); ui.record(w === 0); ui.status(w === 0 ? 'You win! 🎉' : 'The computer wins.'); if (w === 0) ui.win('All four pieces home! 🎲', '<p>Yut nori champion!</p>'); else ui.lose('The computer got home first', `<p>You had ${pieces.filter(p => p.team === 0 && p.node === 'H').length} of 4 pieces home.</p>`); }
  window.__T = { get pieces() { return pieces; }, get pending() { return pending; }, get over() { return over; }, get queue() { return queue; }, advance, RING, A_REST, B_REST, destOf, moveStack, viol, force(...a) { nextForced.push(...a); }, get turn() { return turn; },
    humanAct() { if (!pending) return false; const pd = pending; pending = null; if (pd.type === 'throw') pd.resolve(); else { const ps = legalPieces(0); const qi = Math.floor(Math.random() * queue.length); pd.resolve({ qi, p: ps[Math.floor(Math.random() * ps.length)] }); } return true; },
    setPieces(spec) { spec.forEach(([id, node, route]) => { pieces[id].node = node; pieces[id].route = route; }); render(); } };
  ui.onNew(newGame); newGame();
};
