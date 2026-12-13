// Language switch (EN/日本語/한국어) and large-text mode
export default async function ({ N, test, page, load, ok, eq, BASE }) {
  await test('site: language picker (EN, 日本語, 한국어, 中文, Français, Deutsch) persists and localises home and game page', async () => {
    const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('#gridAsia .tile');
    eq(await p.$$eval('#langSel option', o => o.map(x => x.value)), ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko']); eq(await p.inputValue('#langSel'), 'en'); ok((await p.textContent('#gridAsia .tile h3')).includes('Mahjong'));
    const pick = async v => { await p.selectOption('#langSel', v); await p.waitForSelector('#gridAsia .tile'); await p.waitForFunction(l => document.documentElement.lang === l, v); };
    await pick('ja'); eq(await p.textContent('#gridAsia .tile h3'), '麻雀ソリティア'); ok((await p.textContent('#asia')).includes('日本・韓国'));
    ok(await p.$$eval('#gridAsia .tile h3', t => t.map(x => x.textContent)).then(a => a.includes('囲碁') && a.includes('花札 (ゴストップ)')));
    ok((await p.textContent('#gridAsia .tile .playbtn')).includes('遊ぶ'), 'play button labelled');
    await p.goto(BASE + 'play.html?g=baduk'); await p.waitForFunction(() => document.querySelector('#gameTitle').textContent.includes('囲碁'));
    eq(await p.textContent('#newBtn'), '新しいゲーム'); eq(await p.textContent('#rulesBtn'), 'ルール');
    await p.selectOption('#langSel', 'ko'); await p.waitForFunction(() => document.querySelector('#gameTitle').textContent.includes('바둑')); eq(await p.textContent('#newBtn'), '새 게임');
    await p.click('#rulesBtn'); ok((await p.textContent('.modal h2')).includes('게임 방법')); await p.keyboard.press('Escape');
    await p.selectOption('#langSel', 'zh'); await p.waitForFunction(() => document.documentElement.lang === 'zh'); ok(/[\u4e00-\u9fff]/.test(await p.textContent('#gameTitle')), 'zh title'); ok((await p.textContent('#newBtn')).includes('新'));
    await p.selectOption('#langSel', 'fr'); await p.waitForFunction(() => document.documentElement.lang === 'fr'); eq(await p.textContent('#newBtn'), 'Nouvelle partie'); eq(await p.textContent('#rulesBtn'), 'Règles'); ok((await p.textContent('#gameTitle')).includes('Go (Baduk)'));
    await p.selectOption('#langSel', 'de'); await p.waitForFunction(() => document.documentElement.lang === 'de'); eq(await p.textContent('#newBtn'), 'Neues Spiel'); eq(await p.textContent('#statsBtn'), 'Statistik');
    await p.click('#statsBtn'); ok((await p.textContent('.modal')).includes('Gespielt'), 'stats labels German'); await p.keyboard.press('Escape');
    await p.selectOption('#langSel', 'es'); await p.waitForFunction(() => document.documentElement.lang === 'es'); eq(await p.textContent('#newBtn'), 'Nueva partida');
    await p.selectOption('#langSel', 'hi'); await p.waitForFunction(() => document.documentElement.lang === 'hi'); ok(/[\u0900-\u097f]/.test(await p.textContent('#newBtn')), 'hindi button');
    await p.selectOption('#langSel', 'ar'); await p.waitForFunction(() => document.documentElement.lang === 'ar'); ok(/[\u0600-\u06ff]/.test(await p.textContent('#newBtn')), 'arabic button'); eq(await p.evaluate(() => document.documentElement.dir), 'rtl'); eq(await p.evaluate(() => getComputedStyle(document.querySelector('#game')).direction), 'ltr', 'board stays LTR');
    await p.click('#rulesBtn'); await p.waitForSelector('.rl-goal'); eq(await p.$$eval('.rl-steps li', e => e.length), 3); await p.keyboard.press('Escape');
    await p.selectOption('#langSel', 'en'); await p.waitForFunction(() => document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr'); eq(await p.textContent('#newBtn'), 'New game');
    eq(p.errors, []); await p.context().close();
  });
  await test('site: French and German home page — every tile has a translated name, blurb, tag and Play label; first visit follows the browser language', async () => {
    for (const [loc, lang, play, heading] of [['fr-FR', 'fr', 'Jouer', 'Top 10 Corée'], ['de-DE', 'de', 'Spielen', 'Top 10 aus Korea'], ['es-ES', 'es', 'Jugar', ''], ['hi-IN', 'hi', '', ''], ['ar-EG', 'ar', '', '']]) {
      const p = await page({ locale: loc }); await p.goto(BASE + 'index.html'); await p.waitForSelector('.tile');
      eq(await p.evaluate(() => document.documentElement.lang), lang, 'auto-detected ' + loc); ok((await p.textContent('#asia h2')).includes(heading), await p.textContent('#asia h2'));
      if (lang === 'ar') eq(await p.evaluate(() => document.documentElement.dir), 'rtl');
      const tiles = await p.$$eval('.cat:not(.daily) .tile', t => t.map(x => ({ n: x.querySelector('h3').textContent, b: x.querySelector('p').textContent, m: x.querySelector('.meta').textContent, p: x.querySelector('.playbtn').textContent })));
      eq(tiles.length, N); ok(tiles.every(t => t.p.includes(play) && t.b.length > 6 && t.n.length > 1), 'play + text on every tile');
      if (['fr','de','es'].includes(lang)) ok(tiles.every(t => !/^vs |players?$/.test(t.m)), 'tags translated: ' + tiles.map(t => t.m).join('|'));
      ok(tiles.every(t => !/[a-z]+ the |Match |Build |Flip /.test(t.b)), 'blurbs not left in English'); if (lang === 'hi') ok(tiles.every(t => /[\u0900-\u097f]/.test(t.b)), 'hindi blurbs'); if (lang === 'ar') ok(tiles.every(t => /[\u0600-\u06ff]/.test(t.b)), 'arabic blurbs'); eq(p.errors, []); await p.context().close();
    }
  });
  await test('site: large-text mode scales the page, persists, and every Asia game still fits a phone with it on', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.goto(BASE + 'index.html'); await p.waitForSelector('.tile');
    const f0 = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)); await p.click('#bigBtn'); const f1 = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    ok(f1 > f0 * 1.2, 'font grows ' + f0 + '→' + f1); await p.reload(); await p.waitForSelector('.tile'); eq(await p.evaluate(() => document.documentElement.dataset.big), '1');
    for (const id of ['mahjong', 'shisen', 'gostop', 'omok', 'baduk', 'nonogram', 'sevens', 'oldmaid', 'daifugo', 'yut']) {
      await load(p, id); await p.waitForTimeout(250); const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, id + ' overflows by ' + ov + 'px in large-text mode');
    }
    eq(p.errors, []); await p.context().close();
  });
}
