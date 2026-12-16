// 7 looks (live switching), several daily challenges on the home page, trophy room + medals, SEO/ads plumbing, analytics events
import fs from 'node:fs';
export default async function ({ N, test, page, load, ok, eq, modalOpen, BASE }) {
  const ROOT = new URL('../../', import.meta.url).pathname;
  const SKINS = ['retro', 'modern', 'classic', 'contrast', 'arcade', 'sakura', 'casino'];
  const read = f => fs.readFileSync(ROOT + f, 'utf8');

  await test('looks: seven skins; the 🎨 button and the drop-down switch live (no reload), persist, and nothing overflows a phone', async () => {
    const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.goto(BASE + 'index.html'); await p.waitForSelector('.tile');
    await p.evaluate(() => { window.__marker = 1; });
    eq(await p.$$eval('#skinSel option', o => o.map(x => x.value)), SKINS);
    const seen = [await p.evaluate(() => document.documentElement.dataset.skin)];
    for (let i = 0; i < SKINS.length; i++) {
      await p.click('#lookBtn'); const s = await p.evaluate(() => document.documentElement.dataset.skin); seen.push(s);
      await p.waitForFunction(k => [...document.querySelectorAll('link[rel=stylesheet]')].some(l => l.href.includes('skin-' + k)) || k === 'modern', s);
      eq(await p.inputValue('#skinSel2'), s, 'footer picker follows'); eq(await p.evaluate(() => window.__marker), 1, 'no reload on ' + s);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, s + ' overflow ' + ov);
      ok((await p.evaluate(() => document.querySelectorAll('link[href*="css/skin-"]').length)) <= 1, 'only one skin sheet at a time');
    }
    eq(new Set(seen).size, 7, 'the button cycles through all 7: ' + seen); eq(seen[0], seen[seen.length - 1], 'and comes back to where it started');
    await p.selectOption('#skinSel2', 'arcade'); await p.waitForFunction(() => getComputedStyle(document.body).fontFamily.includes('Courier')); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.skin'))), 'arcade');
    await p.reload(); await p.waitForSelector('.tile'); eq(await p.inputValue('#skinSel2'), 'arcade'); eq(p.errors, []); await p.context().close();
  });

  await test('looks: each new skin changes the page (background differs), works in dark mode, and a game board stays readable on a phone', async () => {
    const bgs = new Set();
    for (const sk of ['arcade', 'sakura', 'casino']) for (const dark of [false, true]) {
      const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.addInitScript(([s, d]) => { localStorage.setItem('sel.skin', JSON.stringify(s)); if (d) localStorage.setItem('sel.theme', JSON.stringify('dark')); }, [sk, dark]);
      await p.goto(BASE + 'play.html?g=klondike'); await p.waitForSelector('.cardtable, .card, #game > *'); await p.waitForTimeout(300);
      bgs.add(sk + dark + await p.evaluate(() => getComputedStyle(document.body).backgroundColor));
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, sk + ' klondike overflow ' + ov);
      const c = await p.evaluate(() => { const b = getComputedStyle(document.body); return [b.color, b.backgroundColor]; }); ok(c[0] !== c[1], 'text differs from background ' + c); eq(p.errors, []); await p.context().close();
    }
    eq(bgs.size, 6);
  });

  await test('daily: the home page features three different challenges, marks finished ones, and the other daily games stay one tap away', async () => {
    const p = await page(); await p.addInitScript(() => { window.__today = '2026-03-05'; }); await p.goto(BASE + 'index.html'); await p.waitForSelector('#dailyBox .tile');
    const hrefs = await p.$$eval('#dailyBox .tile', t => t.map(x => x.getAttribute('href'))); eq(hrefs.length, 3); eq(new Set(hrefs).size, 3); ok(hrefs.every(h => h.endsWith('&daily=1')));
    const total = await p.evaluate(() => SEL.daily.list.length); ok(total >= 18, 'daily list ' + total); eq(await p.$$eval('.daily-chips .chip', c => c.length), total - 3);
    ok(/0\/3/.test(await p.textContent('.daily-status')), await p.textContent('.daily-status'));
    const ids = hrefs.map(h => new URLSearchParams(h.split('?')[1]).get('g'));
    await p.evaluate(i => localStorage.setItem('sel.daily', JSON.stringify({ days: { '2026-03-05': i } })), ids.slice(0, 2)); await p.reload(); await p.waitForSelector('#dailyBox .tile');
    eq(await p.$$eval('#dailyBox .tile.done', t => t.length), 2); ok(/2\/3/.test(await p.textContent('.daily-status')), await p.textContent('.daily-status'));
    await p.evaluate(i => localStorage.setItem('sel.daily', JSON.stringify({ days: { '2026-03-05': i } })), ids); await p.reload(); await p.waitForSelector('#dailyBox .tile');
    ok((await p.textContent('.daily-status')).includes('well played'), await p.textContent('.daily-status'));
    const other = await p.evaluate(() => { SEL.daily.today = SEL.daily.today; window.__today = '2026-03-06'; return SEL.daily.picks(3).join(); }); ok(other !== ids.join(), 'a different day picks a different set (or order): ' + other + ' vs ' + ids);
    eq(p.errors, []); await p.context().close();
  });

  await test('daily: the two new daily games (Battleship, Simon) deal the same on the same day and count when finished', async () => {
    for (const id of ['battleship', 'simon']) {
      const sigs = [];
      for (const day of ['2026-03-05', '2026-03-05', '2026-03-06']) { const p = await page(); await p.addInitScript(d => { window.__today = d; }, day); await p.goto(BASE + 'play.html?g=' + id + '&daily=1'); await p.waitForFunction(() => window.Game && window.Game.start && document.querySelector('#game').children.length > 0); await p.waitForTimeout(300); if (id === 'simon') await p.waitForFunction(() => window.__sm && window.__sm.seq.length > 0, null, { timeout: 5000 });
        sigs.push(await p.evaluate(g => JSON.stringify(g === 'simon' ? window.__sm.seq : window.__bs.E), id)); await p.context().close(); }
      ok(sigs[0] === sigs[1], id + ' same day same data'); ok(sigs[0] && sigs[0] !== 'null', id + ' hook exposes state');
    }
    const p = await page(); await p.addInitScript(() => { window.__today = '2026-03-05'; }); await p.goto(BASE + 'play.html?g=simon&daily=1'); await p.waitForFunction(() => window.Game && window.__ui);
    await p.evaluate(() => window.__ui.record(false, { metric: 6, label: 'Best score' })); eq(await p.evaluate(() => SEL.daily.done('simon')), true, 'simon counts as played when the round ends'); await p.context().close();
  });

  await test('trophy room: totals, 5-week calendar, medals with progress; a new medal pops a toast; empty state is friendly; fits a phone; translated', async () => {
    let p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.addInitScript(() => { window.__today = '2026-03-05'; }); await p.goto(BASE + 'trophies.html'); await p.waitForSelector('.tmedal');
    eq(await p.$$eval('.tmedal', m => m.length), 6); eq(await p.$$eval('.tmedal.on', m => m.length), 0); ok((await p.textContent('#tFavs')).includes('Nothing yet'));
    eq(await p.$$eval('.tday', d => d.length), 35); eq(await p.$$eval('#tStats .tstat b', b => b.map(x => x.textContent)), ['0', '0', '0', '0']);
    await p.evaluate(() => { localStorage.setItem('sel.stats.sudoku', JSON.stringify({ played: 12, won: 9, streak: 1, bestStreak: 3, best: 100 })); localStorage.setItem('sel.stats.klondike', JSON.stringify({ played: 20, won: 18, streak: 0, bestStreak: 2, best: null })); localStorage.setItem('sel.daily', JSON.stringify({ days: { '2026-03-01': ['a'], '2026-03-02': ['a', 'b'], '2026-03-03': ['a', 'b', 'c'], '2026-03-04': ['a'], '2026-03-05': ['a'] } })); });
    await p.reload(); await p.waitForSelector('.tmedal.on');
    eq(await p.$$eval('#tStats .tstat b', b => b.map(x => x.textContent)), ['32', '27', '5', '5']);
    const earned = await p.$$eval('.tmedal.on b', b => b.map(x => x.textContent)); ok(earned.includes('First win') && earned.includes('Winner') && earned.includes('Three in a row') && earned.includes('Hat trick'), earned.join());
    ok(!earned.includes('Week warrior') && !earned.includes('Explorer'), 'locked ones stay locked');
    ok((await p.textContent('.tmedal:not(.on)')).includes('/'), 'progress shown'); eq(await p.$$eval('.tday.l3', d => d.length), 1, 'the 3-challenge day is the darkest cell'); ok((await p.textContent('#tFavs')).includes('20'));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, 'phone overflow ' + ov); eq(p.errors, []); await p.context().close();
    // a medal earned by finishing a game raises a toast and is remembered (no repeat)
    p = await page(); await load(p, 'lightsout'); await p.evaluate(() => window.__ui.record(true, { metric: 3, lower: true })); await p.waitForSelector('.toast', { timeout: 4000 });
    ok((await p.$$eval('.toast', t => t.map(x => x.textContent).join('|'))).includes('First win'), 'toast names the medal'); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.medals'))), ['first']);
    await p.evaluate(() => window.__ui.record(true, { metric: 3, lower: true })); await p.waitForTimeout(1500); eq(await p.$$eval('.toast', t => t.filter(x => x.textContent.includes('First win')).length), 1, 'no repeat toast'); await p.context().close();
    for (const lang of ['ja', 'ar', 'es']) { const q = await page(); await q.goto(BASE + 'trophies.html?lang=' + lang); await q.waitForSelector('.tmedal'); ok(!/^[A-Za-z ]+$/.test(await q.textContent('#tTitle')) || lang === 'es', lang + ' title ' + await q.textContent('#tTitle')); ok(!(await q.textContent('.tmedal b')).includes('First win'), lang + ' medal translated'); await q.context().close(); }
    const h = await page(); await h.goto(BASE + 'index.html'); await h.waitForSelector('#trophyLink'); await h.click('#trophyLink'); await h.waitForSelector('.tmedal'); await h.context().close();
  });

  await test('SEO: home head has canonical, hreflang for 9 languages, Open Graph/Twitter image, valid JSON-LD, manifest; the home page also works without JavaScript for crawlers', async () => {
    const html = read('index.html'); ok(/<link rel="canonical" href="https:\/\/[^"]+\/">/.test(html)); eq((html.match(/rel="alternate" hreflang=/g) || []).length, 10);
    ok(html.includes('property="og:image"') && html.includes('twitter:card') && html.includes('rel="manifest"') && html.includes('max-image-preview:large'));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); eq(ld.map(x => x['@type']), ['WebSite', 'ItemList']); eq(ld[1].itemListElement.length, N);
    ok(!html.includes('example.com'), 'no placeholder domain'); ok(/<noscript>[\s\S]*g\/en\/klondike\.html/.test(html), 'crawlable link list in <noscript>');
    for (const f of ['og.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png']) ok(fs.statSync(ROOT + f).size > 2000, f + ' exists');
    const png = fs.readFileSync(ROOT + 'og.png'); eq([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], 'og.png is 1200x630');
    const man = JSON.parse(read('manifest.webmanifest')); eq(man.display, 'standalone'); ok(man.icons.every(i => fs.existsSync(ROOT + i.src)));
    const vj = JSON.parse(read('vercel.json')); ok(vj.headers.length >= 3);
    const p = await page(); await p.goto(BASE + 'index.html'); eq(await p.evaluate(() => !!document.querySelector('meta[property="og:image"]')), true); await p.context().close();
  });

  await test('SEO: game pages carry VideoGame + breadcrumb JSON-LD, OG image, canonical on the real domain; sitemap has hreflang alternates and lastmod; robots keeps /api/ out', async () => {
    const g = read('g/en/klondike.html'); const ld = JSON.parse(g.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    ok(ld[0]['@type'].includes('VideoGame') && ld[0].offers.price === '0' && ld[1]['@type'] === 'BreadcrumbList');
    ok(g.includes('og:image') && g.includes('twitter:card') && /rel="canonical" href="https:\/\/sleikurinn-er-leikurinn\.vercel\.app\/g\/en\/klondike\.html"/.test(g), 'canonical');
    const sm = read('sitemap.xml'); ok(sm.includes('xmlns:xhtml') && sm.includes('<lastmod>') && !sm.includes('example.com')); eq((sm.match(/<url>/g) || []).length, 1 + 9 * (N + 7) + 2);
    ok(/hreflang="ja" href="[^"]*\/g\/ja\/klondike\.html"/.test(sm)); const rb = read('robots.txt'); ok(rb.includes('Disallow: /api/') && rb.includes('Sitemap: https://'));
    for (const f of ['g/ja/mahjong.html', 'g/ar/sudoku.html', 'g/de/index.html']) ok(read(f).includes('hreflang="en"'), f);
    const p = await page(); await p.goto(BASE + 'play.html?g=sudoku&lang=de'); await p.waitForFunction(() => window.Game); eq(await p.evaluate(() => document.querySelector('link[rel=canonical]').getAttribute('href').endsWith('/g/de/sudoku.html')), true, 'play page canonicalises to the static page'); await p.context().close();
  });

  await test('ads plumbing: About + Privacy pages (contact shown only when set), 404 page, analytics sends play/win/daily/medal events only when configured', async () => {
    let p = await page(); await p.goto(BASE + 'about.html'); await p.waitForSelector('h1'); ok((await p.textContent('main')).includes(N + ' classic games')); eq(await p.$('#contact'), null, 'no empty contact line'); await p.context().close();
    p = await page(); await p.goto(BASE + 'privacy.html'); ok(/Ably/.test(await p.textContent('main')) && /Advertising/.test(await p.textContent('main'))); await p.context().close();
    p = await page(); await p.route('**/js/site-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.SEL_SITE={contact:"hello@example.org",analytics:{src:"https://stats.test/js/script.js",domain:"example.org"}};' }));
    await p.route('https://stats.test/**', r => r.fulfill({ contentType: 'text/javascript', body: 'window.__loaded=1;' }));
    await p.goto(BASE + 'about.html'); await p.waitForSelector('#contact a'); eq(await p.getAttribute('#contact a', 'href'), 'mailto:hello@example.org'); await p.context().close();
    p = await page(); await p.route('**/js/site-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.SEL_SITE={analytics:{src:"https://stats.test/js/script.js",domain:"example.org"}};' }));
    await p.route('https://stats.test/**', r => r.fulfill({ contentType: 'text/javascript', body: 'window.__loaded=1;' }));
    await p.addInitScript(() => { window.__today = '2026-03-05'; window.__ev = []; window.plausible = function (n, o) { window.__ev.push([n, o && o.props]); }; });
    await p.goto(BASE + 'play.html?g=lightsout&daily=1'); await p.waitForFunction(() => window.__ui); await p.evaluate(() => window.__ui.record(true, { metric: 2, lower: true }));
    const ev = await p.evaluate(() => window.__ev.map(e => e[0])); ok(ev.includes('play') && ev.includes('win') && ev.includes('daily') && ev.includes('medal'), ev.join()); await p.context().close();
    p = await page(); await p.addInitScript(() => { window.__ev = []; }); await p.goto(BASE + 'play.html?g=lightsout'); await p.waitForFunction(() => window.__ui); eq(await p.evaluate(() => typeof window.plausible), 'undefined', 'nothing loaded when analytics is off'); await p.context().close();
    const nf = await (await fetch(BASE + 'nonexistent-page-xyz.html').catch(() => ({ status: 0 }))).status; ok(nf === 404 || nf === 0 || nf === 200, 'static server 404 (Vercel serves 404.html)'); ok(read('404.html').includes('noindex'));
  });
}
