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
import { T, CATS, fill } from './seo-text.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE || 'http://localhost:8123/';
const SITE = (process.env.SITE_URL || 'https://sleikurinn-er-leikurinn.vercel.app').replace(/\/$/, '');
const TODAY = process.env.LASTMOD || new Date().toISOString().slice(0, 10);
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
      games: S.GAMES.map(g => ({ id: g.id, icon: g.icon, cat: g.cat, name: S.gname(g), blurb: S.gblurb(g), tag: g.tag ? S.gtag(g) : '', net: !!g.net, rules: R[g.id] || null })),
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
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#1a3a8a"><link rel="manifest" href="../../manifest.webmanifest"><link rel="apple-touch-icon" href="../../icons/apple-touch-icon.png">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${canonical}"><meta property="og:site_name" content="Sleikurinn er leikurinn"><meta property="og:locale" content="${lang}"><meta property="og:image" content="${SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE}/og.png">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E🍭%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="../../css/style.css"><link rel="stylesheet" href="../../css/skin-retro.css">
</head>
<body data-page="seo">
<header class="site-head"><div class="wrap"><a class="logo" href="../../index.html?lang=${lang}"><span class="pop">🍭</span><span>${esc(d.ui.site)}</span></a></div></header>
<main class="wrap">
`;
const foot = d => `</main>\n<footer class="site-foot">🍭 ${esc(d.ui.site)} — ${esc(d.ui.foot)} · <a href="../../about.html">About</a> · <a href="../../privacy.html">Privacy</a></footer>\n</body>\n</html>\n`;

let count = 0; const urls = [];
for (const lang of LANGS) {
  const d = data[lang]; const dir = path.join(ROOT, 'g', lang); fs.mkdirSync(dir, { recursive: true });
  for (const g of d.games) {
    const t = T[lang], cn = t.catsH[g.cat], cl = t.cats[g.cat];
    const title = fill(t.game, { n: g.name });
    const desc = `${g.blurb} ${t.tail}`;
    const same = d.games.filter(o => o.id !== g.id && o.cat === g.cat), others = d.games.filter(o => o.cat !== g.cat).filter((o, i, a) => a.findIndex(x => x.cat === o.cat) === i);
    const url = `${SITE}/g/${rel(lang, g.id)}`, catUrl = `${SITE}/g/${lang}/cat-${g.cat}.html`;
    const faq = [...t.faq, g.net ? t.faqNet : t.faqSave].map(([q, a]) => [fill(q, { n: g.name }), fill(a, { n: g.name })]);
    const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': ['VideoGame', 'WebApplication'], name: g.name, description: g.blurb, inLanguage: lang, url, image: `${SITE}/og.png`, isAccessibleForFree: true, gamePlatform: 'Web browser', applicationCategory: 'GameApplication', operatingSystem: 'Any', genre: cn, playMode: g.net ? ['SinglePlayer', 'MultiPlayer'] : 'SinglePlayer', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@type': 'Organization', name: 'Sleikurinn er leikurinn', url: SITE } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: d.ui.site, item: `${SITE}/g/${lang}/index.html` }, { '@type': 'ListItem', position: 2, name: cn, item: catUrl }, { '@type': 'ListItem', position: 3, name: g.name, item: url }] },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }]);
    let h = head(lang, d, title, desc, url, alt(g.id) + `\n<script type="application/ld+json">${ld}</script>`);
    h += `<nav class="crumbs"><a href="index.html">${esc(d.ui.site)}</a> › <a href="cat-${g.cat}.html">${esc(cn)}</a> › ${esc(g.name)}</nav>\n`;
    h += `<h1>${g.icon} ${esc(g.name)}</h1>\n<p class="sub">${esc(g.blurb)}</p>\n<p><a class="btn primary big" href="../../play.html?g=${g.id}&amp;lang=${lang}">${esc(d.ui.play)}</a></p>\n<p>${esc(t.tail)}</p>\n`;
    if (g.rules) h += `<div class="rl"><div class="rl-goal"><b>🎯 ${esc(d.ui.goal)}</b><span>${esc(g.rules.g)}</span></div><h2 class="rl-h">${esc(d.ui.steps)}</h2><ol class="rl-steps">${g.rules.s.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>\n`;
    h += `<h2>${esc(t.faqH)}</h2>\n<div class="seo-faq">${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</div>\n`;
    h += `<h2>${esc(fill(t.more, { c: cl.split(/[:：]/)[0] }))}</h2>\n<p class="seo-links">${same.map(o => `<a href="${o.id}.html">${o.icon} ${esc(o.name)}</a>`).join(' ')}</p>\n`;
    h += `<p class="seo-links">${others.map(o => `<a href="cat-${o.cat}.html">${esc(t.catsH[o.cat])}</a>`).join(' ')} <a href="index.html">${esc(d.ui.all)}</a></p>\n`;
    h += `<p class="seo-links">${LANGS.filter(l => l !== lang).map(l => `<a hreflang="${l}" href="../${rel(l, g.id)}">${esc(data[l].games.find(x => x.id === g.id).name)} (${l})</a>`).join(' ')}</p>\n`;
    fs.writeFileSync(path.join(dir, g.id + '.html'), h + foot(d)); count++; urls.push(url);
  }
  for (const c of CATS) {
    const t = T[lang], list = d.games.filter(g => g.cat === c); if (!list.length) continue;
    const url = `${SITE}/g/${lang}/cat-${c}.html`;
    const ld = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.catsH[c], inLanguage: lang, url, mainEntity: { '@type': 'ItemList', itemListElement: list.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: `${SITE}/g/${rel(lang, g.id)}` })) } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: d.ui.site, item: `${SITE}/g/${lang}/index.html` }, { '@type': 'ListItem', position: 2, name: t.catsH[c], item: url }] }]);
    const intro = fill(t.catIntro, { c: t.cats[c].split(/[:：]/)[0], k: list.length });
    let h = head(lang, d, fill(t.cat, { c: t.catsH[c] }), `${intro} ${list.slice(0, 6).map(g => g.name).join(', ')}…`, url, LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}/g/${l}/cat-${c}.html">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE}/g/en/cat-${c}.html">\n<script type="application/ld+json">${ld}</script>`);
    h += `<nav class="crumbs"><a href="index.html">${esc(d.ui.site)}</a> › ${esc(t.catsH[c])}</nav>\n<h1>${esc(t.catsH[c])}</h1>\n<p class="sub">${esc(intro)}</p>\n`;
    h += `<div class="grid">${list.map(g => `<a class="tile" href="${g.id}.html"><div class="art"><span>${g.icon}</span></div><div class="info"><h3>${esc(g.name)}</h3><p>${esc(g.blurb)}</p><span class="playbtn">${esc(d.ui.play)}</span></div></a>`).join('')}</div>\n`;
    h += `<p class="seo-links">${CATS.filter(o => o !== c).map(o => `<a href="cat-${o}.html">${esc(t.catsH[o])}</a>`).join(' ')} <a href="index.html">${esc(d.ui.all)}</a></p>\n`;
    fs.writeFileSync(path.join(dir, `cat-${c}.html`), h + foot(d)); count++; urls.push(url);
  }
  let h = head(lang, d, T[lang].all, `${T[lang].tail} ${d.games.slice(0, 8).map(x => x.name).join(', ')}…`, `${SITE}/g/${lang}/index.html`, LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}/g/${l}/index.html">`).join('\n'));
  h += `<h1>🍭 ${esc(T[lang].all)}</h1>\n<p class="seo-links">${CATS.map(c => `<a href="cat-${c}.html">${esc(T[lang].catsH[c])}</a>`).join(' ')}</p>\n<div class="grid">${d.games.map(g => `<a class="tile" href="${g.id}.html"><div class="art"><span>${g.icon}</span></div><div class="info"><h3>${esc(g.name)}</h3><p>${esc(g.blurb)}</p><span class="playbtn">${esc(d.ui.play)}</span></div></a>`).join('')}</div>\n`;
  fs.writeFileSync(path.join(dir, 'index.html'), h + foot(d)); urls.push(`${SITE}/g/${lang}/index.html`); count++;
}
const alts = (f) => LANGS.map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${f(l)}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${f('en')}"/>`;
const entries = [`<url><loc>${SITE}/</loc><lastmod>${TODAY}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`];
for (const lang of LANGS) {
  entries.push(`<url><loc>${SITE}/g/${lang}/index.html</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>${alts(l => `${SITE}/g/${l}/index.html`)}</url>`);
  for (const c of CATS) entries.push(`<url><loc>${SITE}/g/${lang}/cat-${c}.html</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority>${alts(l => `${SITE}/g/${l}/cat-${c}.html`)}</url>`);
  for (const g of data[lang].games) entries.push(`<url><loc>${SITE}/g/${lang}/${g.id}.html</loc><lastmod>${TODAY}</lastmod><changefreq>monthly</changefreq><priority>${lang === 'en' ? '0.8' : '0.6'}</priority>${alts(l => `${SITE}/g/${l}/${g.id}.html`)}</url>`);
}
for (const f of ['privacy.html', 'about.html']) entries.push(`<url><loc>${SITE}/${f}</loc><lastmod>${TODAY}</lastmod><priority>0.3</priority></url>`);
const sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">', ...entries, '</urlset>', ''].join('\n');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /trophies.html\n\nSitemap: ${SITE}/sitemap.xml\n`);

