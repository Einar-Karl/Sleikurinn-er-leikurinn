/* Memory Match */
Game.start = function (ui) {
  const { el, store, shuffle, sleep, fmtTime } = SEL;
  ui.rules(`<p><b>Goal:</b> find all the matching pairs using as few moves as possible.</p>
  <ul><li>Flip two cards per move. If they match they stay face up; if not, they flip back — remember where they were!</li>
  <li>Pick a size: 4×4 (8 pairs), 4×5 (10 pairs) or 6×6 (18 pairs).</li></ul>`);
  ui.css(`.mm{display:grid;gap:8px;width:min(100%,var(--mw));margin:0 auto;perspective:900px;user-select:none;-webkit-user-select:none}
  .mm button{aspect-ratio:1;border:0;padding:0;background:none;cursor:pointer;position:relative}
  .mm .in{position:absolute;inset:0;transition:transform .35s;transform-style:preserve-3d}
  .mm button.f .in,.mm button.m .in{transform:rotateY(180deg)}
  .mm .fa,.mm .ba{position:absolute;inset:0;border-radius:12px;display:grid;place-items:center;backface-visibility:hidden;-webkit-backface-visibility:hidden}
  .mm .ba{background:linear-gradient(135deg,var(--accent2),var(--accent));box-shadow:var(--shadow);color:rgba(255,255,255,.55);font-size:clamp(1rem,5vw,2rem)}
  .mm .fa{background:var(--bg2);transform:rotateY(180deg);font-size:var(--fs);box-shadow:var(--shadow);border:2px solid var(--line)}
  .mm button.m .fa{background:color-mix(in srgb,#43a047 22%,var(--bg2));border-color:#43a047}
  .mm button.shake .in{animation:mmS .3s}@keyframes mmS{25%{transform:rotateY(180deg) translateX(-4px)}75%{transform:rotateY(180deg) translateX(4px)}}`);
  ui.option('size', 'Size', [['4x4', '4 × 4 (easy)'], ['4x5', '4 × 5 (medium)'], ['6x6', '6 × 6 (hard)']], '4x4');
  const EM = ['🐶', '🐱', '🦊', '🐼', '🐸', '🦁', '🐵', '🐙', '🦄', '🐝', '🐧', '🐢', '🦋', '🐳', '🦉', '🐞', '🦀', '🍄', '🌵', '🍓'];
  const bd = el('div', { class: 'mm' }); ui.root.append(bd);
  let open, moves, matched, locked, total, my = 0, size;
  function newGame() {
    my++; size = ui.opt('size') || '4x4'; const [r, c] = size.split('x').map(Number); total = r * c / 2; open = []; moves = 0; matched = 0; locked = false; ui.live = false;
    const faces = shuffle(shuffle(EM.slice()).slice(0, total).flatMap(e => [e, e]));
    bd.innerHTML = ''; bd.style.gridTemplateColumns = `repeat(${c}, 1fr)`; bd.style.setProperty('--mw', (c * 112) + 'px'); bd.style.setProperty('--fs', c > 5 ? 'clamp(1.2rem,6vw,2.6rem)' : 'clamp(1.6rem,9vw,3.4rem)');
    faces.forEach((f, i) => { const b = el('button', { 'aria-label': 'Card ' + (i + 1) }); b.dataset.f = f; b.innerHTML = '<div class="in"><div class="ba">?</div><div class="fa">' + f + '</div></div>'; b.onclick = () => flip(b); bd.append(b); });
    ui.resetClock(); show(); ui.status('Flip two cards to find a pair.');
  }
  const best = () => store.get('mm.best.' + size, null);
  function show() { ui.showScore([['Moves', moves], ['Pairs', matched + '/' + total], ['Best', best() == null ? '–' : best()]]); }
  async function flip(b) {
    if (locked || b.classList.contains('f') || b.classList.contains('m')) return;
    ui.markLive(); ui.startClock(); b.classList.add('f'); open.push(b);
    if (open.length === 2) {
      moves++; locked = true; const [a, c] = open; open = []; const mine = my;
      if (a.dataset.f === c.dataset.f) { await sleep(300); if (mine !== my) return; a.classList.replace('f', 'm'); c.classList.replace('f', 'm'); matched++; locked = false; show(); if (matched === total) win(); }
      else { await sleep(850); if (mine !== my) return; a.classList.remove('f'); c.classList.remove('f'); locked = false; }
      show();
    }
  }
  function win() {
    ui.stopClock(); const t = Math.round(ui.elapsed()); const b = best(); const nb = b == null || moves < b; if (nb) store.set('mm.best.' + size, moves);
    ui.record(true); show();
    ui.win('You found them all! 🧠', `<p><b>${moves}</b> moves in ${fmtTime(t)}.${nb ? ' <b>New best!</b>' : ' Best: ' + b + ' moves.'}</p>`);
  }
  ui.onNew(newGame); newGame();
};
