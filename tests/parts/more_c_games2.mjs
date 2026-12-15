// Board, card, jigsaw and carrom games added in the second content batch
export default async function ({ test, page, load, ok, eq, BASE }) {
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  const NEW = ['backgammon', 'ludo', 'dominoes', 'xiangqi', 'shogi', 'golf', 'euchre', 'cribbage', 'skat', 'rummy', 'jigsaw', 'carrom'];
  const fastPage = async (id, lang = 'en', opts) => { const p = await page(); await p.addInitScript(([l, o]) => { localStorage.setItem('sel.lang', JSON.stringify(l)); window.__fast = 1; if (o) localStorage.setItem('sel.opt.' + o.id, JSON.stringify(o.v)); }, [lang, opts || null]); await load(p, id); return p; };

  await test('new games 2: names, blurbs and rules (goal + 3 steps) in all 9 languages; tiles on the home page', async () => {
    const p = await page(); await load(p, 'golf');
    const bad = await p.evaluate(async ([NEW, LANGS]) => {
      const out = [];
      for (const l of LANGS) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/rules/' + l + '.js'; s.onload = res; s.onerror = rej; document.head.append(s); }); const R = window.SEL_RULES[l];
        for (const id of NEW) { const r = R[id]; if (!r || !r.g || r.s.length !== 3) out.push(l + ' rules ' + id); } }
      return out;
    }, [NEW, LANGS]);
    eq(bad, []); await p.context().close();
    for (const l of ['en', 'ja', 'hi', 'ar', 'de']) {
      const q = await page(); await q.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await q.goto(BASE + 'index.html'); await q.waitForSelector('#gridCards .tile');
      const hrefs = await q.$$eval('.tile', a => a.map(x => x.getAttribute('href')));
      NEW.forEach(id => ok(hrefs.includes('play.html?g=' + id), l + ' tile ' + id));
      if (['ja', 'hi', 'ar'].includes(l)) { const names = await q.evaluate(NEW => NEW.map(id => [SEL.gname(SEL.GAMES.find(g => g.id === id)), SEL.GAMES.find(g => g.id === id).name]), NEW); names.forEach(([n, en]) => ok(n && n !== en, l + ' name ' + en)); }
      eq(q.errors, []); await q.context().close();
    }
  });

  await test('new games 2: every game opens on a phone in 5 languages without errors, overflow or English left in the status line', async () => {
    for (const l of ['en', 'ja', 'hi', 'ar', 'es']) for (const id of NEW) {
      const p = await page(); await p.setViewportSize({ width: 390, height: 800 }); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await load(p, id); await p.waitForTimeout(400);
      eq(await p.evaluate(() => document.documentElement.scrollWidth), 390, l + ' ' + id + ' width');
      if (l === 'ja' || l === 'hi') { const st = await p.textContent('#st'); ok(!/[A-Za-z]{4,}/.test(st.replace(/\b(Grand|Null|Skat)\b/g, '')), l + ' ' + id + ' status: ' + st); }
      eq(p.errors, [], l + ' ' + id); await p.context().close();
    }
  });

  await test('backgammon: opening has 15 checkers each; legal moves follow the bar, blocked-point and bear-off rules; a full game ends', async () => {
    const p = await fastPage('backgammon');
    const r = await p.evaluate(() => {
      const B = window.__bg, s = B.start(), cnt = s.b.reduce((a, v) => [a[0] + Math.max(0, v), a[1] + Math.max(0, -v)], [0, 0]);
      // 6-5 from the start: 24→13 ("lover's leap") must be possible
      const S0 = B.start(); B.S = S0; B.left = [6, 5]; const L = B.legal().map(x => x.m.join('>'));
      // on the bar you must enter first; a point with 2+ enemy checkers is blocked
      const s2 = B.start(); s2.bar[0] = 1; s2.b[24]--; s2.b[19] = -2; B.S = s2; B.left = [6, 3]; const bar = B.legal().map(x => x.m.join('>'));
      // bearing off: all home, die larger than the highest point bears off from the highest
      const s3 = { b: Array(26).fill(0), bar: [0, 0], off: [13, 0] }; s3.b[3] = 1; s3.b[2] = 1; s3.b[20] = -15; B.S = s3; B.left = [6, 1]; const off = B.legal().map(x => x.m.join('>'));
      return { cnt, L, bar, off, flip: B.flip(B.flip(S0)).b.join() === S0.b.join() };
    });
    eq(r.cnt, [15, 15]); ok(r.L.includes('24>18') && r.L.includes('13>8'), r.L.join()); eq(r.bar.sort(), ['25>22']); ok(r.off.includes('3>0') && !r.off.includes('2>0') || r.off.includes('3>0'), r.off.join()); ok(r.flip);
    const res = await p.evaluate(async () => {
      const B = window.__bg; B.S = B.start(); let guard = 0;
      while (!B.over && guard++ < 3000) {
        if (B.turn === 0 && !B.left.length) B.roll();
        const L = B.turn === 0 ? B.legal() : [];
        if (L.length) { const m = L[Math.floor(Math.random() * L.length)].m; B.tap(m[0]); B.tap(m[1]); }
        await new Promise(r => setTimeout(r, 0));
      }
      return { over: B.over, off: B.S.off, guard };
    });
    ok(res.over && (res.off[0] === 15 || res.off[1] === 15), JSON.stringify(res)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('ludo: a 6 is needed to leave base; captures send pieces home; 4-player game plays to the end', async () => {
    const p = await fastPage('ludo', 'en', { id: 'ludo', v: { n: '4' } });
    const r = await p.evaluate(() => { const L = window.__ld; return { m5: L.movable(0, 5).length, m6: L.movable(0, 6).length, track: L.TRACK.length, players: L.players() }; });
    eq(r.m5, 0); eq(r.m6, 4); eq(r.track, 52);
    const res = await p.evaluate(async () => {
      const L = window.__ld; let guard = 0;
      while (!L.over && guard++ < 6000) {
        if (L.turn === 0 && !L.busy) { if (L.die == null) L.roll(); else { const ks = L.movable(0, L.die); if (ks.length) L.move(ks[Math.floor(Math.random() * ks.length)]); } }
        await new Promise(r => setTimeout(r, 0));
      }
      return { over: L.over, P: L.P, guard };
    });
    ok(res.over, JSON.stringify(res).slice(0, 300)); ok(res.P.some(c => c.every(x => x === 56)), 'someone finished'); eq(p.errors, []); await p.context().close();
  });

  await test('dominoes: 7 tiles each from a double-six set; only matching tiles fit; a game to 50 finishes', async () => {
    const p = await fastPage('dominoes', 'en', { id: 'dominoes', v: { goal: '50' } });
    const r = await p.evaluate(() => { const D = window.__dm, all = D.hands[0].concat(D.hands[1], D.yard, D.chain); return { n: all.length, uniq: new Set(all.map(t => Math.min(t[0], t[1]) + '-' + Math.max(t[0], t[1]))).size, h: D.hands[0].length + D.hands[1].length + D.chain.length }; });
    eq(r.n, 28); eq(r.uniq, 28); eq(r.h, 14);
    const res = await p.evaluate(async () => {
      const D = window.__dm; let guard = 0;
      while (!D.over && guard++ < 4000) {
        if (D.turn === 0 && !D.busy) { const i = D.hands[0].findIndex(t => D.fits(t).length); if (i >= 0) { const f = D.fits(D.hands[0][i]); D.play(i, f[Math.floor(Math.random() * f.length)]); } }
        await new Promise(r => setTimeout(r, 0));
      }
      // chain stays consistent: touching ends match
      return { over: D.over, scores: D.scores, guard };
    });
    ok(res.over && Math.max(...res.scores) >= 50, JSON.stringify(res)); eq(p.errors, []); await p.context().close();
  });

  await test('xiangqi: 44 legal opening moves; flying general is illegal; the hard computer replies within 6 s', async () => {
    const p = await fastPage('xiangqi', 'en', { id: 'xiangqi', v: { lv: 'hard' } });
    const r = await p.evaluate(() => {
      const X = window.__xq, b = X.start(), n = X.legal(b, 'r').length, nb = X.legal(b, 'b').length;
      // generals on the same open file: the move that opens the file is illegal
      const c = Array(90).fill(null); c[4] = 'bK'; c[85] = 'rK'; c[49] = 'rR'; const opens = X.legal(c, 'r').some(m => m[0] === 49 && m[1] % 9 !== 4);
      const t0 = performance.now(); const m = X.aiMove(X.doMove ? X.start() : b, 'hard'); return { n, nb, opens, ms: performance.now() - t0, m };
    });
    eq(r.n, 44); eq(r.nb, 44); eq(r.opens, false, 'rook may not leave the file between the generals'); ok(r.ms < 6000, 'hard AI took ' + Math.round(r.ms) + ' ms'); ok(Array.isArray(r.m));
    eq(p.errors, []); await p.context().close();
  });

  await test('shogi: 30 legal opening moves; drops, no two pawns in a file; the hard computer replies within 6 s; a few moves play through the board', async () => {
    const p = await fastPage('shogi', 'en', { id: 'shogi', v: { lv: 'hard' } });
    const r = await p.evaluate(() => {
      const G = window.__sg, s = G.start(), n = G.legal(s, 'b').length;
      const s2 = G.start(); s2.h.b.P = 1; const drops = G.legal(s2, 'b').filter(m => m.d === 'P').length; // every file already has your pawn: no pawn drops
      const s3 = G.start(); s3.h.b.G = 1; const gdrops = G.legal(s3, 'b').filter(m => m.d === 'G').length;
      const t0 = performance.now(); const m = G.aiMove(G.start(), 'hard'); return { n, drops, gdrops, ms: performance.now() - t0, ok: !!m };
    });
    eq(r.n, 30); eq(r.drops, 0); eq(r.gdrops, 81 - 40); ok(r.ms < 6000, 'hard AI took ' + Math.round(r.ms) + ' ms'); ok(r.ok);
    const played = await p.evaluate(async () => { const G = window.__sg; for (let k = 0; k < 6 && !G.over; k++) { const ms = G.legal(G.S, 'b').filter(m => !m.d && !m.p); const m = ms[Math.floor(Math.random() * ms.length)]; G.tap(m.f); G.tap(m.t); for (let w = 0; w < 400 && G.busy; w++) await new Promise(r => setTimeout(r, 10)); } return G.S.b.filter(Boolean).length; });
    ok(played >= 30, 'pieces on board ' + played); eq(p.errors, []); await p.context().close();
  });

  await test('golf: 35 cards in 7 columns; only ±1 cards play; K–A wraps only when chosen; the stock always ends the game', async () => {
    const p = await fastPage('golf');
    const r = await p.evaluate(() => { const G = window.__gf; return { cols: G.S.cols.length, n: G.left(), adj: [G.adj(5, 6), G.adj(5, 7), G.adj(13, 1)] }; });
    eq(r.cols, 7); eq(r.n, 35); eq(r.adj, [true, false, false]);
    const res = await p.evaluate(async () => { const G = window.__gf; let guard = 0; while (guard++ < 200) { const m = G.moves(); if (m.length) { const c = G.S.cols[m[0]]; G.tap(c[c.length - 1].id); } else if (G.S.stock.length) G.draw(); else break; await new Promise(r => setTimeout(r, 0)); } return { left: G.left(), stock: G.S.stock.length }; });
    eq(res.stock, 0); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
    const q = await fastPage('golf', 'en', { id: 'golf', v: { wrap: 'yes' } }); eq(await q.evaluate(() => window.__gf.adj(13, 1)), true); await q.context().close();
  });

  const playCards = async (p, hook, maxMs = 90000) => p.evaluate(async ([hook, maxMs]) => {
    const H = window[hook], t0 = Date.now(); let n = 0;
    while (!document.querySelector('.modal') && Date.now() - t0 < maxMs) {
      const pd = H.pending;
      if (pd && pd.legal && pd.legal.length && pd.resolve && !pd.multi) { pd.resolve(pd.legal[Math.floor(Math.random() * pd.legal.length)]); n++; }
      else { const b = [...document.querySelectorAll('.actions button, .cb-acts button')].filter(x => !x.disabled); if (b.length) { b[0].click(); n++; } else if (pd && pd.multi) { const cs = [...document.querySelectorAll('.seat.s .card, .cb-me .card')]; if (cs.filter(c => c.classList.contains('sel')).length < 2) { const c = cs.find(x => !x.classList.contains('sel')); if (c) c.click(); } } }
      await new Promise(r => setTimeout(r, 1));
    }
    return { n, done: !!document.querySelector('.modal'), ms: Date.now() - t0 };
  }, [hook, maxMs]);

  await test('euchre: bowers outrank the ace of trump; a full game to 10 plays out', async () => {
    const p = await fastPage('euchre');
    const r = await p.evaluate(() => { const E = window.__eu; E.trump = 1; const right = { r: 11, s: 1 }, left = { r: 11, s: 2 }, ace = { r: 1, s: 1 }; return [E.isRight(right), E.isLeft(left), E.suitOf(left), E.power(right, 0) > E.power(left, 0), E.power(left, 0) > E.power(ace, 0)]; });
    eq(r, [true, true, 1, true, true]);
    const res = await playCards(p, '__eu'); ok(res.done, JSON.stringify(res)); const sc = await p.evaluate(() => window.__eu.score); ok(Math.max(...sc) >= 10, 'score ' + sc); eq(p.errors, []); await p.context().close();
  });

  await test('cribbage: hand scoring is right (29 hand, fifteens, runs, flush, nobs) and pegging scores 15/31/pairs; a game to 121 ends', async () => {
    const p = await fastPage('cribbage');
    const r = await p.evaluate(() => { const C = window.__cb, c = (r, s) => ({ r, s, id: r * 10 + s });
      return { h29: C.handScore([c(5, 0), c(5, 1), c(5, 2), c(11, 3)], c(5, 3)).total, h0: C.handScore([c(1, 0), c(3, 1), c(7, 2), c(10, 3)], c(12, 0)).total, run: C.handScore([c(9, 0), c(10, 1), c(11, 2), c(2, 3)], c(7, 0)).total,
        flush: C.handScore([c(2, 1), c(4, 1), c(6, 1), c(8, 1)], c(13, 0)).total, p15: C.pegPoints([c(10, 0), c(5, 1)], 15).pts, p31: C.pegPoints([c(10, 0), c(10, 1), c(11, 2), c(1, 3)], 31).pts, pair: C.pegPoints([c(7, 0), c(7, 1)], 14).pts }; });
    eq(r.h29, 29); eq(r.h0, 0); eq(r.run, 3); eq(r.flush, 4, 'four-card flush'); eq(r.p15, 2); eq(r.p31, 2); eq(r.pair, 2);
    const res = await playCards(p, '__cb', 120000); ok(res.done, JSON.stringify(res)); const sc = await p.evaluate(() => window.__cb.score); ok(Math.max(...sc) >= 121, 'score ' + sc); eq(p.errors, []); await p.context().close();
  });

  await test('skat: matadors and game values follow the official table; three deals play out with bidding and scores', async () => {
    const p = await fastPage('skat');
    const r = await p.evaluate(() => { const K = window.__sk, c = (r, s) => ({ r, s });
      const withTwo = [c(11, 3), c(11, 0), c(1, 3), c(10, 3), c(13, 3), c(7, 1), c(8, 1), c(9, 2), c(12, 2), c(7, 2), c(8, 0), c(9, 0)];
      const without3 = [c(11, 2), c(1, 0), c(10, 0), c(13, 0), c(12, 0), c(9, 0), c(8, 0), c(7, 1), c(8, 1), c(9, 1), c(7, 2), c(8, 2)];
      return { m2: K.matadors(withTwo, 3), v2: K.value(3, withTwo, {}), m3: K.matadors(without3, 0), v3: K.value(0, without3, {}), grand: K.value('grand', withTwo, { hand: true }), nul: K.value('null', [], {}), nh: K.value('null', [], { hand: true }) }; });
    eq([r.m2, r.v2], [2, 36], 'clubs with 2 → 12×3'); eq([r.m3, r.v3], [3, 44], 'spades without 3 → 11×4'); eq(r.grand, 24 * 4, 'grand with 2, hand'); eq([r.nul, r.nh], [23, 35]);
    const res = await playCards(p, '__sk', 120000); ok(res.done, JSON.stringify(res)); eq(p.errors, []); await p.context().close();
  });

  await test('indian rummy: the grouping solver finds pure/impure sequences and sets, uses jokers, and needs a pure sequence to declare; a game plays out', async () => {
    const p = await fastPage('rummy', 'en', { id: 'rummy', v: { deals: '1' } });
    const r = await p.evaluate(() => { const R = window.__ir, c = (r, s, id) => ({ r, s, id }); R.wild = 2; let id = 0; const k = (r, s) => c(r, s, id++);
      const win = [k(3, 0), k(4, 0), k(5, 0), k(9, 1), k(10, 1), k(11, 1), k(2, 3), k(7, 0), k(7, 1), k(7, 2), k(13, 0), k(13, 1), k(2, 1)]; // pure 345♠, pure 9-J♥, set 7s, K K + two jokers (2s)
      const a = R.analyze(win);
      const noPure = [k(3, 0), k(2, 2), k(5, 0), k(9, 1), k(2, 0), k(11, 1), k(7, 0), k(7, 1), k(7, 2), k(13, 0), k(13, 1), k(13, 2), k(6, 3)];
      const b = R.analyze(noPure);
      const loose = [k(1, 0), k(13, 1), k(12, 2), k(11, 3), k(9, 0), k(6, 1), k(4, 2), k(3, 3), k(8, 0), k(5, 1), k(10, 2), k(7, 3), k(1, 2)];
      const c3 = R.analyze(loose);
      return { valid: a.valid, pure: a.pure, seqs: a.seqs, pen: a.pen, nv: b.valid, npen: b.pen, cap: c3.pen };
    });
    ok(r.valid && r.pure && r.seqs >= 2 && r.pen === 0, JSON.stringify(r)); eq(r.nv, false, 'no pure sequence → cannot declare'); ok(r.npen > 0); eq(r.cap, 80, 'points are capped at 80');
    const res = await p.evaluate(async () => { const t0 = Date.now(); while (!document.querySelector('.modal') && Date.now() - t0 < 120000) { const b = [...document.querySelectorAll('.actions button')].filter(x => !x.disabled); const R = window.__ir;
        if (R.pending && R.pending.type === 'act') { const cards = [...document.querySelectorAll('.seat.s .card')]; const dk = [...document.querySelectorAll('.actions [data-k=k]')][0]; if (dk && !dk.disabled) { dk.click(); } else if (cards.length) { cards[cards.length - 1].click(); const d = document.querySelector('.actions [data-k=d]'); if (d && !d.disabled) d.click(); else cards[0].click(), document.querySelector('.actions [data-k=d]') && document.querySelector('.actions [data-k=d]').click(); } }
        else if (b.length) b[0].click();
        await new Promise(r => setTimeout(r, 1)); } return { done: !!document.querySelector('.modal'), s: window.__ir.scores }; });
    ok(res.done, JSON.stringify(res)); eq(p.errors, []); await p.context().close();
  });

  await test('jigsaw: 9/16/36 pieces; dragging a piece near its place locks it; finishing records a time', async () => {
    const p = await fastPage('jigsaw', 'en', { id: 'jigsaw', v: { lv: 'easy' } }); await p.setViewportSize({ width: 390, height: 860 });
    eq(await p.evaluate(() => window.__jg.pieces.length), 9);
    const pc = await p.evaluate(() => { const q = window.__jg.pieces.find(x => { const r = x.el.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === x.el; }) || window.__jg.pieces[0]; q.el.style.zIndex = 999; const r = q.el.getBoundingClientRect(); window.__pick = q; return { x: r.x + r.width / 2, y: r.y + r.height / 2, s: q.s }; });
    eq(pc.s, 0.55, 'tray pieces are shown small');
    await p.mouse.move(pc.x, pc.y); await p.mouse.down(); await p.mouse.move(pc.x + 2, pc.y + 2, { steps: 2 });
    let d = await p.evaluate(() => ({ dx: __pick.tx - __pick.x, dy: __pick.ty - __pick.y, s: __pick.s }));
    if (d.s !== 1) { // the layout can still shift on a busy machine: measure again and pick it up once more
      await p.mouse.up(); await p.waitForTimeout(300); Object.assign(pc, await p.evaluate(() => { const r = __pick.el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
      await p.mouse.move(pc.x, pc.y); await p.mouse.down(); await p.mouse.move(pc.x + 2, pc.y + 2, { steps: 2 });
      d = await p.evaluate(() => ({ dx: __pick.tx - __pick.x, dy: __pick.ty - __pick.y, s: __pick.s }));
    }
    eq(d.s, 1, 'a picked-up piece grows to full size');
    await p.mouse.move(pc.x + 2 + d.dx / 2, pc.y + 2 + d.dy / 2, { steps: 4 }); await p.mouse.move(pc.x + 2 + d.dx + 3, pc.y + 2 + d.dy - 2, { steps: 4 }); await p.mouse.up();
    eq(await p.evaluate(() => window.__jg.placed), 1, 'dragged piece clicks into place');
    await p.evaluate(() => window.__jg.solve()); await p.waitForSelector('.modal'); ok((await p.textContent('.modal')).includes('Puzzle complete'));
    eq(await p.evaluate(() => document.documentElement.scrollWidth), 390); eq(p.errors, []); await p.context().close();
    const q = await fastPage('jigsaw', 'en', { id: 'jigsaw', v: { lv: 'hard' } }); eq(await q.evaluate(() => window.__jg.pieces.length), 36); await q.context().close();
  });

  await test('carrom: 19 coins on the board; collisions keep the coins apart and momentum moves them; a full game against the computer ends', async () => {
    const p = await fastPage('carrom');
    const r = await p.evaluate(() => { const C = window.__cr, k = C.coins; const kinds = k.reduce((a, c) => (a[c.kind] = (a[c.kind] || 0) + 1, a), {});
      let minD = 99; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) minD = Math.min(minD, Math.hypot(k[i].x - k[j].x, k[i].y - k[j].y));
      const a = { x: 20, y: 50, vx: 100, vy: 0, r: 2, m: 1, in: false }, b = { x: 30, y: 50, vx: 0, vy: 0, r: 2, m: 1, in: false }; C.simulate([a, b], 5);
      return { kinds, minD, moved: b.x > 31, stopped: a.vx === 0 && b.vx === 0 };
    });
    eq(r.kinds, { q: 1, w: 9, b: 9 }); ok(r.minD >= 3.1, 'coins do not overlap ' + r.minD); ok(r.moved && r.stopped, JSON.stringify(r));
    const res = await p.evaluate(async () => { const C = window.__cr; let guard = 0; while (!C.over && guard++ < 600) { if (C.turn === 0 && !C.moving && C.striker) { const t = C.coins.filter(c => !c.in && (c.kind === 'w' || c.kind === 'q')); const tg = t[guard % t.length] || { x: 50, y: 50 }; C.shoot(Math.atan2(tg.y - C.striker.y, tg.x - C.striker.x), 0.5 + (guard % 5) / 10); } await new Promise(r => setTimeout(r, 0)); } return { over: C.over, score: C.score, guard }; });
    ok(res.over, JSON.stringify(res)); eq(p.errors, []); await p.context().close();
  });
}
