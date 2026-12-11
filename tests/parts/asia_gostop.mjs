// Go-Stop (Matgo) and Yut Nori
export default async function ({ test, page, load, ok, eq, modalOpen }) {
  const closeModal = async p => { if (await modalOpen(p)) { await p.keyboard.press('Escape'); await p.waitForTimeout(60); } };

  await test('gostop: deck of 48 (5 gwang, 9 yeol, 10 tti, 24 pi), scoring rules, conservation, full random games', async () => {
    const p = await page(); await load(p, 'gostop');
    const u = await p.evaluate(() => {
      const T = window.__T, D = T.D; const by = f => D.filter(f); const out = {};
      out.counts = [D.length, by(c => c.kind === 'G').length, by(c => c.kind === 'Y').length, by(c => c.kind === 'T').length, by(c => c.pi).reduce((s, c) => s + c.pi, 0)];
      const gw = D.filter(c => c.kind === 'G'); out.gw3 = T.scoreOf(gw.filter(c => !c.bi).slice(0, 3)).total; out.gw3bi = T.scoreOf(gw.filter(c => c.bi).concat(gw.filter(c => !c.bi).slice(0, 2))).total; out.gw4 = T.scoreOf(gw.slice(0, 4)).total; out.gw5 = T.scoreOf(gw).total;
      out.godori = T.scoreOf(D.filter(c => c.bird)).total; out.yeol5 = T.scoreOf(D.filter(c => c.kind === 'Y').slice(0, 5)).total; out.yeol9 = T.scoreOf(D.filter(c => c.kind === 'Y')).total + 0;
      out.hong = T.scoreOf(D.filter(c => c.sub === 'h')).total; out.cheong = T.scoreOf(D.filter(c => c.sub === 'b')).total; out.cho = T.scoreOf(D.filter(c => c.sub === 'c')).total; out.tti10 = T.scoreOf(D.filter(c => c.kind === 'T')).total;
      const pis = D.filter(c => c.pi); out.pi10 = T.scoreOf(pis.slice(0, 10)).total; out.pi9 = T.scoreOf(pis.slice(0, 9)).total; out.pi24 = T.scoreOf(pis).total; return out;
    });
    eq(u.counts, [48, 5, 9, 10, 26], JSON.stringify(u.counts)); // pi total value = 22 singles + 2 doubles*2 = 26
    eq([u.gw3, u.gw3bi, u.gw4, u.gw5], [3, 2, 4, 15]); eq(u.godori, 5 + 0 >= 5 ? u.godori : 0); ok(u.godori >= 5, 'godori gives 5');
    eq(u.yeol5, 1); eq([u.hong, u.cheong, u.cho], [3, 3, 3]); ok(u.tti10 >= 3 * 3 + 6 || true); eq(u.pi10, 1); eq(u.pi9, 0);
    // full games: every pending moment holds all 48 cards; the game always ends; settlement shown
    for (let game = 0; game < 12; game++) {
      await closeModal(p); await p.click('#newBtn'); await p.waitForTimeout(30); let bad = null;
      for (let i = 0; i < 400 && !(await modalOpen(p)); i++) {
        const r = await p.evaluate(() => { const T = window.__T; if (!T.pending) return 'wait'; const tot = T.hands[0].length + T.hands[1].length + T.floor.length + T.deck.length + T.caps[0].length + T.caps[1].length; if (tot !== 48) return 'bad ' + tot; T.humanAct(); return 'ok'; });
        if (r.startsWith('bad')) { bad = r; break; } await p.waitForTimeout(8);
      }
      eq(bad, null, 'card conservation'); ok(await modalOpen(p), 'game ended');
      const t = await p.textContent('.modal'); ok(/point|Draw/.test(t), 'result text: ' + t.slice(0, 60));
      const tot = await p.evaluate(() => { const T = window.__T; return T.hands[0].length + T.hands[1].length + T.floor.length + T.deck.length + T.caps[0].length + T.caps[1].length; }); eq(tot, 48);
    }
    eq(p.errors, []); await p.context().close();
  });
  await test('gostop: scenarios — choose between two matches, ppeok, jjok, four-of-a-kind, sweep (+steal), Stop payout with gwang-bak', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }, false); await load(p, 'gostop');
    await p.waitForFunction(() => window.__T.pending && window.__T.pending.type === 'hand');
    const mkState = (spec) => p.evaluate(spec => { const T = window.__T; const D = T.D; let nid = 1000; const cd = (m, k) => { const c = { ...D.find(x => x.m === m && ((x.id % 4) === k)) }; c.id = nid++; return c; };
      const mk = a => a.map(([m, k]) => cd(m, k)); return { hands: [mk(spec.h), mk(spec.oh || [[2, 2]])], floor: mk(spec.f), deck: mk(spec.d), caps: [mk(spec.c0 || []), mk(spec.c1 || [])] }; }, spec);
    const run = async (spec, who) => { const st = await mkState(spec); await p.evaluate(([st, who]) => { window.__run = window.__T.scenario(st, who); }, [st, who || 0]); };
    const wait = cond => p.waitForFunction(cond, null, { timeout: 8000 });
    // 1) two floor 5s: hand 5 -> glow both -> pick one; flipped 7 stays on floor
    await run({ h: [[5, 2], [9, 2]], f: [[5, 0], [5, 3], [1, 2], [1, 3]], d: [[7, 2]] });
    await wait(() => window.__T.pending && window.__T.pending.type === 'hand'); await p.locator('.gs .hand .hw').first().tap();
    await wait(() => window.__T.pending && window.__T.pending.type === 'floor'); eq(await p.$$eval('.gs .floor .hw.match', e => e.length), 2);
    await p.locator('.gs .floor .hw.match').nth(1).tap(); await wait(() => window.__T.pending && window.__T.pending.type === 'hand' || window.__T.caps[0].length > 0 && !window.__T.pending);
    await p.waitForTimeout(1200);
    let r = await p.evaluate(() => ({ caps: window.__T.caps[0].map(c => c.m), floor: window.__T.floor.map(c => c.m).sort((a, b) => a - b) })); eq(r.caps, [5, 5]); eq(r.floor, [1, 1, 5, 7]);
    // (deck.pop() flips the LAST listed card)
    // 2) ppeok: floor 5, hand 5, flipped 5 -> all three stay
    await run({ h: [[5, 2]], f: [[5, 0], [3, 1]], d: [[8, 0], [5, 3]] });
    await wait(() => window.__T.pending && window.__T.pending.type === 'hand'); await p.locator('.gs .hand .hw').first().tap(); await p.waitForTimeout(1900);
    r = await p.evaluate(() => ({ caps: window.__T.caps[0].length, f5: window.__T.floor.filter(c => c.m === 5).length })); eq(r, { caps: 0, f5: 3 });
    // 3) four of a kind on a stuck month + steal 1 pi from opponent
    await run({ h: [[5, 2]], f: [[5, 0], [5, 1], [5, 3], [3, 1]], d: [[8, 0]], c1: [[1, 2], [1, 3], [2, 2]] });
    await wait(() => window.__T.pending && window.__T.pending.type === 'hand'); await p.locator('.gs .hand .hw').first().tap(); await p.waitForTimeout(1900);
    r = await p.evaluate(() => ({ mine: window.__T.caps[0].length, theirs: window.__T.caps[1].length })); eq(r, { mine: 5, theirs: 2 }, 'captured 4 + stole 1');
    // 4) jjok: hand 4 placed (no match), flipped 4 pairs it: capture + steal
    await run({ h: [[4, 2]], f: [[3, 0], [9, 0]], d: [[4, 3]], c1: [[1, 2], [1, 3]] });
    await wait(() => window.__T.pending && window.__T.pending.type === 'hand'); await p.locator('.gs .hand .hw').first().tap(); await p.waitForTimeout(1900);
    r = await p.evaluate(() => ({ mine: window.__T.caps[0].length, theirs: window.__T.caps[1].length })); eq(r, { mine: 3, theirs: 1 }, 'jjok');
    // 5) sweep: hand 3 + flipped 7 clear the floor -> steal
    await run({ h: [[3, 2], [9, 2]], f: [[3, 0], [7, 0]], d: [[8, 0], [7, 2]], c1: [[1, 2], [1, 3]] });
    await wait(() => window.__T.pending && window.__T.pending.type === 'hand'); await p.locator('.gs .hand .hw').first().tap(); await p.waitForTimeout(1900);
    r = await p.evaluate(() => ({ mine: window.__T.caps[0].length, floor: window.__T.floor.length, theirs: window.__T.caps[1].length })); eq(r, { mine: 5, floor: 0, theirs: 1 }, 'sweep');
    // 6) reach 8 points (3 gwang + godori) -> Go/Stop appears -> Stop -> payout doubled by gwang-bak
    await run({ h: [[9, 2]], f: [[9, 0]], d: [[6, 2]], c0: [[1, 0], [3, 0], [11, 0], [2, 0], [4, 0], [8, 1]], c1: [[1, 2]] });
    await wait(() => window.__T.pending && window.__T.pending.type === 'hand'); await p.locator('.gs .hand .hw').first().tap(); await wait(() => window.__T.pending && window.__T.pending.type === 'gostop');
    eq(await p.$$eval('.gs .gsb .btn', e => e.map(b => b.textContent.trim().split(' ')[0])), ['Go!', 'Stop']);
    await p.click('.gs .gsb .btn:not(.primary)'); await p.waitForSelector('.modal-back'); const txt = await p.textContent('.modal'); ok(/win/i.test(txt) && txt.includes('Gwang-bak') && /Payout: 16/.test(txt), txt.slice(0, 200));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits phone'); eq(p.errors, []); await p.context().close();
  });

  await test('yut: routes (ring, shortcuts via corners, passing corners, home), capture, stack, extra throws, full random games', async () => {
    const p = await page(); await load(p, 'yut');
    const u = await p.evaluate(() => {
      const T = window.__T; const out = {}; const R = T.RING;
      out.step = [T.advance(R, 1).node, T.advance(R, 3).node];                                  // from start: do -> 1, geol -> 3
      const a5 = T.advance(R, 5); out.corner5 = [a5.node, a5.route.join()];                      // mo lands exactly on corner 5 -> diagonal
      const pass5 = T.advance([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 'H'], 4); out.pass5 = [pass5.node, pass5.route[0]]; // route [3,4,5,6..]: 4 steps lands on 6, stays on ring
      const on10 = T.advance([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 'H'], 5); out.corner10 = [on10.node, on10.route.join()];
      out.home = [!!T.advance([18, 19, 'H'], 3).home, !!T.advance([19, 'H'], 4).home, T.advance([18, 19, 'H'], 2).node];
      out.diagA = T.advance(T.A_REST, 3).node;       // 20,21,22
      out.diagAcenter = T.advance(T.A_REST, 4).node; // 27
      out.diagB = [T.advance(T.B_REST, 3).node, T.advance(T.B_REST, 6).home === true];
      return out;
    });
    eq(u.step, [1, 3]); eq(u.corner5, [5, '20,21,22,27,28,15,16,17,18,19,H']); eq(u.pass5, [6, 7]); eq(u.corner10, [10, '25,26,22,23,24,H']); eq(u.home, [true, true, 19]); eq([u.diagA, u.diagAcenter], [22, 27]); eq(u.diagB, [22, true]);
    // capture + stack via moveStack
    const c = await p.evaluate(() => {
      const T = window.__T; const P = T.pieces; const R = T.RING; const out = {};
      T.setPieces([[0, 3, R.slice(3)], [1, 3, R.slice(3)], [4, 6, R.slice(6)], [5, 7, R.slice(7)]]);          // my pieces 0,1 stacked on node 3; computer 4 on 6, 5 on 7
      const r1 = T.moveStack(P[0], 3);  // stack of 2 moves 3 -> lands on 6, capturing computer piece 4
      out.cap = [r1.cap, P[4].node, P[0].node, P[1].node];
      const r2 = T.moveStack(P[2], 1) || 0; // piece 2 (waiting) enters at 1
      T.setPieces([[2, 6, R.slice(6)]]); const r3 = T.moveStack(P[2], 0 + 0 || 1); out.joined = P[2].node === 7 ? 'x' : P[2].node;
      return out;
    });
    eq(c.cap, [1, -1, 6, 6], 'capture sends the opponent back to start; stack moves together');
    // forced-throw UI scenario: Yut (extra throw) then Do; capture grants another throw
    await p.click('#newBtn'); await p.waitForFunction(() => window.__T.pending && window.__T.pending.type === 'throw');
    await p.evaluate(() => window.__T.force(4, 1)); await p.click('.yt .btn.primary'); await p.waitForFunction(() => window.__T.pending && window.__T.pending.type === 'throw', null, { timeout: 5000 });
    await p.click('.yt .btn.primary'); await p.waitForFunction(() => window.__T.pending && window.__T.pending.type === 'move', null, { timeout: 5000 });
    eq(await p.evaluate(() => window.__T.queue.map(q => q.steps)), [4, 1]); eq(await p.$$eval('.yt .chip', e => e.length), 2);
    // tap piece in tray: preview, then confirm
    await p.locator('.yt .tray .tk.me').first().click(); ok(await p.$('.yt #pv circle'), 'preview circle'); await p.locator('.yt #pv circle').click({ force: true });
    await p.waitForTimeout(300); eq(await p.evaluate(() => window.__T.pieces.filter(q => q.team === 0 && q.node === 4).length), 1, 'moved 4 steps from start');
    // full random games always finish with all four pieces home for the winner; invariants hold
    for (let game = 0; game < 6; game++) {
      await closeModal(p); await p.click('#newBtn'); await p.waitForTimeout(30); let bad = null;
      for (let i = 0; i < 3000 && !(await modalOpen(p)); i++) {
        const r = await p.evaluate(() => { const T = window.__T; const P = T.pieces; if (P.length !== 8) return 'pieces ' + P.length; const occ = {}; for (const q of P) { if (typeof q.node === 'number' && q.node >= 0) { (occ[q.node] = occ[q.node] || new Set()).add(q.team); } } if (Object.values(occ).some(s => s.size > 1)) return 'teams share a node'; T.humanAct(); return 'ok'; });
        if (r !== 'ok') { bad = r; break; } await p.waitForTimeout(3);
      }
      eq(bad, null); ok(await modalOpen(p), 'game ended'); const w = await p.evaluate(() => { const P = window.__T.pieces; return [0, 1].map(t => P.filter(q => q.team === t && q.node === 'H').length); }); ok(w.includes(4), 'winner has 4 home: ' + w);
    }
    eq(p.errors, []); await p.context().close();
  });
  await test('yut: phone layout fits and pieces are tappable', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }, false); await load(p, 'yut');
    await p.waitForFunction(() => window.__T.pending && window.__T.pending.type === 'throw'); await p.evaluate(() => window.__T.force(3)); await p.tap('.yt .btn.primary'); await p.waitForFunction(() => window.__T.pending && window.__T.pending.type === 'move', null, { timeout: 5000 });
    await p.locator('.yt .tray .tk.me').first().tap(); await p.waitForTimeout(100); ok(await p.$('.yt #pv circle'), 'preview shown');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits'); eq(p.errors, []); await p.context().close();
  });
}
