// Language switch (EN/日本語/한국어) and large-text mode
export default async function ({ test, page, load, ok, eq, BASE }) {
  await test('site: language switch cycles EN → 日本語 → 한국어 → 中文, persists, localises home and game page', async () => {
    const p = await page(); await p.goto(BASE + 'index.html'); await p.waitForSelector('#gridAsia .tile');
    eq(await p.textContent('#langBtn'), 'EN'); ok((await p.textContent('#gridAsia .tile h3')).includes('Mahjong'));
    await p.click('#langBtn'); await p.waitForSelector('#gridAsia .tile'); eq(await p.textContent('#langBtn'), '日本語');
    eq(await p.textContent('#gridAsia .tile h3'), '麻雀ソリティア'); ok((await p.textContent('#asia')).includes('日本・韓国'));
    ok(await p.$$eval('#gridAsia .tile h3', t => t.map(x => x.textContent)).then(a => a.includes('囲碁') && a.includes('花札 (ゴストップ)')));
    eq(await p.evaluate(() => document.documentElement.lang), 'ja');
    // game page picks the language up
    await p.goto(BASE + 'play.html?g=baduk'); await p.waitForSelector('#gameTitle'); await p.waitForFunction(() => document.querySelector('#gameTitle').textContent.includes('囲碁'));
    eq(await p.textContent('#newBtn'), '新しいゲーム'); eq(await p.textContent('#rulesBtn'), 'ルール');
    await p.click('#langBtn'); await p.waitForFunction(() => document.querySelector('#gameTitle').textContent.includes('바둑')); eq(await p.textContent('#newBtn'), '새 게임');
    await p.click('#rulesBtn'); ok((await p.textContent('.modal h2')).includes('게임 방법')); await p.keyboard.press('Escape');
    await p.click('#langBtn'); await p.waitForFunction(() => document.documentElement.lang === 'zh'); eq(await p.textContent('#langBtn'), '中文'); ok(/[\u4e00-\u9fff]/.test(await p.textContent('#gameTitle')), 'zh title'); ok((await p.textContent('#newBtn')).includes('新'), 'zh new game');
    await p.click('#langBtn'); await p.waitForFunction(() => document.querySelector('#gameTitle').textContent.includes('Go (Baduk')); eq(await p.textContent('#newBtn'), 'New game');
    eq(p.errors, []); await p.context().close();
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
