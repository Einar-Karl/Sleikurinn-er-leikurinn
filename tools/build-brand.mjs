// Renders the share image (og.png, 1200x630) and the app icons from HTML with Playwright. Run once; commit the PNGs.
//   node tools/build-brand.mjs     (needs the site served at BASE, default http://localhost:8123/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const b = await chromium.launch(); fs.mkdirSync(path.join(ROOT, 'icons'), { recursive: true });
const shot = async (w, h, html, file, scale = 1) => { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale }); await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: path.join(ROOT, file) }); await p.close(); };
const icon = (bg) => `<body style="margin:0;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;background:${bg};font-size:62vmin;line-height:1">🍭</body>`;
await shot(512, 512, icon('#1a3a8a'), 'icons/icon-512.png'); await shot(192, 192, icon('#1a3a8a'), 'icons/icon-192.png'); await shot(180, 180, icon('#1a3a8a'), 'icons/apple-touch-icon.png');
const tiles = ['♠️ Solitaire', '🀄 Mahjong', '⚫ Go', '🔢 Sudoku', '🧱 Tetris', '🐍 Snake', '🃏 Hearts', '💣 Minesweeper'];
await shot(1200, 630, `<body style="margin:0;width:1200px;height:630px;background:#f3ecd6;font-family:Verdana,sans-serif;color:#14143c;display:flex;flex-direction:column;border:14px solid #14143c;box-sizing:border-box">
<div style="background:#1a3a8a;color:#fff;padding:26px 40px;display:flex;align-items:center;gap:24px;border-bottom:10px solid #14143c"><span style="font-size:96px">🍭</span><div><div style="font:800 64px 'Courier New',monospace;text-shadow:4px 4px 0 #000">Sleikurinn er leikurinn</div><div style="font-size:30px;opacity:.9">Free classic games · No sign-up · No fuss</div></div></div>
<div style="padding:34px 40px;display:grid;grid-template-columns:repeat(4,1fr);gap:18px;flex:1">${tiles.map(t => `<div style="background:#fffdf5;border:5px solid #14143c;box-shadow:7px 7px 0 #14143c;display:flex;align-items:center;justify-content:center;text-align:center;font:700 30px Verdana,sans-serif;padding:8px">${t}</div>`).join('')}</div>
<div style="background:#c8102e;color:#fff;font:800 34px Verdana,sans-serif;text-align:center;padding:16px;border-top:8px solid #14143c">41 games · 9 languages · Play in one tap</div></body>`, 'og.png');
await b.close(); console.log('wrote og.png and icons/');
