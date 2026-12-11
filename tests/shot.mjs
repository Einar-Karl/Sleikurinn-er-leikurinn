// usage: node tests/shot.mjs <game> [w] [h] [out]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [,, g, w='1100', h='800', out] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width:+w, height:+h }, deviceScaleFactor:1 });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8123/play.html?g='+g);
await p.waitForTimeout(900);
await p.screenshot({ path: out || `/tmp/claude-0/s/142460558933/scratchpad/${g}.png`, fullPage:true });
console.log('errors:',errs);
await b.close();
