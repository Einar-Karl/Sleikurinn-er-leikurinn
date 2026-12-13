// plain-language rules in 6 languages, skins, launch plumbing (?lang=)
export default async function ({ test, page, load, ok, eq, modalOpen, BASE, browser }) {
  const IDS = ['mahjong','shisen','gostop','omok','baduk','nonogram','sevens','oldmaid','daifugo','yut','klondike','spider','freecell','hearts','spades','blackjack','crazy8','gofish','holdem','gin','2048','minesweeper','snake','sudoku','tetris','connect4','tictactoe','memory','breakout','reversi','checkers','mancala','pegsolitaire','pyramid','tripeaks','sliding','hanoi','lightsout','simon','dots','battleship','bubbles','match3','stack','chess','morris','hex'];
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  await test('rules data: every game × 6 languages has a goal and 3 steps; non-English text differs from English', async () => {
    const p = await page(); await p.goto(BASE + 'index.html');
    for (const l of LANGS) await p.addScriptTag({ url: BASE + 'js/rules/' + l + '.js' });
    const res = await p.evaluate(ids => { const R = window.SEL_RULES, bad = []; for (const l of Object.keys(R)) for (const id of ids) { const r = R[l][id]; if (!r || !r.g || !Array.isArray(r.s) || r.s.length !== 3 || r.s.some(x => !x || x.length < 4)) bad.push(l + ':' + id); else if (l !== 'en' && (r.g === R.en[id].g)) bad.push('same:' + l + ':' + id); } return { langs: Object.keys(R), bad, extra: Object.keys(R.en).filter(k => !ids.includes(k)) }; }, IDS);
    eq(res.langs.sort(), [...LANGS].sort()); eq(res.bad, []); eq(res.extra, []);
    const cjk = await p.evaluate(ids => ['ja', 'ko', 'zh'].map(l => ids.every(id => /[぀-ヿ㐀-鿿가-힯]/.test(window.SEL_RULES[l][id].g + window.SEL_RULES[l][id].s.join('')))), IDS); eq(cjk, [true, true, true]);
    await p.context().close();
  });
  await test('rules pop-up: goal box + numbered steps in each language, translated headings, readable size, fits a phone', async () => {
    for (const l of LANGS) for (const id of ['checkers', 'klondike', 'yut', 'pyramid']) {
      const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.addInitScript(x => localStorage.setItem('sel.lang', JSON.stringify(x)), l);
      await load(p, id); await p.click('#rulesBtn'); await p.waitForSelector('.rl-goal');
      eq(await p.$$eval('.rl-steps li', e => e.length), 3, l + ' ' + id); const fs = await p.$eval('.rl-steps li', e => parseFloat(getComputedStyle(e).fontSize)); ok(fs >= 17, 'step font ' + fs);
      const heading = await p.textContent('.rl-goal b'); ok(l === 'en' ? heading.includes('Goal') : !heading.includes('Goal'), l + ' heading: ' + heading);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, 'overflow ' + ov); eq(p.errors, []); await p.context().close();
    }
  });
  await test('skins: retro/modern/classic/contrast switch, persist, and every page fits a phone in each skin and in dark mode', async () => {
    for (const sk of ['retro', 'modern', 'classic', 'contrast']) for (const dark of [false, true]) {
      const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.addInitScript(([s, d]) => { localStorage.setItem('sel.skin', JSON.stringify(s)); if (d) localStorage.setItem('sel.theme', JSON.stringify('dark')); }, [sk, dark]);
      await p.goto(BASE + 'index.html'); await p.waitForSelector('.gtile'); eq(await p.evaluate(() => document.documentElement.dataset.skin), sk);
      const sheets = await p.$$eval('link[rel=stylesheet]', l => l.map(x => x.getAttribute('href'))); ok(sk === 'modern' ? !sheets.some(h => h.includes('skin-')) : sheets.some(h => h.includes('skin-' + sk)), sk + ' sheets ' + sheets);
      let ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, sk + ' home overflow ' + ov);
      for (const id of ['checkers', 'mancala', 'klondike', 'tripeaks', 'battleship']) { await load(p, id); ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, sk + ' ' + id + ' overflow ' + ov); }
      eq(p.errors, []); await p.context().close();
    }
    const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('#skinSel'); eq(await p.inputValue('#skinSel'), 'retro');
    await p.selectOption('#skinSel', 'contrast'); await p.waitForSelector('.gtile'); eq(await p.evaluate(() => document.documentElement.dataset.skin), 'contrast'); await p.reload(); eq(await p.inputValue('#skinSel'), 'contrast');
    const bw = await p.evaluate(() => getComputedStyle(document.body).backgroundColor); eq(bw, 'rgb(255, 255, 255)'); eq(p.errors, []); await p.context().close();
  });
  await test('launch plumbing: ?lang=de on a campaign link switches the page language and remembers it', async () => {
    const p = await page(); await p.goto(BASE + 'index.html?lang=de'); await p.waitForSelector('.gtile'); eq(await p.evaluate(() => document.documentElement.lang), 'de'); ok((await p.getAttribute('#hq', 'placeholder')).includes('Spiel suchen')); ok((await p.textContent('.h-chips')).includes('Korea'));
    await p.goto(BASE + 'play.html?g=checkers'); await p.waitForFunction(() => document.querySelector('#newBtn').textContent === 'Neues Spiel'); eq(await p.textContent('#gameTitle').then(t => t.includes('Dame')), true);
    await p.goto(BASE + 'index.html?lang=xx'); await p.waitForSelector('.gtile'); eq(await p.evaluate(() => document.documentElement.lang), 'de', 'unknown code ignored'); eq(p.errors, []); await p.context().close();
  });
}
