// Generates one static, crawlable page per game per language (g/<lang>/<id>.html),
// a language index page, sitemap.xml and robots.txt — so search engines can find
// "free mahjong solitaire" in English, 麻雀ソリティア 無料 in Japanese, and so on.
//
//   SITE_URL=https://your-domain.example node tools/build-seo.mjs
//
// It reads names, blurbs and rules from the real site (via a headless browser), so the
// pages can never drift out of sync with the translations in js/. Re-run after any text change.
// Needs: the site served at BASE (default http://localhost:8123/) and Playwright.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE || 'http://localhost:8123/';
const SITE = (process.env.SITE_URL || 'https://www.example.com').replace(/\/$/, '');
const LANGS = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'de', 'ja', 'ko'];
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const browser = await chromium.launch();
const data = {};
for (const lang of LANGS) {
  const ctx = await browser.newContext({ locale: 'en-US' });
  await ctx.addInitScript(l => localStorage.setItem('sel.lang', JSON.stringify(l)), lang);
  const p = await ctx.newPage();
  await p.goto(BASE + 'index.html'); await p.waitForSelector('.tile');
  await p.addScriptTag({ url: BASE + 'js/rules/' + lang + '.js' });
  data[lang] = await p.evaluate(l => {
    const S = window.SEL, R = (window.SEL_RULES || {})[l] || {};
    return {
      dir: document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr',
      ui: { play: S.tr('play'), goal: S.tr('goalLbl'), steps: S.tr('stepsLbl'), all: S.tr('all'), site: 'Sleikurinn er leikurinn', daily: S.tr('daily'), foot: S.tr('foot') },
      games: S.GAMES.map(g => ({ id: g.id, icon: g.icon, cat: g.cat, name: S.gname(g), blurb: S.gblurb(g), tag: g.tag ? S.gtag(g) : '', rules: R[g.id] || null })),
    };
  }, lang);
  await ctx.close();
}
await browser.close();

const rel = (lang, id) => `${lang}/${id}.html`;
const alt = id => LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}/g/${rel(l, id)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}/g/${rel('en', id)}">`;
const head = (lang, d, title, desc, canonical, extra) => `<!DOCTYPE html>
<html lang="${lang}" dir="${d.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
${extra || ''}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E🍭%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="../../css/style.css"><link rel="stylesheet" href="../../css/skin-retro.css">
</head>
<body data-page="seo">
<header class="site-head"><div class="wrap"><a class="logo" href="../../index.html?lang=${lang}"><span class="pop">🍭</span><span>${esc(d.ui.site)}</span></a></div></header>
<main class="wrap">
`;
const foot = d => `</main>\n<footer class="site-foot">🍭 ${esc(d.ui.site)} — ${esc(d.ui.foot)}</footer>\n</body>\n</html>\n`;

let count = 0; const urls = [];
for (const lang of LANGS) {
  const d = data[lang]; const dir = path.join(ROOT, 'g', lang); fs.mkdirSync(dir, { recursive: true });
  for (const g of d.games) {
    const title = `${g.name} — ${g.tag ? g.tag + ' · ' : ''}${d.ui.site}`;
    const others = d.games.filter(o => o.id !== g.id && o.cat === g.cat).slice(0, 6).concat(d.games.filter(o => o.id !== g.id && o.cat !== g.cat).slice(0, 4));
    const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Game', name: g.name, description: g.blurb, inLanguage: lang, url: `${SITE}/g/${rel(lang, g.id)}`, isAccessibleForFree: true, gamePlatform: 'Web browser' });
    let h = head(lang, d, title, g.blurb, `${SITE}/g/${rel(lang, g.id)}`, alt(g.id) + `\n<script type="application/ld+json">${ld}</script>`);
    h += `<h1>${g.icon} ${esc(g.name)}</h1>\n<p class="sub">${esc(g.blurb)}</p>\n<p><a class="btn primary big" href="../../play.html?g=${g.id}&amp;lang=${lang}">${esc(d.ui.play)}</a></p>\n`;
    if (g.rules) h += `<div class="rl"><div class="rl-goal"><b>🎯 ${esc(d.ui.goal)}</b><span>${esc(g.rules.g)}</span></div><h2 class="rl-h">${esc(d.ui.steps)}</h2><ol class="rl-steps">${g.rules.s.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>\n`;
    h += `<h2>${esc(d.ui.all)}</h2>\n<p class="seo-links">${others.map(o => `<a href="${o.id}.html">${o.icon} ${esc(o.name)}</a>`).join(' ')} <a href="index.html">${esc(d.ui.all)}</a></p>\n`;
    h += `<p class="seo-links">${LANGS.filter(l => l !== lang).map(l => `<a hreflang="${l}" href="../${rel(l, g.id)}">${esc(data[l].games.find(x => x.id === g.id).name)} (${l})</a>`).join(' ')}</p>\n`;
    fs.writeFileSync(path.join(dir, g.id + '.html'), h + foot(d)); count++; urls.push(`${SITE}/g/${rel(lang, g.id)}`);
  }
  let h = head(lang, d, `${d.ui.all} — ${d.ui.site}`, d.games.slice(0, 6).map(x => x.name).join(', '), `${SITE}/g/${lang}/index.html`, LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}/g/${l}/index.html">`).join('\n'));
  h += `<h1>🍭 ${esc(d.ui.all)}</h1>\n<div class="grid">${d.games.map(g => `<a class="tile" href="${g.id}.html"><div class="art"><span>${g.icon}</span></div><div class="info"><h3>${esc(g.name)}</h3><p>${esc(g.blurb)}</p><span class="playbtn">${esc(d.ui.play)}</span></div></a>`).join('')}</div>\n`;
  fs.writeFileSync(path.join(dir, 'index.html'), h + foot(d)); urls.push(`${SITE}/g/${lang}/index.html`); count++;
}
const sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', `<url><loc>${SITE}/</loc></url>`, ...urls.map(u => `<url><loc>${u}</loc></url>`), '</urlset>', ''].join('\n');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`wrote ${count} pages, sitemap.xml (${urls.length + 1} urls), robots.txt; SITE_URL=${SITE}`);
