// Word & dice games: Word Guess, Word Search, Word Scramble, Yacht Dice — in all nine languages
export default async function ({ test, page, load, ok, eq, modalOpen, BASE }) {
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  const NEW = ['wordguess', 'wordsearch', 'scramble', 'dice'];
  const inLang = async (l, id) => { const p = await page(); await p.addInitScript(x => { localStorage.setItem('sel.lang', JSON.stringify(x)); window.__fast = 1; }, l); await load(p, id); return p; };

  await test('word games: word lists exist for all 9 languages; guess answers have the right length and themes fit the grids', async () => {
    const p = await page(); await load(p, 'wordsearch');
    const r = await p.evaluate(LANGS => LANGS.map(l => { const d = SEL_WORDS.get(l), sp = SEL_WORDS.split; return { l: d.lang, themes: d.themes.length, perTheme: Math.min(...d.themes.map(t => t.words.length)), guess: d.guess.length, lenOk: d.guess.every(w => sp(w).length === d.len), fit: d.themes.every(t => t.words.filter(w => sp(w).length <= 8).length >= 6) }; }), LANGS);
    r.forEach((x, i) => { eq(x.l, LANGS[i]); eq(x.themes, 6, x.l); ok(x.perTheme >= 10, x.l + ' theme size'); ok(x.guess >= 40, x.l + ' guess list ' + x.guess); ok(x.lenOk, x.l + ' guess length'); ok(x.fit, x.l + ' fits easy grid'); });
    eq(await p.evaluate(() => SEL_WORDS.split('मंदिर')), ['मं', 'दि', 'र']); eq(p.errors, []); await p.context().close();
  });

  await test('word games: names, blurbs, rules (goal + 3 steps) and the new category exist in all 9 languages', async () => {
    const p = await page(); await load(p, 'dice');
    const bad = await p.evaluate(async ([NEW, LANGS]) => {
      const out = [];
      for (const l of LANGS) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/rules/' + l + '.js'; s.onload = res; s.onerror = rej; document.head.append(s); }); const R = window.SEL_RULES[l];
        for (const id of NEW) { const r = R[id]; if (!r || !r.g || r.s.length !== 3) out.push(l + ' rules ' + id); } }
      return out;
    }, [NEW, LANGS]);
    eq(bad, []); await p.context().close();
    for (const l of LANGS) {
      const q = await page(); await q.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l); await q.goto(BASE + 'index.html'); await q.waitForSelector('#gridWords .tile');
      const t = await q.$$eval('#gridWords .tile', a => a.map(x => x.getAttribute('href').replace('play.html?g=', '')));
      eq(t.slice(0, 4), NEW, l + ' order'); ok((await q.$eval('#words h2', h => h.textContent)).length > 3, l + ' heading');
      if (l !== 'en') { const names = await q.evaluate(NEW => NEW.map(id => SEL.gname(SEL.GAMES.find(g => g.id === id))), NEW); ok(names.every((n, i) => n && n !== ['Word Guess', 'Word Search', 'Word Scramble', 'Yacht Dice'][i]), l + ' names ' + names); }
      eq(q.errors, []); await q.context().close();
    }
  });

  await test('word guess: colours follow the rules (repeated letters too), a correct guess wins, six misses lose and reveal the word', async () => {
    const p = await inLang('en', 'wordguess');
    // scoring against a known answer
    const r = await p.evaluate(() => { let res = []; const a = __wg.answer; res.push(__wg.score(a)); return [res, a]; });
    eq(r[0][0], 'ggggg');
    // repeated letters: only as many yellow/green as the answer holds
    eq(await p.evaluate(() => [__wg.score('LLAMA', 'HELLO'), __wg.score('EERIE', 'THERE'), __wg.score('SPEED', 'ABIDE'), __wg.score('ROBOT', 'FLOOR')]), ['yyxxx', 'yxyxg', 'xxyxy', 'yyxgx']);
    // a wrong guess is coloured and the row is kept
    await p.evaluate(() => { const a = __wg.answer, g = a.split('').reverse().join('') === a ? 'ZZZZZ' : a.split('').reverse().join(''); g.split('').forEach(__wg.type); __wg.enter(); });
    eq(await p.evaluate(() => __wg.rows.length), 1); eq(await p.$$eval('.wg-row:first-child .wg-c', c => c.every(x => /\b[gyx]\b/.test(x.className))), true);
    // too short: refused
    await p.evaluate(() => { __wg.type('A'); __wg.enter(); }); eq(await p.evaluate(() => __wg.rows.length), 1); await p.evaluate(() => __wg.back());
    // physical keyboard works
    const a = await p.evaluate(() => __wg.answer); for (const ch of a) await p.keyboard.press(ch.toLowerCase()); await p.keyboard.press('Enter');
    await p.waitForSelector('.modal-back', { timeout: 3000 }); ok((await p.textContent('.modal')).includes(a), 'win shows word');
    await p.keyboard.press('Escape'); await p.click('#newBtn');
    await p.evaluate(() => { for (let i = 0; i < 6; i++) { 'QQQQQ'.split('').forEach(__wg.type); __wg.enter(); } });
    await p.waitForSelector('.modal-back', { timeout: 3000 }); const ans = await p.evaluate(() => __wg.answer); ok((await p.textContent('.modal')).includes(ans), 'lose reveals word');
    eq(p.errors, []); await p.context().close();
  });

  await test('word guess: in Japanese, Korean, Chinese, Hindi and Arabic the letter pad holds every letter of the answer and a correct guess wins', async () => {
    for (const l of ['ja', 'ko', 'zh', 'hi', 'ar']) {
      const p = await inLang(l, 'wordguess');
      const r = await p.evaluate(() => { const L = SEL_WORDS.split(__wg.answer), keys = __wg.keys.flat(); return { all: L.every(c => keys.includes(c)), n: keys.length, len: L.length }; });
      ok(r.all, l + ' pad has the answer letters'); ok(r.n >= 8, l + ' pad size');
      await p.evaluate(() => { SEL_WORDS.split(__wg.answer).forEach(__wg.type); __wg.enter(); });
      await p.waitForSelector('.modal-back', { timeout: 3000 }); eq(await p.evaluate(() => __wg.rows[0].res.every(x => x === 'g')), true, l);
      eq(p.errors, []); await p.context().close();
    }
  });

  await test('word search: every listed word is in the grid; drag and tap-tap both find words; finding all wins', async () => {
    for (const lv of ['easy', 'medium', 'hard']) {
      const p = await page(); await p.addInitScript(lv => { localStorage.setItem('sel.opt.wordsearch', JSON.stringify({ lv })); window.__fast = 1; }, lv); await load(p, 'wordsearch');
      const chk = await p.evaluate(() => __ws.placed.every(w => w.cells.map(([r, c]) => __ws.grid[r][c]).join('') === w.word));
      ok(chk, lv + ' grid spells words'); ok(await p.evaluate(() => __ws.placed.length) >= 6, lv + ' word count');
      if (lv === 'easy') {
        // drag across the first word with the mouse
        const [a, b] = await p.evaluate(() => { const c = __ws.placed[0].cells; return [c[0], c[c.length - 1]]; });
        const box = async ([r, c]) => { const e = await p.$(`.ws-grid button[data-r="${r}"][data-c="${c}"]`); const bb = await e.boundingBox(); return [bb.x + bb.width / 2, bb.y + bb.height / 2]; };
        const [x1, y1] = await box(a), [x2, y2] = await box(b);
        await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 }); await p.mouse.move(x2, y2, { steps: 4 }); await p.mouse.up();
        eq(await p.evaluate(() => __ws.found.size), 1, 'drag finds a word'); eq(await p.$$eval('.ws-list li.f', l => l.length), 1);
        // tap first letter, then last letter
        const [c, d] = await p.evaluate(() => { const w = __ws.placed[1].cells; return [w[0], w[w.length - 1]]; });
        const [x3, y3] = await box(c), [x4, y4] = await box(d); await p.mouse.click(x3, y3); await p.mouse.click(x4, y4);
        eq(await p.evaluate(() => __ws.found.size), 2, 'tap-tap finds a word');
        await p.click('text=💡 Hint'); eq(await p.$$eval('.ws-grid .hint', h => h.length), 1);
      }
      await p.evaluate(() => __ws.placed.forEach(w => __ws.pick(w.cells[0], w.cells[w.cells.length - 1])));
      await p.waitForSelector('.modal-back', { timeout: 3000 }); eq(await p.evaluate(() => __ws.found.size === __ws.placed.length), true);
      eq(p.errors, []); await p.context().close();
    }
  });

  await test('word search: Arabic words read right to left, Hindi and Japanese grids hold whole letters', async () => {
    for (const l of ['ar', 'hi', 'ja']) {
      const p = await inLang(l, 'wordsearch');
      const r = await p.evaluate(() => __ws.placed.every(w => { const s = w.cells.map(([r, c]) => __ws.grid[r][c]); const L = SEL_WORDS.split(w.word); return s.join('') === (SEL_WORDS.get(SEL.getLang()).rtl ? L.slice().reverse() : L).join(''); }));
      ok(r, l + ' placement'); ok(await p.evaluate(() => __ws.grid.flat().every(x => SEL_WORDS.split(x).length === 1)), l + ' one letter per cell');
      await p.evaluate(() => __ws.placed.forEach(w => __ws.pick(w.cells[0], w.cells[w.cells.length - 1]))); await p.waitForSelector('.modal-back', { timeout: 3000 });
      eq(p.errors, []); await p.context().close();
    }
  });

  await test('word scramble: tiles hold the word mixed up; tapping in order solves it; hint and skip work; a full round ends with a result', async () => {
    for (const l of ['en', 'ko', 'hi', 'ar']) {
      const p = await inLang(l, 'scramble');
      const r = await p.evaluate(() => { const L = SEL_WORDS.split(__sc.word); const t = __sc.tiles.map(x => x.ch); return { same: t.slice().sort().join() === L.slice().sort().join(), mixed: t.join('') !== L.join('') }; });
      ok(r.same && r.mixed, l + ' mixed tiles');
      if (l === 'en') {
        // a wrong order is refused, then the hint fixes it
        await p.evaluate(() => { __sc.tiles.forEach((_, i) => __sc.place(i)); }); eq(await p.evaluate(() => __sc.idx), 0, 'wrong order stays');
        await p.click('text=💡 Hint'); await p.waitForTimeout(50);
        eq(await p.evaluate(() => [...document.querySelectorAll('.sc-slot')][0].textContent), await p.evaluate(() => SEL_WORDS.split(__sc.word)[0]));
        await p.evaluate(() => __sc.solve()); await p.waitForFunction(() => __sc.idx === 1);
        await p.click('text=Skip'); await p.waitForFunction(() => __sc.idx === 2);
      }
      for (let k = 0; k < 9; k++) { if (await modalOpen(p)) break; await p.evaluate(() => __sc.solve()); await p.waitForTimeout(30); }
      await p.waitForSelector('.modal-back', { timeout: 3000 }); ok(await p.evaluate(() => __sc.score) > 0, l + ' score');
      eq(p.errors, []); await p.context().close();
    }
  });

  await test('yacht dice: box scores are right; hold keeps dice; three rolls max; a full game against the computer ends with a result', async () => {
    const p = await inLang('en', 'dice');
    const S = await p.evaluate(() => { const c = __yd.calc; return [c('yacht', [4, 4, 4, 4, 4]), c('large', [2, 3, 4, 5, 6]), c('small', [1, 2, 3, 4, 6]), c('small', [1, 2, 4, 5, 6]), c('full', [2, 2, 3, 3, 3]), c('full', [2, 2, 2, 2, 2]), c('three', [5, 5, 5, 1, 2]), c('four', [5, 5, 5, 1, 2]), c('fours', [4, 4, 1, 4, 2]), c('chance', [1, 2, 3, 4, 5])]; });
    eq(S, [50, 40, 30, 0, 25, 0, 18, 0, 12, 15]);
    eq(await p.evaluate(() => __yd.total({ ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 })), 63 + 35, 'upper bonus');
    await p.click('.yd .btn.primary'); const d0 = await p.evaluate(() => __yd.dice.slice());
    await p.click('.yd-d >> nth=0'); await p.click('.yd .btn.primary'); eq(await p.evaluate(() => __yd.dice[0]), d0[0], 'held die kept');
    await p.click('.yd .btn.primary'); ok(await p.$eval('.yd .btn.primary', b => b.disabled), 'no fourth roll');
    // play every round: roll once, take the best open box; the computer takes its turns
    for (let r = 0; r < 13; r++) {
      await p.waitForFunction(() => __yd.turn === 0 || __yd.over, null, { timeout: 8000 }); if (await p.evaluate(() => __yd.over)) break;
      await p.evaluate(() => { if (!__yd.rolls) __yd.roll(); }); await p.click('.yd td.can');
    }
    await p.waitForSelector('.modal-back', { timeout: 8000 }); const c = await p.evaluate(() => __yd.cards);
    eq(Object.keys(c[0]).length, 13); eq(Object.keys(c[1]).length, 13); ok(await p.evaluate(() => __yd.total(__yd.cards[1])) > 60, 'computer scores sensibly');
    eq(p.errors, []); await p.context().close();
  });
}
