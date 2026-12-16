// Growth features: static search pages (SEO), share button, daily leaderboard (against a mocked REST API)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export default async function ({ N, test, page, load, ok, eq, BASE }) {
  const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];

  await test('seo: 9 languages × (every game + index) static pages, sitemap, robots; titles, canonical, hreflang, working internal links', async () => {
    let n = 0; const bad = [];
    for (const l of LANGS) {
      const files = fs.readdirSync(path.join(ROOT, 'g', l)).filter(f => f.endsWith('.html')); eq(files.length, N + 7, l);
      for (const f of files) {
        const h = fs.readFileSync(path.join(ROOT, 'g', l, f), 'utf8'); n++;
        const title = (h.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
        if (title.length < 8 || title.length > 110) bad.push(l + '/' + f + ' title ' + title.length);
        if (!/<meta name="description" content="[^"]{4,}"/.test(h)) bad.push(l + '/' + f + ' description');
        if (!new RegExp('<html lang="' + l + '" dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '"').test(h)) bad.push(l + '/' + f + ' lang/dir');
        if (!h.includes('rel="canonical"') || (h.match(/hreflang="/g) || []).length < (f === 'index.html' ? 9 : 10)) bad.push(l + '/' + f + ' canonical/hreflang');
        if (!/<h1>/.test(h)) bad.push(l + '/' + f + ' h1');
        for (const m of h.matchAll(/href="((?:\.\.\/)*[\w./-]+\.(?:html|css))(?:[?#][^"]*)?"/g)) { const t = path.join(ROOT, 'g', l, m[1]); if (!fs.existsSync(t)) bad.push(l + '/' + f + ' broken ' + m[1]); }
        if (f !== 'index.html' && !f.startsWith('cat-') && !/play\.html\?g=[\w]+&amp;lang=/.test(h)) bad.push(l + '/' + f + ' play link');
        if (f !== 'index.html' && !f.startsWith('cat-') && !/class="rl-steps"/.test(h)) bad.push(l + '/' + f + ' rules missing');
      }
    }
    eq(n, 9 * (N + 7)); eq(bad.slice(0, 5), []);
    const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'); eq((sm.match(/<loc>/g) || []).length, 1 + 9 * (N + 7) + 2); /* home + 9 x (games + index + 6 categories) + About + Privacy */
    { const h = fs.readFileSync(path.join(ROOT, 'g/de/schafkopf.html'), 'utf8'); ok(/<title>Schafkopf online spielen/.test(h), 'de search title'); ok(h.includes('"FAQPage"') && h.includes('Ist Schafkopf kostenlos?'), 'faq'); ok(h.includes('href="cat-cards.html"'), 'category link'); }
    { const h = fs.readFileSync(path.join(ROOT, 'g/ja/cat-asia.html'), 'utf8'); ok(/<h1>アジアの定番ゲーム<\/h1>/.test(h) && (h.match(/class="tile"/g) || []).length >= 10, 'ja category page'); }
    ok(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8').includes('Sitemap:'), 'robots');
    ok(/[぀-ヿ㐀-鿿]/.test(fs.readFileSync(path.join(ROOT, 'g/ja/mahjong.html'), 'utf8')), 'ja page is Japanese');
  });

  await test('seo: a static page opens cleanly on a phone, fits the screen, and its Play button starts the game in that language', async () => {
    for (const [l, id] of [['ja', 'mahjong'], ['ar', 'battleship'], ['es', 'sudoku']]) {
      const p = await page({ viewport: { width: 390, height: 800 }, mobile: true, touch: true }); await p.goto(BASE + `g/${l}/${id}.html`); await p.waitForSelector('h1');
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(ov <= 1, l + ' overflow ' + ov);
      await p.click('a.btn.primary'); await p.waitForFunction(() => window.Game && document.querySelector('#game').children.length > 0, null, { timeout: 8000 });
      eq(await p.evaluate(() => new URLSearchParams(location.search).get('g')), id); eq(await p.evaluate(() => document.documentElement.lang), l);
      eq(p.errors, []); await p.context().close();
    }
  });

  const winLights = p => p.evaluate(() => { const L = window.__lo, a = Array(25).fill(0); L.press(a, 6); L.g = a; L.tap(6); });

  await test('share: win dialog has a Share button; it uses the native share sheet when there is one, otherwise copies text + link', async () => {
    let p = await page(); await p.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); window.__clip = null; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; });
    await load(p, 'lightsout'); await winLights(p); await p.waitForSelector('.modal-back'); ok((await p.$$eval('.modal .btn', b => b.map(x => x.textContent))).some(t => t.includes('Share')), 'share button');
    await p.click('text=📤'); await p.waitForFunction(() => window.__clip); const clip = await p.evaluate(() => window.__clip);
    ok(clip.includes('Lights Out') && clip.includes('Fewest moves: 1') && /play\.html\?g=lightsout&lang=en/.test(clip) && !clip.includes('📅'), clip); eq(p.errors, []); await p.context().close();
    p = await page(); await p.addInitScript(() => { window.__shared = null; navigator.share = d => { window.__shared = d; return Promise.resolve(); }; });
    await load(p, 'lightsout'); await winLights(p); await p.waitForSelector('.modal-back'); await p.click('text=📤'); await p.waitForFunction(() => window.__shared);
    ok((await p.evaluate(() => window.__shared.url)).includes('lightsout'), 'native share url'); await p.context().close();
    p = await page(); await p.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; window.__today = '2026-03-05'; });
    await p.goto(BASE + 'play.html?g=lightsout&daily=1'); await p.waitForFunction(() => window.__lo); await winLights(p); await p.waitForSelector('.modal-back'); await p.click('text=📤'); await p.waitForFunction(() => window.__clip);
    const c2 = await p.evaluate(() => window.__clip); ok(c2.includes('📅 2026-03-05') && c2.includes('🔥 1') && c2.includes('daily=1'), c2); await p.context().close();
  });

  await test('share: losing a normal game offers no Share; losing a daily score game (Snake) does and counts as played', async () => {
    let p = await page(); await load(p, 'tictactoe'); await p.evaluate(() => window.__ui.lose('Game over', '<p>x</p>')); await p.waitForSelector('.modal-back');
    eq((await p.$$eval('.modal .btn', b => b.map(x => x.textContent))).some(t => t.includes('Share')), false); await p.context().close();
    p = await page(); await p.addInitScript(() => { window.__today = '2026-03-05'; }); await p.goto(BASE + 'play.html?g=snake&daily=1'); await p.waitForFunction(() => window.__ui);
    await p.evaluate(() => { window.__ui.record(false, { metric: 120, label: 'Best score' }); window.__ui.lose('Game over', '<p>120</p>'); }); await p.waitForSelector('.modal-back');
    eq(await p.evaluate(() => SEL.daily.done('snake')), true); ok((await p.$$eval('.modal .btn', b => b.map(x => x.textContent))).some(t => t.includes('Share')), 'share on daily loss'); await p.context().close();
  });

  const LB = 'http://lb.test/api/scores';
  const mockLb = async (p, rows, opts = {}) => {
    const log = []; await p.route('http://lb.test/**', async r => {
      const rq = r.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      log.push({ m: rq.method(), u: rq.url(), b: rq.postData() });
      if (opts.fail) return r.fulfill({ status: 500, headers: cors, body: 'x' });
      if (rq.method() === 'POST') { rows.push(JSON.parse(rq.postData())); return r.fulfill({ status: 200, headers: cors, body: '' }); }
      return r.fulfill({ status: 200, headers: Object.assign({ 'content-type': 'application/json' }, cors), body: JSON.stringify(rows.slice(0, 10).map(x => ({ nick: x.nick, score: x.score }))) });
    }); return log;
  };

  await test('leaderboard: hidden without a server; with one, a daily win can submit a score under a nickname and the top 10 shows it', async () => {
    let p = await page(); await p.addInitScript(() => { window.__today = '2026-03-05'; }); await p.goto(BASE + 'play.html?g=lightsout&daily=1'); await p.waitForFunction(() => window.__lo);
    eq(await p.$('#lbBtn'), null, 'no leaderboard button when SEL_NET is empty'); await winLights(p); await p.waitForSelector('.modal-back'); eq(await p.$('.lb-nick'), null); await p.context().close();

    p = await page(); const rows = [{ nick: 'Anna', score: 5 }]; const log = await mockLb(p, rows);
    await p.addInitScript(u => { window.SEL_NET = { scores: u }; window.__today = '2026-03-05'; }, LB);
    await p.goto(BASE + 'play.html?g=lightsout&daily=1'); await p.waitForFunction(() => window.__lo); await p.waitForSelector('#lbBtn');
    await p.click('#lbBtn'); await p.waitForSelector('.lb-list'); eq(await p.$$eval('.lb-list li b', b => b.map(x => x.textContent)), ['Anna']);
    const get = log.find(x => x.m === 'GET'); ok(get.u.includes('day=2026-03-05') && get.u.includes('game=lightsout') && get.u.includes('dir=asc'), get.u); await p.keyboard.press('Escape');
    await winLights(p); await p.waitForSelector('.lb-nick'); await p.fill('.lb-nick', '  Einar  '); await p.click('text=🏆 Submit score');
    await p.waitForSelector('.lb-list'); const post = log.find(x => x.m === 'POST'); eq(JSON.parse(post.b), { day: '2026-03-05', game: 'lightsout', nick: 'Einar', score: 1, lower: true });
    eq(await p.$$eval('.lb-list li b', b => b.map(x => x.textContent)), ['Anna', 'Einar']); eq(await p.evaluate(() => JSON.parse(localStorage.getItem('sel.nick'))), 'Einar');
    eq(p.errors, []); await p.context().close();
  });

  await test('leaderboard: server errors are handled politely (message, no crash); score games rank high-to-low', async () => {
    let p = await page(); await mockLb(p, [], { fail: true });
    await p.addInitScript(u => { window.SEL_NET = { scores: u }; window.__today = '2026-03-05'; }, LB);
    await p.goto(BASE + 'play.html?g=lightsout&daily=1'); await p.waitForSelector('#lbBtn'); await p.click('#lbBtn'); await p.waitForSelector('.modal');
    ok((await p.textContent('.modal')).includes('Could not reach the leaderboard'), await p.textContent('.modal')); await p.context().close();
    p = await page(); const log = await mockLb(p, []); await p.addInitScript(u => { window.SEL_NET = { scores: u }; window.__today = '2026-03-05'; }, LB);
    await p.goto(BASE + 'play.html?g=snake&daily=1'); await p.waitForSelector('#lbBtn'); await p.click('#lbBtn'); await p.waitForSelector('.modal');
    ok(log.find(x => x.m === 'GET').u.includes('dir=desc'), 'snake is high-to-low'); ok((await p.textContent('.modal')).includes('No scores yet'));
    await p.context().close();
  });
}
