/* Go-Stop (Matgo, 고스톱) — simplified two-player rules */
Game.start = function (ui) {
  const { el, shuffle, sleep } = SEL;
  const D = HW.DECK;
  ui.rules(`<p><b>Matgo</b> is the two-player version of Korea's favourite Hwatu game. This is a simplified version of the usual house rules.</p>
  <ul><li>48 flower cards, 12 months × 4. Each player gets 10 cards; 6 lie face-up on the floor.</li>
  <li><b>Your turn:</b> play one card from your hand. If a floor card has the <b>same month</b>, you capture both (if two floor cards match, you choose). Then the top card of the deck is flipped and does the same.</li>
  <li><b>Special:</b> <i>Ppeok (뻑)</i> – your hand card and the flipped card both match the same single floor card: all three stay put. Capturing a month with all four cards, <i>Jjok</i> (flipped card pairs the card you just put down), or <i>Sweep (쓸)</i> (clearing the floor) each steal <b>1 junk (피)</b> from your opponent.</li>
  <li><b>Scoring</b> (captured cards): Gwang 光 (3 = 3 pts, 3 with the Rain card = 2, 4 = 4, 5 = 15) · Yeol 열끗 animals (5+ = 1 pt, +1 each extra; Godori — the three birds — 5 pts) · Tti 띠 ribbons (5+ = 1 pt, +1 each extra; red/blue/grass sets of three = 3 pts each) · Pi 피 junk (10+ = 1 pt, +1 each extra; double-junk counts 2).</li>
  <li>With <b>7 points or more</b> you may call <b>Go</b> (keep playing for more — +1 point for your 1st and 2nd Go, ×2 for each Go after) or <b>Stop</b> (win now). Careful: if the opponent overtakes you after a Go, you pay double.</li>
  <li>Payout is multiplied ×2 for each of: opponent has no Gwang (광박), opponent has fewer than 6 junk (피박), opponent had called Go (고박). If the cards run out and nobody called Go, the hand is a draw.</li></ul>`);
  ui.css(HW.CSS + `.gs{background:radial-gradient(ellipse at 50% 35%,#a22d2d 0%,#6e1b1b 100%);border-radius:16px;padding:10px;color:#fff;box-shadow:inset 0 0 40px rgba(0,0,0,.4)}
  .gs .rowb{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center}
  .gs .nm{font-weight:700;font-size:.85rem;background:rgba(0,0,0,.3);border-radius:999px;padding:2px 12px}
  .gs .nm.turn{background:#ffd54a;color:#222}
  .gs .opph{display:flex;justify-content:center;min-height:50px;margin:4px 0}
  .gs .caps{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:center;font-size:.78rem;margin:4px 0;min-height:30px}
  .gs .cg{display:flex;align-items:center;gap:4px;background:rgba(0,0,0,.2);border-radius:8px;padding:2px 6px}
  .gs .cg .cards{display:flex}
  .gs .cg .cards .hw{margin-left:-14px}.gs .cg .cards .hw:first-child{margin-left:0}
  .gs .floorw{background:rgba(0,0,0,.18);border-radius:12px;padding:8px;margin:8px 0;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}
  .gs .floor{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:90px;flex:1}
  .gs .deck{position:relative;text-align:center;font-size:.78rem}
  .gs .flip{display:flex;gap:6px;align-items:center;margin-top:4px;justify-content:center;min-height:20px}
  .gs .msg{text-align:center;font-weight:600;min-height:2.4em;margin:6px 0;line-height:1.3}
  .gs .hand{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:6px 0}
  .gs .hand .hw{cursor:pointer}.gs .hand .hw:hover{transform:translateY(-6px)}
  .gs .gsb{display:flex;gap:12px;justify-content:center;margin:6px 0;min-height:44px}
  .gs .gsb .btn{font-size:1.1rem;padding:8px 22px}`);
  const root = el('div', { class: 'gs' }); ui.root.append(root);
  const oppName = el('div', { class: 'nm', text: 'Computer 컴퓨터' }), oppHand = el('div', { class: 'opph' }), oppCaps = el('div', { class: 'caps' });
  const floorEl = el('div', { class: 'floor' }), deckEl = el('div', { class: 'deck' }), floorW = el('div', { class: 'floorw' }, floorEl, deckEl);
  const msg = el('div', { class: 'msg' }), meCaps = el('div', { class: 'caps' }), meName = el('div', { class: 'nm', text: 'You 당신' }), handEl = el('div', { class: 'hand' }), btns = el('div', { class: 'gsb' });
  root.append(el('div', { class: 'rowb' }, oppName), oppHand, oppCaps, floorW, msg, meCaps, handEl, btns, el('div', { class: 'rowb' }, meName));
  let g = 0, hands, floor, deck, caps, go, goBase, pending = null, over = false, turn = 0, flipped = null, ppeok = new Set(), logLines = [];
  const NAME = ['You', 'The computer'];
  const cancelable = ms => { const my = g; return sleep(ms).then(() => { if (my !== g) throw 'cancel'; }); };
  const val = c => (c.kind === 'G' ? 5 : c.kind === 'Y' ? 3 : c.kind === 'T' ? 2.5 : c.kind === 'D' ? 2 : 1);
  const piSum = a => a.reduce((s, c) => s + c.pi, 0);
  function scoreOf(a) {
    const gw = a.filter(c => c.kind === 'G'), ye = a.filter(c => c.kind === 'Y'), ti = a.filter(c => c.kind === 'T'); const out = { items: [], total: 0 };
    const add = (n, t) => { out.total += n; out.items.push(t + ' +' + n); };
    if (gw.length === 3) add(gw.some(c => c.bi) ? 2 : 3, 'Gwang'); else if (gw.length === 4) add(4, 'Gwang'); else if (gw.length === 5) add(15, 'Gwang');
    if (ye.length >= 5) add(ye.length - 4, 'Yeol'); if (ye.filter(c => c.bird).length === 3) add(5, 'Godori');
    if (ti.length >= 5) add(ti.length - 4, 'Tti'); [['h', 'Hongdan'], ['b', 'Cheongdan'], ['c', 'Chodan']].forEach(([s, n]) => { if (ti.filter(c => c.sub === s).length === 3) add(3, n); });
    const ps = piSum(a); if (ps >= 10) add(ps - 9, 'Pi');
    out.gwangN = gw.length; out.pi = ps; return out;
  }
  function capHTML(a, who) {
    const wrap = []; const grp = [['G', '光'], ['Y', '열끗'], ['T', '띠']];
    return { grp, a };
  }
  function renderCaps(box, a, mine) {
    box.innerHTML = ''; const sc = scoreOf(a);
    [['G', '光'], ['Y', '열끗'], ['T', '띠']].forEach(([k, l]) => { const cs = a.filter(c => c.kind === k); if (!cs.length) return; const grp = el('div', { class: 'cg' }, el('b', { text: l + ' ' + cs.length })); const w = el('div', { class: 'cards' }); cs.forEach(c => { const e = HW.cardEl(c, { small: true }); e.style.setProperty('--cw', '28px'); w.append(e); }); grp.append(w); box.append(grp); });
    box.append(el('div', { class: 'cg' }, el('b', { text: '피 ' + sc.pi }))); box.append(el('div', { class: 'cg', style: 'background:rgba(255,213,74,.25)' }, el('b', { text: 'Score ' + sc.total + (go[mine ? 0 : 1] ? ' · Go ×' + go[mine ? 0 : 1] : '') })));
  }
  function render() {
    floorEl.innerHTML = ''; const need = pending && pending.type === 'floor' ? pending.cands : [];
    floor.forEach(c => { const e = HW.cardEl(c); e.style.setProperty('--cw', '50px'); if (need.includes(c)) { e.classList.add('match'); e.onclick = () => { const p = pending; pending = null; p.resolve(c); }; } floorEl.append(e); });
    if (!floor.length) floorEl.append(el('span', { text: '(empty)', style: 'opacity:.6' }));
    deckEl.innerHTML = ''; const b = HW.back(); b.style.setProperty('--cw', '50px'); deckEl.append(b, el('div', { text: 'Deck ' + deck.length }));
    const fl = el('div', { class: 'flip' }); if (flipped) { const e = HW.cardEl(flipped, { small: true }); e.style.setProperty('--cw', '34px'); fl.append(e, el('span', { text: 'flipped' })); } deckEl.append(fl);
    oppHand.innerHTML = ''; hands[1].forEach((_, i) => { const b2 = HW.back({ small: true }); b2.style.setProperty('--cw', '30px'); if (i) b2.style.marginLeft = '-12px'; oppHand.append(b2); });
    renderCaps(oppCaps, caps[1], false); renderCaps(meCaps, caps[0], true);
    handEl.innerHTML = ''; const canPick = pending && pending.type === 'hand';
    hands[0].forEach(c => { const e = HW.cardEl(c); e.style.setProperty('--cw', (root.clientWidth < 420 ? 40 : 54) + 'px'); if (canPick) { e.classList.toggle('pick', floor.some(f => f.m === c.m)); e.onclick = () => { const p = pending; pending = null; p.resolve(c); }; } else e.style.cursor = 'default'; handEl.append(e); });
    oppName.textContent = 'Computer 컴퓨터 · ' + hands[1].length + ' cards'; oppName.classList.toggle('turn', turn === 1 && !over); meName.classList.toggle('turn', turn === 0 && !over);
    ui.showScore([['Your score', scoreOf(caps[0]).total], ['Computer', scoreOf(caps[1]).total], ['Deck', deck.length]]);
  }
  new ResizeObserver(() => { if (hands) render(); }).observe(root);
  const say = t => { msg.textContent = t; };
  function take(p, cards) { cards.forEach(c => { const i = floor.indexOf(c); if (i >= 0) floor.splice(i, 1); caps[p].push(c); }); }
  function steal(p) { const o = caps[1 - p]; if (!o.length) return false; const cand = o.filter(c => c.kind === 'P'); const c = cand.length ? cand[0] : o.find(c => c.kind === 'D'); if (!c) return false; o.splice(o.indexOf(c), 1); caps[p].push(c); return true; }
  function chooseFloor(p, cands) {
    if (p === 1) return Promise.resolve(cands.reduce((b, c) => (val(c) > val(b) ? c : b)));
    return new Promise((resolve, reject) => { pending = { type: 'floor', cands, resolve, reject }; say('Two cards match — choose which to take'); render(); });
  }
  function aiHand() {
    let best = null, bs = -1e9; hands[1].forEach(c => { const ms = floor.filter(f => f.m === c.m); let s; if (ms.length === 0) s = -val(c) * 0.6; else if (ms.length === 3) s = 30; else s = val(c) + Math.max(...ms.map(val)) + 2; if (ms.length === 0 && floor.filter(f => f.m === c.m).length === 0 && deck.length && hands[0].some(h => h.m === c.m)) s -= 1; s += Math.random() * 0.5; if (s > bs) { bs = s; best = c; } }); return best;
  }
  async function playTurn(p) {
    turn = p; flipped = null; let h = null, stag = null, placed = false, st = 0; const gotNames = [];
    if (hands[p].length) {
      if (p === 0) { say('Your turn — play a card from your hand. Highlighted cards match the floor.'); h = await new Promise((resolve, reject) => { pending = { type: 'hand', resolve, reject }; render(); }); pending = null; } else { say('Computer is thinking…'); render(); await cancelable(800); h = aiHand(); }
      hands[p].splice(hands[p].indexOf(h), 1);
      const ms = floor.filter(f => f.m === h.m);
      say((p === 0 ? 'You play ' : 'Computer plays ') + h.m + HW.FLOWER[h.m - 1]); 
      if (ms.length === 0) { floor.push(h); placed = true; } else if (ms.length === 1) { floor.push(h); stag = { h, w: ms[0] }; } else if (ms.length === 2) { floor.push(h); const ch = await chooseFloor(p, ms); pending = null; stag = { h, w: ch }; } else { take(p, [h, ...ms]); st++; gotNames.push('all four of month ' + h.m); }
      render(); await cancelable(650);
    }
    if (deck.length) {
      const d = deck.pop(); flipped = d; say((p === 0 ? 'You flip ' : 'Computer flips ') + d.m + HW.FLOWER[d.m - 1]); render(); await cancelable(750);
      const sameAsStaged = stag && d.m === stag.h.m;
      if (sameAsStaged) {
        const others = floor.filter(f => f.m === d.m && f !== stag.h && f !== stag.w);
        if (others.length === 0) { floor.push(d); ppeok.add(d.m); gotNames.push('PPEOK 뻑!'); stag = null; }
        else { floor.push(d); take(p, [stag.h, stag.w, d, others[0]]); st++; gotNames.push('four of a kind'); stag = null; }
      } else {
        if (stag) { take(p, [stag.h, stag.w]); stag = null; }
        const ms = floor.filter(f => f.m === d.m);
        if (ms.length === 0) floor.push(d);
        else if (ms.length === 1) { if (placed && ms[0] === h) { st++; gotNames.push('JJOK 쪽'); } take(p, [d, ms[0]]); }
        else if (ms.length === 2) { floor.push(d); const ch = await chooseFloor(p, ms); pending = null; take(p, [d, ch]); }
        else { take(p, [d, ...ms]); st++; gotNames.push('four of a kind'); }
      }
    } else if (stag) { take(p, [stag.h, stag.w]); stag = null; }
    render();
    if (!floor.length && (hands[0].length + hands[1].length > 0 || deck.length)) { st++; gotNames.push('SWEEP 쓸!'); }
    let stolen = 0; for (let i = 0; i < st; i++) if (steal(p)) stolen++;
    const sc = scoreOf(caps[p]); say((p === 0 ? 'You' : 'The computer') + (gotNames.length ? ' — ' + gotNames.join(', ') + (stolen ? ' (steals ' + stolen + ' junk)' : '') : ' — turn done') + '.');
    render(); await cancelable(700); flipped = null; render();
    return sc.total;
  }
  function askGoStop(p, score) {
    if (p === 1) { const left = hands[1].length; const lead = score - scoreOf(caps[0]).total; const goIt = left >= 2 && go[1] < 2 && (score >= 9 ? Math.random() < 0.35 : Math.random() < 0.55) && lead >= 0; return Promise.resolve(goIt ? 'go' : 'stop'); }
    return new Promise((resolve, reject) => {
      btns.innerHTML = ''; say('You have ' + score + ' points! Go (keep playing) or Stop (win now)?');
      btns.append(el('button', { class: 'btn primary', text: 'Go! 고', onclick: () => { btns.innerHTML = ''; pending = null; resolve('go'); } }), el('button', { class: 'btn', text: 'Stop 스톱', onclick: () => { btns.innerHTML = ''; pending = null; resolve('stop'); } }));
      pending = { type: 'gostop', resolve, reject };
    });
  }
  function settle(w, reason) {
    over = true; turn = -1; render(); const l = 1 - w; const sc = scoreOf(caps[w]); const lsc = scoreOf(caps[l]); let pts = sc.total + Math.min(go[w], 2); let mult = 1; const bak = [];
    if (go[w] >= 3) { mult *= Math.pow(2, go[w] - 2); bak.push('Go ×' + go[w]); }
    if (sc.gwangN >= 3 && lsc.gwangN === 0) { mult *= 2; bak.push('Gwang-bak ×2'); }
    if (sc.pi >= 10 && lsc.pi > 0 && lsc.pi < 6) { mult *= 2; bak.push('Pi-bak ×2'); }
    if (go[l] > 0) { mult *= 2; bak.push('Go-bak ×2'); }
    const total = pts * mult; const won = w === 0;
    ui.record(won, { metric: won ? total : null, label: 'Best score', onlyWin: true });
    const html = `<p>${NAME[w]} win${w === 0 ? '' : 's'} with <b>${sc.total}</b> point${sc.total === 1 ? '' : 's'}${go[w] ? ' + Go bonus ' + Math.min(go[w], 2) : ''}.</p><p>${sc.items.join(' · ') || ''}</p>${bak.length ? '<p>' + bak.join(', ') + '</p>' : ''}<p>Payout: <b>${total}</b> point${total === 1 ? '' : 's'}.</p>`;
    say(NAME[w] + ' ' + (w ? 'wins' : 'win') + ' — ' + total + ' points!'); (won ? ui.win('You win! 🌸 ' + total + ' pts', html) : ui.lose('The computer wins (' + total + ' pts)', html));
  }
  async function newGame() {
    g++; const my = g; if (pending) { pending.reject && pending.reject('cancel'); pending = null; } btns.innerHTML = '';
    over = false; ui.live = false; turn = 0; flipped = null; ppeok = new Set(); go = [0, 0]; goBase = [6, 6]; caps = [[], []]; msg.textContent = '';
    for (;;) { const d = shuffle(D.map(c => ({ ...c }))); hands = [d.splice(0, 10), d.splice(0, 10)]; floor = d.splice(0, 6); deck = d; const cnt = {}; floor.forEach(c => { cnt[c.m] = (cnt[c.m] || 0) + 1; }); if (!Object.values(cnt).some(n => n >= 3)) break; }
    const so = (a, b) => a.m - b.m || a.id - b.id; hands.forEach(h => h.sort(so)); render();
    try { await loop(my); } catch (e) { if (e !== 'cancel') console.error(e); }
  }
  async function loop(my) {
    ui.markLive(); let p = 0;
    while (hands[0].length || hands[1].length) {
      const total = await playTurn(p);
      if (total >= 7 && total > goBase[p]) {
        if (!hands[0].length && !hands[1].length) { return settle(p); }
        const ch = await askGoStop(p, total);
        if (ch === 'stop') return settle(p);
        go[p]++; goBase[p] = total; say((p === 0 ? 'You call' : 'Computer calls') + ' GO! (' + go[p] + ')'); render(); await cancelable(900);
      }
      p = 1 - p;
    }
    const cand = [0, 1].filter(i => go[i] > 0); if (cand.length) return settle(cand.sort((a, b) => scoreOf(caps[b]).total - scoreOf(caps[a]).total)[0]);
    over = true; turn = -1; render(); ui.record(false); say('Draw — nobody won this hand.'); ui.lose('Draw (나가리)', '<p>The cards ran out and nobody called Go. Play again!</p>');
  }
  window.__T = { get hands() { return hands; }, get floor() { return floor; }, get deck() { return deck; }, get caps() { return caps; }, get over() { return over; }, get pending() { return pending; }, scoreOf, D, get go() { return go; },
    total() { return hands[0].length + hands[1].length + floor.length + deck.length + caps[0].length + caps[1].length + (flipped && !floor.includes(flipped) && !caps[0].includes(flipped) && !caps[1].includes(flipped) ? 0 : 0); },
    humanAct() { if (!pending) return false; const p = pending; if (p.type === 'hand') { pending = null; p.resolve(hands[0][Math.floor(Math.random() * hands[0].length)]); } else if (p.type === 'floor') { pending = null; p.resolve(p.cands[Math.floor(Math.random() * p.cands.length)]); } else if (p.type === 'gostop') { btns.innerHTML = ''; pending = null; p.resolve(Math.random() < .5 ? 'go' : 'stop'); } return true; },
    scenario(s, who) { g++; if (pending) { const q = pending; pending = null; q.reject && q.reject('cancel'); } btns.innerHTML = ''; over = false; ui.live = false; ppeok = new Set(); flipped = null; goBase = [6, 6]; hands = s.hands; floor = s.floor; deck = s.deck; caps = s.caps; go = s.go || [0, 0]; render();
      return (async () => { try { const t = await playTurn(who || 0); if (t >= 7 && t > goBase[who || 0]) { const ch = await askGoStop(who || 0, t); if (ch === 'stop') return settle(who || 0); go[who || 0]++; } } catch (e) { if (e !== 'cancel') throw e; } })(); },
    setState(s) { hands = s.hands; floor = s.floor; deck = s.deck; caps = s.caps; go = s.go || [0, 0]; } };
  ui.onNew(newGame); newGame();
};
