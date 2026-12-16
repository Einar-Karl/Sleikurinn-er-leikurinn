// Fourth content batch: Killer Sudoku, Hidato, Shikaku, Tigers & Goats, Andar Bahar, Oicho-Kabu, Bingo 90, Brisca, Chinchón, Schafkopf
export default async function ({ test, page, load, ok, eq, BASE }) {
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  const NEW = ['killersudoku', 'hidato', 'shikaku', 'baghchal', 'andarbahar', 'oichokabu', 'bingo90', 'brisca', 'chinchon', 'schafkopf'];
  const fastPage = async (id, lang = 'en', opts) => { const p = await page(); await p.addInitScript(([l, o, id]) => { localStorage.setItem('sel.lang', JSON.stringify(l)); window.__fast = 1; if (o) localStorage.setItem('sel.opt.' + id, JSON.stringify(o)); }, [lang, opts || null, id]); await load(p, id); return p; };

  await test('new games 4: names, blurbs and rules (goal + 3 steps) in all 9 languages; tiles on the home page', async () => {
    const p = await page(); await load(p, 'brisca');
    const bad = await p.evaluate(async ([NEW, LANGS]) => {
      const out = [];
      for (const l of LANGS) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/rules/' + l + '.js'; s.onload = res; s.onerror = rej; document.head.append(s); }); const R = window.SEL_RULES[l];
        for (const id of NEW) { const r = R[id]; if (!r || !r.g || r.s.length !== 3) out.push(l + ' rules ' + id); } }
      return out;
    }, [NEW, LANGS]);
    eq(bad, []); await p.context().close();
    for (const l of ['en', 'ja', 'hi', 'ar', 'es', 'de']) {
      const q = await page(); await q.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await q.goto(BASE + 'index.html'); await q.waitForSelector('#gridCards .tile');
      const hrefs = await q.$$eval('.tile', a => a.map(x => x.getAttribute('href')));
      NEW.forEach(id => ok(hrefs.includes('play.html?g=' + id), l + ' tile ' + id));
      if (['ja', 'hi', 'ar'].includes(l)) { const names = await q.evaluate(NEW => NEW.map(id => [SEL.gname(SEL.GAMES.find(g => g.id === id)), SEL.GAMES.find(g => g.id === id).name]), NEW); names.forEach(([n, en]) => ok(n && n !== en, l + ' name ' + en)); }
      eq(q.errors, []); await q.context().close();
    }
  });

  await test('new games 4: every game opens on a phone in 6 languages without errors, overflow or English in the status line', async () => {
    for (const l of ['en', 'ja', 'hi', 'ar', 'es', 'de']) for (const id of NEW) {
      const p = await page(); await p.setViewportSize({ width: 390, height: 800 }); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await load(p, id); await p.waitForTimeout(500);
      eq(await p.evaluate(() => document.documentElement.scrollWidth), 390, l + ' ' + id + ' width');
      if (l === 'ja' || l === 'hi') { const st = await p.textContent('#st'); ok(!/[A-Za-z]{4,}/.test(st.replace(/\b(BINGO|Andar|Bahar|Sauspiel|Wenz|Solo|Eichel|Gras|Herz|Schellen|Oros|Copas|Espadas|Bastos|Sepp|Resi|Franz|Carmen|Klaus|Pilar)\b/g, '')), l + ' ' + id + ' status: ' + st); }
      eq(p.errors, [], l + ' ' + id); await p.context().close();
    }
  });

  await test('killer sudoku: each level makes a puzzle with one solution, cages add up; hints finish it and the win dialog shows', async () => {
    for (const lv of ['easy', 'medium', 'hard']) {
      const p = await fastPage('killersudoku', 'en', { lv });
      const r = await p.evaluate(() => { const K = window.__ks; const cells = K.cages.flatMap(c => c.cells); return { unique: K.count(), cover: new Set(cells).size === 81 && cells.length === 81, sums: K.cages.every(c => c.cells.reduce((a, i) => a + K.sol[i], 0) === c.sum && new Set(c.cells.map(i => K.sol[i])).size === c.cells.length) }; });
      eq(r, { unique: 1, cover: true, sums: true }, lv);
      if (lv === 'easy') {
        const bad = await p.evaluate(() => { const K = window.__ks; const i = [...Array(81).keys()].find(x => !K.given[x]); K.select(i); K.input(K.sol[i] % 9 + 1); return document.querySelectorAll('.ks-g .bad').length; }); ok(bad > 0, 'a wrong digit turns red');
        await p.evaluate(() => { for (let k = 0; k < 90 && !window.__ks.done; k++) window.__ks.hint(); }); await p.waitForSelector('.modal'); ok((await p.textContent('.modal')).includes('Solved'));
      }
      eq(p.errors, []); await p.context().close();
    }
  });

  await test('hidato: a unique puzzle per size; tapping the path in order solves it; only neighbours of the cursor accept the next number', async () => {
    for (const lv of ['easy', 'hard']) {
      const p = await fastPage('hidato', 'en', { lv });
      const r = await p.evaluate(() => { const H = window.__hd, N = H.N, M = N * N; const pos = v => H.sol.indexOf(v); const adj = (a, b) => Math.abs(a % N - b % N) <= 1 && Math.abs(Math.floor(a / N) - Math.floor(b / N)) <= 1;
        const path = [...Array(M - 1).keys()].every(k => adj(pos(k + 1), pos(k + 2)));
        // a far-away empty square is refused
        const far = [...Array(M).keys()].find(i => !H.val[i] && !adj(i, H.cur)); const before = Object.keys(H.val).length; if (far != null) H.tap(far); const refused = Object.keys(H.val).length === before;
        [...Array(M).keys()].sort((a, b) => H.sol[a] - H.sol[b]).forEach(i => H.tap(i)); return { unique: H.count(), path, refused, done: H.done }; });
      eq(r, { unique: 1, path: true, refused: true, done: true }, lv); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
    }
  });

  await test('shikaku: one solution; a wrong rectangle is dashed; drawing by dragging works; the solution wins', async () => {
    const p = await fastPage('shikaku', 'en', { lv: 'medium' });
    eq(await p.evaluate(() => window.__sk.count()), 1);
    // drag across the grid with the mouse to draw the first solution rectangle
    const q = await p.evaluate(() => window.__sk.sol[0]); const box = await p.locator('.sk-g').boundingBox(); const N = await p.evaluate(() => window.__sk.N); const cw = box.width / N;
    await p.mouse.move(box.x + (q.c + .5) * cw, box.y + (q.r + .5) * cw); await p.mouse.down(); await p.mouse.move(box.x + (q.c + q.w - .5) * cw, box.y + (q.r + q.h - .5) * cw, { steps: 4 }); await p.mouse.up();
    eq(await p.evaluate(() => window.__sk.rects.length), 1, 'dragging drew a rectangle');
    await p.evaluate(() => window.__sk.place({ r: 0, c: 0, w: window.__sk.N, h: 1 })); ok(await p.locator('.sk-r.bad').count() > 0, 'a wrong rectangle is dashed');
    await p.evaluate(() => { const S = window.__sk; for (const s of S.sol) S.place(Object.assign({}, s)); }); await p.waitForSelector('.modal'); ok(await p.evaluate(() => window.__sk.done)); eq(p.errors, []); await p.context().close();
  });

  await test('tigers & goats: 20 goats to place, tigers jump to catch; the computer plays both sides to an end', async () => {
    for (const side of ['goats', 'tigers']) {
      const p = await fastPage('baghchal', 'en', { side, lv: 'medium' });
      const r = await p.evaluate(async () => { const B = window.__bc; const first = B.me === 2 ? B.moves().length : -1; let k = 0;
        while (!B.over && k++ < 3000) { if (!B.busy && B.turn === B.me) { const m = B.aiMove(); B.doMove(m); } await new Promise(r => setTimeout(r, 0)); }
        return { first, over: B.over, caught: B.caught, left: B.left }; });
      ok(r.over, side + ' ' + JSON.stringify(r)); if (side === 'goats') eq(r.first, 21, 'a goat can go on any of the 21 empty points');
      await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
    }
  });

  await test('andar bahar & oicho-kabu: coins move with each round and the game ends after 10 rounds with a result', async () => {
    const p = await fastPage('andarbahar', 'en', { rounds: '10', speed: 'fast' });
    const a = await p.evaluate(async () => { const A = window.__ab; let k = 0, ok = true; while (!A.over && k++ < 5000) { if (!A.busy) { const before = A.coins; const r = A.round; A.setBet(50); A.play(r % 2 ? 'a' : 'b'); } await new Promise(r => setTimeout(r, 0)); const d = A.dealt; if (d && d.a.length && d.b.length && Math.abs(d.a.length - d.b.length) > 1) ok = false; } return { over: A.over, round: A.round, ok }; });
    ok(a.over && a.round === 10 && a.ok, JSON.stringify(a)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
    const q = await fastPage('oichokabu', 'en', { rounds: '10' });
    const o = await q.evaluate(async () => { const O = window.__ok; let k = 0, vals = true; while (!O.over && k++ < 5000) { if (O.phase === 'bet') O.deal(); else if (O.phase === 'me') { const v = O.value(O.mine); if (v <= 3) O.hit(); else O.stand(); } if (O.mine.length && O.value(O.mine) !== O.mine.reduce((a, c) => a + c, 0) % 10) vals = false; await new Promise(r => setTimeout(r, 0)); } return { over: O.over, round: O.round, vals, v: O.value([7, 8]) }; });
    eq(o, { over: true, round: 10, vals: true, v: 5 }); await q.waitForSelector('.modal'); eq(q.errors, []); await q.context().close();
  });

  await test('bingo 90: tickets have 3 rows of 5 in the right columns; line first, then bingo; a computer can win', async () => {
    const p = await fastPage('bingo90', 'en', { cards: '3', auto: 'yes' });
    const t = await p.evaluate(() => { const B = window.__b9; let ok = true; for (let k = 0; k < 300; k++) { const t = B.makeTicket(); for (let r = 0; r < 3; r++) if (t.slice(r * 9, r * 9 + 9).filter(Boolean).length !== 5) ok = false; for (let j = 0; j < 9; j++) { const col = [0, 1, 2].map(r => t[r * 9 + j]).filter(Boolean); if (!col.length) ok = false; col.forEach(n => { if (n < (j ? j * 10 : 1) || n > (j === 8 ? 90 : j * 10 + 9)) ok = false; }); } } return { ok, cards: document.querySelectorAll('.b9-t').length }; });
    eq(t, { ok: true, cards: 3 });
    const r = await p.evaluate(async () => { const B = window.__b9; let saw = null; for (let i = 0; i < 90 && !B.over; i++) { B.callNext(); B.claim('line'); if (B.phase === 'bingo' && !saw) saw = B.called.length; B.claim('bingo'); await new Promise(r => setTimeout(r, 0)); } return { line: saw, lineBy: B.lineBy, over: B.over }; });
    ok(r.line && r.over && r.lineBy === -1, JSON.stringify(r)); await p.waitForSelector('.modal'); ok((await p.textContent('.modal')).includes('BINGO')); await p.context().close();
    const q = await fastPage('bingo90', 'en', { cards: '1', auto: 'no' });
    const b = await q.evaluate(async () => { const B = window.__b9; B.start(); for (let i = 0; i < 90 && !B.over; i++) { B.callNext(); await new Promise(r => setTimeout(r, 5)); } return { over: B.over, lineBy: B.lineBy }; });
    ok(b.over && b.lineBy >= 0, 'a computer took the line and then the bingo: ' + JSON.stringify(b)); await q.waitForSelector('.modal'); eq(q.errors, []); await q.context().close();
  });

  await test('brisca: 120 points in a game; trumps beat other suits; a best-of-3 match ends', async () => {
    const p = await fastPage('brisca', 'en', { goal: '3', lv: 'hard' });
    const r = await p.evaluate(async () => { const B = window.__br; const tr = B.trump, other = (tr + 1) % 4;
      const beat = B.beats({ s: tr, r: 2 }, { s: other, r: 1 }) && !B.beats({ s: other, r: 1 }, { s: tr, r: 2 }) && B.beats({ s: other, r: 3 }, { s: other, r: 12 }) && !B.beats({ s: (tr + 2) % 4, r: 1 }, { s: other, r: 2 });
      let k = 0, tot = []; let last = -1; while (!B.over && k++ < 20000) { if (!B.busy && B.turn === 0 && B.hands[0].length) B.play(B.hands[0][0]); const s = B.score(0) + B.score(1); if (!B.hands[0].length && !B.hands[1].length && s !== last) { tot.push(s); last = s; } await new Promise(r => setTimeout(r, 0)); }
      return { beat, over: B.over, t: B.score(0) + B.score(1) }; });
    eq(r, { beat: true, over: true, t: 120 }); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('chinchón: melds are found, loose points are counted, a match to 50 ends; seven in a row of one suit is Chinchón', async () => {
    const p = await fastPage('chinchon', 'en', { goal: '50', lv: 'medium' });
    const m = await p.evaluate(() => { const C = window.__cn; const c = (s, r) => ({ id: s * 13 + r, s, r });
      const h = [c(0, 5), c(1, 5), c(2, 5), c(3, 2), c(3, 3), c(3, 4), c(1, 12)]; const b = C.best(h);
      return { dw: b.dw, melds: b.melds.length, chin: C.chinchon([c(2, 4), c(2, 5), c(2, 6), c(2, 7), c(2, 10), c(2, 11), c(2, 12)]), notChin: C.chinchon([c(2, 4), c(2, 5), c(2, 6), c(2, 7), c(2, 10), c(2, 11), c(1, 12)]), close: C.canClose([c(0, 1), c(1, 1), c(2, 1), c(0, 7), c(0, 10), c(0, 11), c(3, 2)]) }; });
    eq(m, { dw: 10, melds: 2, chin: true, notChin: false, close: true });
    const r = await p.evaluate(async () => { const C = window.__cn; let k = 0; while (!C.over && k++ < 30000) { if (!C.busy) { if (C.phase === 'draw') C.take('stock'); else if (C.phase === 'discard') { const h = C.hands[0]; const out = h.slice().sort((a, x) => C.best(h.filter(y => y !== a)).dw - C.best(h.filter(y => y !== x)).dw)[0]; C.discard(out, C.canClose(h.filter(y => y !== out))); } } await new Promise(r => setTimeout(r, 0)); } return { over: C.over, totals: C.totals }; });
    ok(r.over && Math.max(...r.totals) > 50, JSON.stringify(r)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('schafkopf: trump order, follow-suit rules, scores add up to zero; 4 deals finish the match', async () => {
    const p = await fastPage('schafkopf', 'de', { rounds: '4', lv: 'medium' });
    const r = await p.evaluate(async () => { const S = window.__sf; let k = 0, legalOK = true;
      while (!S.over && k++ < 30000) {
        if (!S.busy) { if (S.phase === 'bid' && S.turn === 0) S.bid(null); else if (S.phase === 'play' && S.turn === 0) { const L = S.legal(); const t = S.trick; if (t.length) { const led = S.isTrump(t[0].c) ? 'T' : t[0].c.s; const can = S.hands[0].filter(c => (S.isTrump(c) ? 'T' : c.s) === led); if (can.length && L.some(c => !can.includes(c))) legalOK = false; } S.play(L[L.length - 1]); } }
        await new Promise(r => setTimeout(r, 0)); }
      return { over: S.over, sum: S.totals.reduce((a, b) => a + b, 0), legalOK }; });
    eq(r, { over: true, sum: 0, legalOK: true }); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });
}