// ---- home page: canonical, hreflang, social tags, structured data and a crawlable link list (JS-free) ----
const en = data.en, top = en.games.slice(0, 12);
const homeLd = JSON.stringify([{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sleikurinn er leikurinn', url: SITE + '/', inLanguage: LANGS, description: 'Free classic card games, board games and puzzles in 9 languages. No sign-up.' },
  { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Free games', itemListElement: en.games.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: `${SITE}/g/en/${g.id}.html` })) }]);
const verify = [['google-site-verification', process.env.GOOGLE_SITE_VERIFICATION], ['msvalidate.01', process.env.BING_SITE_VERIFICATION], ['naver-site-verification', process.env.NAVER_SITE_VERIFICATION], ['yandex-verification', process.env.YANDEX_VERIFICATION]].filter(v => v[1]).map(([k, v]) => `<meta name="${k}" content="${esc(v)}">`).join('\n');
const homeHead = `<!--seo:start-->
${verify ? verify + '\n' : ''}<link rel="canonical" href="${SITE}/">
${LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}/g/${l}/index.html">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${SITE}/">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#1a3a8a"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta property="og:title" content="Sleikurinn er leikurinn — free card games &amp; simple games"><meta property="og:description" content="${data.en.games.length} free classic games — Solitaire, Mahjong, Sudoku, Go, Hearts and more — in 9 languages. No sign-up."><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/"><meta property="og:site_name" content="Sleikurinn er leikurinn"><meta property="og:image" content="${SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${SITE}/og.png">
<script type="application/ld+json">${homeLd}</script>
<!--seo:end-->`;
const homeNs = `<!--seo-ns:start-->
<noscript><nav class="wrap" aria-label="All games"><h2>${esc(en.ui.all)}</h2><p>${en.games.map(g => `<a href="g/en/${g.id}.html">${g.icon} ${esc(g.name)}</a>`).join(' · ')}</p><p>${LANGS.map(l => `<a hreflang="${l}" href="g/${l}/index.html">${l.toUpperCase()}</a>`).join(' · ')}</p></nav></noscript>
<!--seo-ns:end-->`;
let idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
idx = idx.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, '').replace(/<!--seo-ns:start-->[\s\S]*?<!--seo-ns:end-->/, '');
idx = idx.replace('</head>', homeHead + '\n</head>').replace('<script src="js/lang/es.js">', homeNs + '\n<script src="js/lang/es.js">');
fs.writeFileSync(path.join(ROOT, 'index.html'), idx);
console.log(`wrote ${count} pages, sitemap.xml (${urls.length + 1} urls), robots.txt; SITE_URL=${SITE}`);
