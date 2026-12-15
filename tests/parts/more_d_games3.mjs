// Third content batch: Snakes & Ladders, Chinese Checkers, Koi-Koi, Escoba, Kakuro, Bridges, Bingo, Code Breaker, Teen Patti, Yukon
export default async function ({ test, page, load, ok, eq, BASE }) {
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  const NEW = ['snakes', 'chinesecheckers', 'koikoi', 'escoba', 'kakuro', 'bridges', 'bingo', 'codebreaker', 'teenpatti', 'yukon'];
  const fastPage = async (id, lang = 'en', opts) => { const p = await page(); await p.addInitScript(([l, o, id]) => { localStorage.setItem('sel.lang', JSON.stringify(l)); window.__fast = 1; if (o) localStorage.setItem('sel.opt.' + id, JSON.stringify(o)); }, [lang, opts || null, id]); await load(p, id); return p; };
  const tick = 'await new Promise(r => setTimeout(r, 0));';

  await test('new games 3: names, blurbs and rules (goal + 3 steps) in all 9 languages; tiles on the home page', async () => {
    const p = await page(); await load(p, 'yukon');
    const bad = await p.evaluate(async ([NEW, LANGS]) => {
      const out = [];
      for (const l of LANGS) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/rules/' + l + '.js'; s.onload = res; s.onerror = rej; document.head.append(s); }); const R = window.SEL_RULES[l];
        for (const id of NEW) { const r = R[id]; if (!r || !r.g || r.s.length !== 3) out.push(l + ' rules ' + id); } }
      return out;
    }, [NEW, LANGS]);
    eq(bad, []); await p.context().close();
    for (const l of ['en', 'ja', 'hi', 'ar', 'es']) {
      const q = await page(); await q.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await q.goto(BASE + 'index.html'); await q.waitForSelector('#gridCards .tile');
      const hrefs = await q.$$eval('.tile', a => a.map(x => x.getAttribute('href')));
      NEW.forEach(id => ok(hrefs.includes('play.html?g=' + id), l + ' tile ' + id));
      if (['ja', 'hi', 'ar'].includes(l)) { const names = await q.evaluate(NEW => NEW.map(id => [SEL.gname(SEL.GAMES.find(g => g.id === id)), SEL.GAMES.find(g => g.id === id).name]), NEW); names.forEach(([n, en]) => ok(n && n !== en, l + ' name ' + en)); }
      eq(q.errors, []); await q.context().close();
    }
  });

  await test('new games 3: every game opens on a phone in 5 languages without errors, overflow or English in the status line', async () => {
    for (const l of ['en', 'ja', 'hi', 'ar', 'es']) for (const id of NEW) {
      const p = await page(); await p.setViewportSize({ width: 390, height: 800 }); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await load(p, id); await p.waitForTimeout(400);
      eq(await p.evaluate(() => document.documentElement.scrollWidth), 390, l + ' ' + id + ' width');
      if (l === 'ja' || l === 'hi') { const st = await p.textContent('#st'); ok(!/[A-Za-z]{4,}/.test(st.replace(/\b(BINGO|Koi|Escoba)\b/g, '')), l + ' ' + id + ' status: ' + st); }
      eq(p.errors, [], l + ' ' + id); await p.context().close();
    }
  });

  await test('snakes & ladders: board numbering, ladders go up and snakes go down; a 4-player game reaches 100', async () => {
    const p = await fastPage('snakes', 'en', { n: '4', exact: 'yes' });
    const r = await p.evaluate(() => { const S = window.__sn; return { one: S.xy(1), ten: S.xy(10), eleven: S.xy(11), hundred: S.xy(100), up: Object.entries(S.LADDERS).every(([a, b]) => b > a), down: Object.entries(S.SNAKES).every(([a, b]) => b < a) }; });
    eq(r.one, [5, 95]); eq(r.ten, [95, 95]); eq(r.eleven, [95, 85]); eq(r.hundred, [5, 5]); ok(r.up && r.down);
    const res = await p.evaluate(async () => { const S = window.__sn; let g = 0; while (!S.over && g++ < 20000) { if (S.turn === 0 && !S.busy) S.roll(); await new Promise(r => setTimeout(r, 0)); } return { over: S.over, pos: S.pos, g }; });
    ok(res.over && res.pos.includes(100), JSON.stringify(res)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('chinese checkers: 121 holes, camps of 10, hops chain over marbles; a full game ends with a winner', async () => {
    const p = await fastPage('chinesecheckers', 'en', { n: '2', lv: 'hard' });
    const r = await p.evaluate(() => {
      const C = window.__cc, occ = C.CELLS.map(() => -1), idx = (q, r) => C.CELLS.findIndex(c => c[0] === q && c[1] === r);
      // a marble at (0,0) with marbles at (1,0) and (3,0): hop to (2,0), then on to (4,0)
      occ[idx(0, 0)] = 0; occ[idx(1, 0)] = 1; occ[idx(3, 0)] = 1; C.occ = occ;
      const reach = [...C.reach(idx(0, 0)).keys()];
      return { cells: C.CELLS.length, home: C.home(0).length, target: C.target(0).length, hop1: reach.includes(idx(2, 0)), hop2: reach.includes(idx(4, 0)), step: reach.includes(idx(0, 1)) };
    });
    eq(r.cells, 121); eq(r.home, 10); eq(r.target, 10); ok(r.hop1 && r.hop2 && r.step, JSON.stringify(r));
    await p.reload(); await p.waitForTimeout(300);
    const res = await p.evaluate(async () => { const C = window.__cc; let g = 0; while (!C.over && g++ < 4000) { if (C.turn === 0 && !C.busy) C.auto(); await new Promise(r => setTimeout(r, 0)); } return { over: C.over, g }; });
    ok(res.over, JSON.stringify(res)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('koi-koi: 48 cards; scoring sets follow the usual values; six months play out', async () => {
    const p = await fastPage('koikoi', 'en', { rounds: '6', lv: 'medium' });
    const r = await p.evaluate(() => {
      const K = window.__koi, D = K.DECK, f = (m, k) => D.find(c => c.m === m && c.k === k), y = a => K.yaku(a);
      const brights = [1, 3, 8, 11, 12].map(m => f(m, 'L')), isc = [6, 7, 10].map(m => f(m, 'A')), aka = [1, 2, 3].map(m => f(m, 'R'));
      return { n: D.length, kinds: ['L', 'A', 'R', 'C'].map(k => D.filter(c => c.k === k).length), five: y(brights).total, three: y([1, 3, 8].map(m => f(m, 'L'))).total, rainy3: y([1, 3, 11].map(m => f(m, 'L'))).total,
        four: y([1, 3, 8, 12].map(m => f(m, 'L'))).total, rainy4: y([1, 3, 8, 11].map(m => f(m, 'L'))).total, isc: y(isc).total, aka: y(aka).total, moon: y([f(8, 'L'), f(9, 'A')]).total };
    });
    eq(r.n, 48); eq(r.kinds, [5, 9, 10, 24]); eq(r.five, 15); eq(r.three, 5); eq(r.rainy3, 0); eq(r.four, 8); eq(r.rainy4, 7); eq(r.isc, 5); eq(r.aka, 5); eq(r.moon, 5);
    const res = await p.evaluate(async () => { const K = window.__koi; const t0 = Date.now(); while (!K.over && Date.now() - t0 < 60000) { const q = K.pending;
      if (q) { if (q.type === 'hand') K.resolve(K.hands[0][Math.floor(Math.random() * K.hands[0].length)]); else if (q.type === 'pick') K.resolve(q.cands[0]); else if (q.type === 'koi') K.resolve(Math.random() < .5); else K.resolve(); }
      await new Promise(r => setTimeout(r, 0)); } return { over: K.over, s: K.scores }; });
    ok(res.over, JSON.stringify(res)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('escoba: 40-card Spanish deck, captures must make 15; a game to 15 points finishes', async () => {
    const p = await fastPage('escoba', 'en', { goal: '15', lv: 'medium' });
    const r = await p.evaluate(() => { const E = window.__es, c = (r, s) => ({ id: s * 13 + r, r, s });
      const t = [c(5, 1), c(3, 2), c(2, 3), c(12, 0)]; // values 5, 3, 2, 10
      return { all: E.hands[0].length + E.hands[1].length + E.table.length + E.deck.length + E.caps[0].length + E.caps[1].length, sota: E.val(c(10, 0)), rey: E.val(c(12, 0)), opts: E.options(c(10, 2), t).map(s => s.map(x => x.r).sort((a, b) => a - b).join('+')).sort() }; });
    eq(r.all, 40); eq(r.sota, 8); eq(r.rey, 10); eq(r.opts, ['2+5']); // a sota (8) needs 7 more: 5+2
    const res = await p.evaluate(async () => { const E = window.__es; const t0 = Date.now(); while (!E.over && Date.now() - t0 < 60000) {
      if (E.turn === 0 && !E.busy && E.hands[0].length) { const c = E.hands[0][0], o = E.options(c); await E.play(c, o[0] || []); }
      else if (E.turn === -1) E.nextRound();
      await new Promise(r => setTimeout(r, 0)); } return { over: E.over, s: E.scores }; });
    ok(res.over && Math.max(...res.s) >= 15, JSON.stringify(res)); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('kakuro: every size has exactly one solution; entering it solves the puzzle', async () => {
    for (const lv of ['easy', 'medium', 'hard']) {
      const p = await fastPage('kakuro', 'en', { lv });
      const r = await p.evaluate(() => { const K = window.__kr; return { n: K.countSol(), runs: K.runs.every(r => r.cells.length >= 2 && r.cells.length <= 9 && r.sum === r.cells.reduce((a, x) => a + K.sol[x], 0) && new Set(r.cells.map(x => K.sol[x])).size === r.cells.length) }; });
      eq(r.n, 1, lv); ok(r.runs, lv + ' runs');
      await p.evaluate(() => { const K = window.__kr; [...K.white].forEach(i => { if (!K.given[i]) { K.select(i); K.input(K.sol[i]); } }); });
      ok(await p.evaluate(() => window.__kr.done), lv + ' done'); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
    }
  });

  await test('bridges: islands need their number of bridges, bridges cannot cross, and the generated layout is solvable', async () => {
    for (const lv of ['easy', 'hard']) {
      const p = await fastPage('bridges', 'en', { lv });
      const r = await p.evaluate(() => { const B = window.__br; const sum = {}; Object.entries(B.sol).forEach(([k, n]) => k.split('-').forEach(i => { sum[i] = (sum[i] || 0) + n; })); return { islands: B.isl.length, ok: B.isl.every((p, i) => p.n === sum[i]), max: Math.max(...B.isl.map(p => p.n)) }; });
      ok(r.islands >= 6 && r.ok && r.max <= 8, JSON.stringify(r));
      await p.evaluate(() => window.__br.solve()); ok(await p.evaluate(() => window.__br.done), lv + ' solved'); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
    }
    // a vertical bridge blocks a horizontal one across it
    const p = await fastPage('bridges', 'en', { lv: 'easy' });
    const x = await p.evaluate(() => { const B = window.__br; const I = B.isl; for (let a = 0; a < I.length; a++) for (const b of B.neighbours(a)) for (let c = 0; c < I.length; c++) for (const d of B.neighbours(c)) {
      if (new Set([a, b, c, d]).size < 4) continue; const h = I[a].r === I[b].r, v = I[c].c === I[d].c; if (!h || !v) continue;
      const cross = I[c].c > Math.min(I[a].c, I[b].c) && I[c].c < Math.max(I[a].c, I[b].c) && I[a].r > Math.min(I[c].r, I[d].r) && I[a].r < Math.max(I[c].r, I[d].r);
      if (cross) { B.toggle(c, d); return { found: true, blocked: !B.toggle(a, b) }; } } return { found: false }; });
    if (x.found) ok(x.blocked, 'crossing blocked'); eq(p.errors, []); await p.context().close();
  });

  await test('bingo: only called numbers can be marked, a false BINGO is refused, a real line wins', async () => {
    const p = await fastPage('bingo', 'en', { cards: '1', pat: 'line', auto: 'no' });
    const res = await p.evaluate(async () => {
      const B = window.__bi, card = B.mine[0], row = [0, 1, 2, 3, 4].map(i => card[i]), rest = [...Array(75)].map((_, i) => i + 1).filter(n => !row.includes(n));
      B.bag = rest.concat(row.slice().reverse()); // the first five calls complete the top row
      B.mark(0, row[0]); const early = B.marks[0].size; B.claim(); const notYet = B.over;
      for (let i = 0; i < 5; i++) B.callNext();
      row.forEach(n => B.mark(0, n)); B.claim();
      return { early, notYet, over: B.over, called: B.called.length, marked: B.marks[0].size };
    });
    eq(res.early, 0); eq(res.notYet, false); ok(res.over, JSON.stringify(res)); eq(res.called, 5); await p.waitForSelector('.modal'); ok(/BINGO/.test(await p.textContent('.modal'))); eq(p.errors, []); await p.context().close();
    // left alone, a computer player shouts first
    const q = await fastPage('bingo', 'en', { cards: '1', pat: 'line' });
    const r2 = await q.evaluate(async () => { const B = window.__bi; B.start(); for (let i = 0; i < 75 && !B.over; i++) { B.callNext(); await new Promise(r => setTimeout(r, 5)); } return B.over; });
    ok(r2, 'a computer player won'); eq(q.errors, []); await q.context().close();
  });

  await test('code breaker: feedback pegs count exact and colour-only matches; the right guess wins', async () => {
    const p = await fastPage('codebreaker', 'en', { lv: 'medium' });
    const r = await p.evaluate(() => { const C = window.__ck; return [C.score([0, 1, 2, 3], [0, 1, 2, 3]), C.score([0, 0, 1, 1], [1, 1, 0, 0]), C.score([0, 1, 2, 3], [0, 0, 0, 0]), C.score([0, 0, 1, 2], [0, 1, 0, 3]), C.score([5, 4, 3, 2], [0, 1, 0, 1])]; });
    eq(r, [[4, 0], [0, 4], [1, 0], [1, 2], [0, 0]]);
    const res = await p.evaluate(() => { const C = window.__ck; C.secret = [2, 2, 5, 0]; [1, 2, 3, 4].forEach(c => C.add(c)); C.submit(); const first = C.rows[0].f; [2, 2, 5, 0].forEach(c => C.add(c)); C.submit(); return { first, over: C.over, rows: C.rows.length }; });
    eq(res.first, [1, 0]); ok(res.over); eq(res.rows, 2); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('teen patti: hand ranking (trail > pure sequence > sequence > colour > pair > high card, A-K-Q > A-2-3); ten hands play out', async () => {
    const p = await fastPage('teenpatti', 'en', { hands: '10', lv: 'medium' });
    const r = await p.evaluate(() => { const T = window.__tp, h = s => s.split(' ').map(x => ({ r: { A: 1, K: 13, Q: 12, J: 11, T: 10 }[x[0]] || +x[0], s: 'shdc'.indexOf(x[1]) })), v = s => T.value(h(s));
      const order = ['2s 2h 2d', 'As Ks Qs', 'As 2s 3s', '4h 5h 6h', 'Ac Kd Qs', 'Ac 2d 3s', 'Kc Qd Js', '9s 6s 2s', 'Ah Ad 2c', 'Kh Kd Ac', 'Ah Kd 9c', 'Kh Qd 9c'];
      const vals = order.map(v); return { sorted: vals.every((x, i) => i === 0 || vals[i - 1] > x), cats: order.map(s => T.catOf(v(s))) }; });
    ok(r.sorted, JSON.stringify(r)); eq(r.cats, [5, 4, 4, 4, 3, 3, 3, 2, 1, 1, 0, 0]);
    const res = await p.evaluate(async () => { const T = window.__tp; const t0 = Date.now(); while (!T.over && Date.now() - t0 < 60000) { const q = T.pending;
      if (q && q.res) { const btns = [...document.querySelectorAll('.actions button')]; const b = btns[Math.floor(Math.random() * btns.length)]; if (b) b.click(); }
      else if (q && q.next) T.next(); await new Promise(r => setTimeout(r, 0)); }
      return { over: T.over, chips: T.chips }; });
    ok(res.over, JSON.stringify(res)); eq(res.chips.reduce((a, b) => a + b, 0), 4000, 'chips are conserved'); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });

  await test('yukon: deal of 1 + 6×(i+5) cards; any face-up card moves with the cards above it; finishing the foundations wins', async () => {
    const p = await fastPage('yukon');
    const r = await p.evaluate(() => { const Y = window.__yk, S = Y.S; return { lens: S.tab.map(c => c.length), up: S.tab.map(c => c.filter(x => x.up).length), grp: Y.groupFor({ pile: 't', i: 6, k: 6 }).length }; });
    eq(r.lens, [1, 6, 7, 8, 9, 10, 11]); eq(r.up, [1, 5, 5, 5, 5, 5, 5]); eq(r.grp, 5);
    const res = await p.evaluate(async () => { const Y = window.__yk; const S = JSON.parse(JSON.stringify(Y.S)); const all = S.tab.flat(); S.tab = [[], [], [], [], [], [], []]; S.fnd = [[], [], [], []];
      for (let s = 0; s < 4; s++) for (let r = 1; r <= 12; r++) S.fnd[s].push(Object.assign(all.find(c => c.s === s && c.r === r), { up: true }));
      ['K0', 'K1', 'K2', 'K3'].forEach((_, s) => S.tab[s].push(Object.assign(all.find(c => c.s === s && c.r === 13), { up: true }))); Y.S = S;
      Y.onTap(S.tab[0][0].id); await new Promise(r => setTimeout(r, 600)); return Y.S.fnd.map(f => f.length); });
    eq(res, [13, 13, 13, 13]); await p.waitForSelector('.modal'); eq(p.errors, []); await p.context().close();
  });
}
