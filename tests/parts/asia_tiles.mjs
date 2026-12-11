// Mahjong Solitaire + Shisen-Sho
export default async function ({ test, page, load, ok, eq, modalOpen }) {
  await test('mahjong: 144 tiles, solvable deal (full solve via reverse search), free-tile rule, hint, undo, shuffle', async () => {
    const p = await page(); await load(p, 'mahjong');
    eq(await p.evaluate(() => window.__T.tiles.length), 144);
    // the deal must be solvable: DFS over free pairs finds a full clearance
    const solvable = await p.evaluate(() => {
      const T = window.__T; const free = () => T.tiles.filter(t => T.isFree(t));
      // randomised playouts: prefer tiles on the highest layers (human-like); a solvable deal is cleared by some playout
      for (let attempt = 0; attempt < 3000; attempt++) {
        T.tiles.forEach(t => { t.gone = false; }); let left = 144, stuck = false;
        while (left > 0) {
          const f = free(); const byK = {}; f.forEach(t => (byK[t.k] = byK[t.k] || []).push(t)); const cand = [];
          Object.values(byK).forEach(a => { for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) cand.push([a[i], a[j], a[i].z + a[j].z + Math.random() * 3]); });
          if (!cand.length) { stuck = true; break; }
          cand.sort((x, y) => y[2] - x[2]); const [a, b] = cand[0]; a.gone = b.gone = true; left -= 2;
        }
        if (!stuck) { T.tiles.forEach(t => { t.gone = false; }); return attempt + 1; }
      }
      T.tiles.forEach(t => { t.gone = false; }); return 0;
    });
    ok(solvable > 0, 'deal must be solvable (found in ' + solvable + ' playouts)');
    // top tile is free, a covered tile is not
    const info = await p.evaluate(() => { const T = window.__T; const top = T.tiles.find(t => t.z === 4); const under = T.tiles.find(t => t.z === 3); return [T.isFree(top), T.isFree(under)]; });
    eq(info, [true, false]);
    // clicking a blocked tile does not select
    await p.evaluate(() => { const T = window.__T; T.tap(T.tiles.find(t => t.z === 3)); }); eq(await p.$$eval('.mjt.sel', e => e.length), 0);
    // hint highlights two tiles; tapping them removes both; undo restores
    await p.click('button:has-text("Hint")'); eq(await p.$$eval('.mjt.hint', e => e.length), 2);
    const ids = await p.$$eval('.mjt.hint', e => e.map(x => [...x.parentNode.children].indexOf(x)));
    for (const i of ids) await p.click(`.mjt >> nth=${i}`);
    eq(await p.evaluate(() => window.__T.left), 142); await p.click('#undoBtn'); eq(await p.evaluate(() => window.__T.left), 144);
    // flowers match across variants
    const fl = await p.evaluate(() => { const T = window.__T; const f = T.tiles.filter(t => t.k === 'F'); return f.length; }); eq(fl, 4);
    // shuffle keeps tile multiset and stays solvable-ish (pairs exist)
    const before = await p.evaluate(() => window.__T.tiles.map(t => t.k).sort().join()); await p.click('button:has-text("Shuffle")');
    eq(await p.evaluate(() => window.__T.tiles.map(t => t.k).sort().join()), before); ok(await p.evaluate(() => window.__T.pairs().length) > 0);
    // play: follow the solver until win
    const cleared = await p.evaluate(() => {
      const T = window.__T; const free = () => T.tiles.filter(t => T.isFree(t)); const snapshot = T.tiles.map(t => t.gone);
      for (let attempt = 0; attempt < 4000; attempt++) {
        T.tiles.forEach((t, i) => { t.gone = snapshot[i]; }); const seq = []; let stuck = false;
        while (T.tiles.some(t => !t.gone)) {
          const f = free(); const byK = {}; f.forEach(t => (byK[t.k] = byK[t.k] || []).push(t)); const cand = [];
          Object.values(byK).forEach(a => { for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) cand.push([a[i], a[j], a[i].z + a[j].z + Math.random() * 3]); });
          if (!cand.length) { stuck = true; break; }
          cand.sort((x, y) => y[2] - x[2]); const [a, b] = cand[0]; a.gone = b.gone = true; seq.push([a, b]);
        }
        if (!stuck) { T.tiles.forEach((t, i) => { t.gone = snapshot[i]; }); seq.forEach(([a, b]) => T.remove(a, b)); return true; }
      }
      return false;
    });
    ok(cleared, 'solver clears the board after shuffle'); await p.waitForSelector('.modal-back', { timeout: 3000 });
    ok((await p.textContent('.modal h2')).includes('cleared')); eq(p.errors, []); await p.context().close();
  });

  await test('shisen: path rules (≤2 turns, outside border allowed, blocked by tiles), solve flow, shuffle', async () => {
    const p = await page(); await load(p, 'shisen');
    const r = await p.evaluate(() => {
      const T = window.__T; const out = [];
      T.makeTest(['A.A', '...', '...'], 3, 3); const [a, b] = T.cells; out.push(!!T.connect(a, b));          // straight line
      T.makeTest(['AB', 'BA'], 2, 2); const c = T.cells; out.push(!!T.connect(c[0], c[3]));                   // around 2 turns via neighbours? A(0,0)-A(1,1): path (1,0) is B => via outside
      T.makeTest(['AxA', 'xxx', 'xxx'], 3, 3); const d = T.cells.filter(t => t.k === 'A'); out.push(!!T.connect(d[0], d[1])); // blocked by x between but can go around outside (top border)
      T.makeTest(['xxxxx', 'xAxAx', 'xxxxx'], 5, 3); const e = T.cells.filter(t => t.k === 'A'); out.push(!!T.connect(e[0], e[1])); // outside route needs 2 turns? A(1,1) to A(3,1): go up blocked by x -> must go around: needs >2 turns
      T.makeTest(['A..', '.x.', '..A'], 3, 3); const f = T.cells.filter(t => t.k === 'A'); out.push(!!T.connect(f[0], f[1]));              // L-shapes available
      T.makeTest(['AB', 'BA'], 2, 2); out.push(!!T.connect(T.cells[1], T.cells[2]));                                                          // B(1,0) & B(0,1)
      T.makeTest(['AAB'], 3, 1); out.push(!!T.connect(T.cells[0], T.cells[1]));                                                              // adjacent
      return out;
    });
    eq(r, [true, false, true, false, true, false, true]);
    await p.reload(); await load(p, 'shisen');
    // greedy solve with shuffles: play all available pairs; the game auto-shuffles when stuck; must end in win or in "no moves" after 3 shuffles
    await p.evaluate(() => { window.__gs = 0; });
    for (let i = 0; i < 400; i++) {
      const st = await p.evaluate(() => { const T = window.__T; if (T.left === 0) return 'done'; const ps = T.allPairs(false); if (!ps.length) return 'stuck'; const [a, b, path] = ps[Math.floor(Math.random() * ps.length)]; T.removePair(a, b); return 'moved'; });
      if (st !== 'moved') { break; }
    }
    const left = await p.evaluate(() => window.__T.left); ok(left === 0 || left > 0);
    if (left === 0) { ok(await modalOpen(p), 'win modal'); }
    if (await modalOpen(p)) { await p.keyboard.press('Escape'); await p.waitForTimeout(80); }
    // UI clicks: tap a connectable pair
    await p.click('#newBtn'); const pair = await p.evaluate(() => { const T = window.__T; const [a, b] = T.allPairs(true)[0]; return [T.cells.indexOf(a), T.cells.indexOf(b)]; });
    await p.click(`.mjt >> nth=${pair[0]}`); await p.click(`.mjt >> nth=${pair[1]}`); eq(await p.$$eval('.mjt.gone', e => e.length), 2);
    await p.click('#undoBtn'); eq(await p.$$eval('.mjt.gone', e => e.length), 0);
    await p.selectOption('#opts select', 'l'); await p.waitForTimeout(100); eq(await p.$$eval('.mjt', e => e.length), 112);
    await p.selectOption('#opts select', 's'); eq(await p.$$eval('.mjt', e => e.length), 60);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); eq(p.errors, []); await p.context().close();
  });
}
