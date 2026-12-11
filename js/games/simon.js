/* Simon — repeat the growing colour sequence (memory training) */
Game.start = function (ui) {
  const { el, sleep } = SEL; ui.rules('');
  ui.css(`.sm{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:min(100%,380px);aspect-ratio:1;margin:8px auto;padding:12px;background:#222;border-radius:50%/50%;box-shadow:var(--shadow)}
  .sm button{border:0;padding:0;cursor:pointer;opacity:.55;transition:opacity .08s,transform .08s;border-radius:18px}.sm button.lit{opacity:1;transform:scale(1.03);box-shadow:0 0 22px rgba(255,255,255,.7)}
  .sm button:nth-child(1){background:#2ea043;border-top-left-radius:100%}.sm button:nth-child(2){background:#d73a49;border-top-right-radius:100%}.sm button:nth-child(3){background:#e3b341;border-bottom-left-radius:100%}.sm button:nth-child(4){background:#2f6feb;border-bottom-right-radius:100%}`);
  ui.option('speed', 'Speed', [['700', 'Slow'], ['450', 'Normal'], ['300', 'Fast']], '450');
  const wrap = el('div', { class: 'sm' }); const pads = [0, 1, 2, 3].map(i => { const b = el('button', { 'aria-label': ['Green', 'Red', 'Yellow', 'Blue'][i], onclick: () => tap(i) }); wrap.append(b); return b; }); ui.root.append(wrap);
  let seq, pos, playing, gen = 0, best = 0, ac = null;
  const beep = i => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [262, 330, 392, 523][i]; g.gain.value = .08; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .18); } catch (e) { /* no audio */ } };
  const flash = async (i, ms) => { pads[i].classList.add('lit'); beep(i); await sleep(ms); pads[i].classList.remove('lit'); await sleep(ms / 3); };
  function newGame() { gen++; seq = []; pos = 0; playing = false; ui.live = false; ui.status('Press a colour — or tap Start by pressing any pad.'); render(); setTimeout(() => next(gen), 600); }
  const render = () => ui.showScore([['Round', seq.length], ['Longest', best]]);
  async function next(g) {
    seq.push(Math.floor(Math.random() * 4)); pos = 0; playing = true; render(); ui.status('Watch…'); const ms = +ui.opt('speed') || 450;
    for (const i of seq) { if (g !== gen) return; await flash(i, ms); } if (g !== gen) return; playing = false; ui.status('Your turn — repeat the sequence.');
  }
  async function tap(i) {
    if (playing || !seq.length) return; ui.markLive(); pads[i].classList.add('lit'); beep(i); setTimeout(() => pads[i].classList.remove('lit'), 140);
    if (seq[pos] !== i) { const score = seq.length - 1; best = Math.max(best, score); render(); ui.record(false, { metric: score, label: 'Longest sequence' }); ui.lose('Wrong colour', `<p>You remembered <b>${score}</b> in a row.</p>`); playing = true; return; }
    pos++; if (pos === seq.length) { playing = true; const g = gen; await sleep(500); if (g === gen) next(g); }
  }
  window.__sm = { get seq() { return seq; }, tap, get playing() { return playing; } };
  ui.onNew(newGame); newGame();
};
