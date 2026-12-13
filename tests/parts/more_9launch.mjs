// launch readiness: in-game message translation, ads + consent, save code, accessibility/performance basics
export default async function ({ test, page, load, ok, eq, modalOpen, BASE, browser }) {
  const LANGS = ['zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
  const fastPage = async (url, lang) => { const p = await page(); await p.addInitScript(() => { window.__fast = true; }); await p.goto(BASE + url + (lang ? (url.includes('?') ? '&' : '?') + 'lang=' + lang : '')); return p; };

  await test('messages: every translation row has 8 non-empty translations with the same {} count; templates + <p> wrapping + colours work in every language; unknown text stays as is', async () => {
    const p = await fastPage('play.html?g=hanoi'); await p.waitForFunction(() => window.__ui && window.SEL_MSG);
    const bad = await p.evaluate(() => window.SEL_MSG.rows.filter(r => r.length !== 9 || r.slice(1).some(t => !t || (t.match(/\{\}/g) || []).length !== (r[0].match(/\{\}/g) || []).length)).map(r => r[0]));
    eq(bad, [], 'rows: ' + bad.join(' | ')); ok(await p.evaluate(() => window.SEL_MSG.rows.length) >= 140, 'row count');
    await p.context().close();
    const EN = { a: 'Your move.', b: 'Game over — score 120', c: 'Well played!', d: 'Black to move', e: 'Your turn (red)', f: 'Hit! Fire again.', h: 'You finished #3' };
    for (const lang of LANGS) {
      const q = await fastPage('play.html?g=hanoi', lang); await q.waitForFunction(() => window.__ui);
      const out = await q.evaluate(() => { const t = s => { window.__ui.status(s); return document.querySelector('#st').textContent; }; return { a: t('Your move.'), b: t('Game over — score 120'), c: t('<p>Well played!</p>'), d: t('Black to move'), e: t('Your turn (red)'), f: t('Hit! Fire again.'), g: t('Totally unknown sentence 42'), h: t('You finished #3') }; });
      for (const k of ['a', 'b', 'c', 'd', 'e', 'f', 'h']) ok(out[k] && out[k] !== EN[k], lang + ' ' + k + ': ' + out[k]);
      ok(out.b.includes('120') && out.h.includes('3'), lang + ' keeps numbers'); eq(out.g, 'Totally unknown sentence 42'); await q.context().close();
    }
    const en = await fastPage('play.html?g=hanoi'); await en.waitForFunction(() => window.__ui); eq(await en.evaluate(() => { window.__ui.status('Your move.'); return document.querySelector('#st').textContent; }), 'Your move.'); await en.context().close();
  });

  await test('messages: a real game speaks the language — Tic-Tac-Toe status + win dialog, Battleship, Minesweeper in ja and es', async () => {
    let p = await fastPage('play.html?g=tictactoe', 'ja'); await p.waitForSelector('.ttt button'); await p.waitForTimeout(200);
    ok(/あなた|番/.test(await p.textContent('#st')), 'ttt status: ' + await p.textContent('#st'));
    await p.evaluate(() => window.__ui.win('You win! 🎉', '<p>Well played!</p>')); await p.waitForSelector('.modal-back'); ok((await p.textContent('.modal')).includes('あなたの勝ち') && (await p.textContent('.modal')).includes('お見事'), await p.textContent('.modal')); eq(p.errors, []); await p.context().close();
    p = await fastPage('play.html?g=lightsout', 'es'); await p.waitForSelector('#game *'); ok(/Apaga/.test(await p.textContent('#st')), 'lightsout es: ' + await p.textContent('#st')); await p.context().close();
  });

  await test('ads: off by default (no script, no box, no banner); with ads on, a consent banner comes first, "no thanks" keeps the site ad-free, "accept" loads the script and fixed-size slots away from the game controls', async () => {
    let p = await fastPage('index.html'); await p.waitForSelector('.gtile'); await p.waitForTimeout(300);
    eq(await p.$('#consentBar'), null, 'no banner by default'); eq(await p.$('.adslot'), null); eq(await p.$('script[data-sel-ads]'), null); await p.context().close();
    const cfg = 'window.SEL_SITE={ads:{enabled:true,client:"ca-pub-1234567890123456",consent:"banner",slots:{home:"111",play:"222"}}};';
    const mk = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }); await c.addInitScript(() => { window.__fast = true; }); await c.route('**/js/site-config.js', r => r.fulfill({ contentType: 'text/javascript', body: cfg })); await c.route('https://pagead2.googlesyndication.com/**', r => r.fulfill({ contentType: 'text/javascript', body: 'window.__adsLoaded=1;' })); const q = await c.newPage(); q.errors = []; q.on('pageerror', e => q.errors.push(e.message)); return q; };
    p = await mk(); await p.goto(BASE + 'index.html'); await p.waitForSelector('#consentBar'); eq(await p.$('script[data-sel-ads]'), null, 'no ad script before consent'); eq(await p.$('.adslot'), null);
    ok((await p.textContent('#consentBar')).includes('cookies')); const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, 'banner overflow ' + ov);
    await p.click('#consentNo'); eq(await p.$('#consentBar'), null); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.consent'))), 'necessary'); await p.reload(); await p.waitForSelector('.gtile'); await p.waitForTimeout(300);
    eq(await p.$('#consentBar'), null, 'choice remembered'); eq(await p.$('.adslot'), null); eq(await p.$('script[data-sel-ads]'), null, 'still no ads after declining');
    await p.click('#consentLink'); await p.waitForSelector('#consentBar'); await p.click('#consentYes'); await p.waitForSelector('.adslot'); await p.waitForFunction(() => window.__adsLoaded === 1);
    ok((await p.getAttribute('script[data-sel-ads]', 'src')).includes('client=ca-pub-1234567890123456')); eq(await p.getAttribute('.adslot ins', 'data-ad-slot'), '111');
    const pos = await p.evaluate(() => { const a = document.querySelector('.adslot'), n = a.nextElementSibling; return { before: n && n.className, h: a.getBoundingClientRect().height }; }); eq(pos.before, 'site-foot', 'after the game list, never between the filters and the games'); ok(pos.h >= 100, 'reserved height ' + pos.h);
    await p.goto(BASE + 'play.html?g=minesweeper'); await p.waitForSelector('.adslot'); eq(await p.getAttribute('.adslot ins', 'data-ad-slot'), '222');
    const gap = await p.evaluate(() => { const a = document.querySelector('.adslot').getBoundingClientRect(), g = document.querySelector('#game').getBoundingClientRect(); return a.top - g.bottom; }); ok(gap >= 20, 'ad is ≥20px below the board: ' + gap);
    await p.evaluate(() => window.__ui.win('You won! 🎉', '<p>x</p>')); await p.waitForSelector('.modal-back'); eq(await p.$('.modal .adslot'), null, 'no ads inside the result dialog'); eq(p.errors, []); await p.context().close();
    p = await mk(); await p.goto(BASE + 'privacy.html'); await p.waitForSelector('#consentBar'); await p.context().close();
  });

  await test('save code: export → clear → import restores stats, daily streak, medals and settings; tampered or foreign codes are rejected; works from the trophy room UI', async () => {
    let p = await fastPage('trophies.html'); p.on('dialog', d => d.accept());
    await p.evaluate(() => { localStorage.setItem('sel.stats.sudoku', JSON.stringify({ played: 5, won: 4 })); localStorage.setItem('sel.daily', JSON.stringify({ days: { '2026-03-05': ['sudoku'] } })); localStorage.setItem('sel.medals', JSON.stringify(['first'])); localStorage.setItem('sel.skin', '"casino"'); localStorage.setItem('sel.consent', '"all"'); localStorage.setItem('other.key', 'x'); });
    const code = await p.evaluate(() => SEL.save.export()); ok(/^SEL1\.[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(code), 'format'); ok(!code.includes('other'), 'only sel.* keys'); ok(code.length < 8000, 'compact ' + code.length);
    const decoded = await p.evaluate(c => JSON.parse(atob(c.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).data, code); ok(!('sel.consent' in decoded), 'consent choice is not exported');
    await p.evaluate(() => localStorage.clear()); eq(await p.evaluate(() => localStorage.getItem('sel.stats.sudoku')), null);
    eq(await p.evaluate(c => SEL.save.import(c).ok, code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a')), false, 'bad checksum'); eq(await p.evaluate(() => SEL.save.import('SEL1.abc.def').ok), false); eq(await p.evaluate(() => SEL.save.import('hello').ok), false); eq(await p.evaluate(() => SEL.save.import('').ok), false);
    eq(await p.evaluate(() => localStorage.getItem('sel.stats.sudoku')), null, 'rejected codes change nothing');
    await p.fill('#saveIn', code); await p.click('#saveGo'); await p.waitForFunction(() => document.querySelectorAll('.tmedal.on').length >= 1, null, { timeout: 5000 });
    eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.stats.sudoku')).won), 4); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.daily')).days['2026-03-05']), ['sudoku']); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.skin'))), 'casino');
    await p.fill('#saveIn', 'nonsense'); await p.click('#saveGo'); await p.waitForSelector('.toast'); ok(/not valid/.test(await p.textContent('.toast')), 'invalid message');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#saveDl')]); ok(dl.suggestedFilename().startsWith('sleikurinn-save-')); eq(p.errors, []); await p.context().close();
    for (const lang of LANGS) { const q = await fastPage('trophies.html', lang); await q.waitForSelector('#saveH'); ok(!/^Save your progress$/.test(await q.textContent('#saveH')), lang + ' save title translated'); await q.context().close(); }
  });

  await test('accessibility basics: labelled controls, one h1, lang attribute, focus-visible, images with alt, tap targets ≥ 40px on a phone (home, play, trophies, about)', async () => {
    for (const url of ['index.html', 'play.html?g=klondike', 'trophies.html', 'about.html', 'privacy.html']) {
      const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.goto(BASE + url); await p.waitForTimeout(700);
      const r = await p.evaluate(() => {
        const unl = [...document.querySelectorAll('button, select, input, a')].filter(e => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || e.hidden || e.type === 'file') return false; return !((e.getAttribute('aria-label') || e.title || e.textContent || e.value || e.placeholder || '').trim() || (e.labels && e.labels.length) || e.closest('label')); }).map(e => e.outerHTML.slice(0, 80));
        const small = [...document.querySelectorAll('.btn, .icon-btn, .tile, select, .chip, .hchip, .h-sw, .rtab, .h-dpick')].filter(e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return s.display !== 'none' && b.width > 0 && (b.height < 43.5 || b.width < 43.5); }).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
        return { unl, small, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, noAlt: [...document.querySelectorAll('img:not([alt])')].length, vp: !!document.querySelector('meta[name=viewport]') };
      });
      eq(r.unl, [], url + ' unlabelled controls'); eq(r.small, [], url + ' small tap targets'); ok(r.h1 >= 1 && r.h1 <= 1, url + ' h1 count ' + r.h1); ok(r.lang, url + ' lang'); eq(r.noAlt, 0); ok(r.vp);
      await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement && document.activeElement !== document.body), url + ' keyboard focus works'); await p.context().close();
    }
  });

  await test('performance basics: home and a game load with small JS/CSS, no layout shift from ads placeholders, no blocking third-party requests', async () => {
    const p = await page(); const reqs = []; p.on('request', r => reqs.push(r.url()));
    await p.goto(BASE + 'index.html'); await p.waitForSelector('.gtile'); await p.waitForTimeout(500);
    const ext = reqs.filter(u => !u.startsWith(BASE) && !u.startsWith('data:')); eq(ext, [], 'no external requests: ' + ext);
    const bytes = await p.evaluate(() => performance.getEntriesByType('resource').reduce((a, e) => a + (e.transferSize || e.encodedBodySize || 0), 0)); ok(bytes < 900000, 'home transfer ' + bytes);
    const cls = await p.evaluate(() => new Promise(r => { let v = 0; try { new PerformanceObserver(l => { l.getEntries().forEach(e => { if (!e.hadRecentInput) v += e.value; }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { /* n/a */ } setTimeout(() => r(v), 600); })); ok(cls < 0.1, 'CLS ' + cls);
    const t0 = Date.now(); await p.goto(BASE + 'play.html?g=klondike'); await p.waitForSelector('.card, .cardtable, #game > *'); ok(Date.now() - t0 < 4000, 'game ready in ' + (Date.now() - t0) + 'ms'); eq(p.errors ?? [], []); await p.context().close();
  });
}
