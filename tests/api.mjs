import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const root = new URL('../api/', import.meta.url).pathname;
const mkRes = () => { const r = { code: 200, headers: {}, body: null, status(c) { r.code = c; return r; }, setHeader(k, v) { r.headers[k] = v; return r; }, json(b) { r.body = b; return r; }, send(b) { r.body = b; return r; } }; return r; };
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++; };
// --- ably token
const calls = []; global.fetch = async (url, o) => { calls.push([url, o]); return { ok: true, status: 200, text: async () => JSON.stringify({ token: 'T' }), json: async () => ({ result: 'x' }) }; };
const tok = require(root + 'ably-token.js');
let r = mkRes(); await tok({ query: { clientId: 'abc12345' } }, r); ok(r.code === 503, 'no key -> 503');
process.env.ABLY_API_KEY = 'app.key:secret';
r = mkRes(); await tok({ query: { clientId: 'bad id!' } }, r); ok(r.code === 400, 'bad clientId -> 400');
r = mkRes(); await tok({ query: { clientId: 'abc12345' } }, r);
const [u, o] = calls[0]; const b = JSON.parse(o.body);
ok(r.code === 200 && r.body === '{"token":"T"}', 'token passthrough'); ok(u === 'https://rest.ably.io/keys/app.key/requestToken', 'url ' + u);
ok(o.headers.Authorization === 'Basic ' + Buffer.from('app.key:secret').toString('base64'), 'basic auth uses the key server-side');
ok(b.clientId === 'abc12345' && JSON.parse(b.capability)['sel-*'].join() === 'publish,subscribe,presence' && Object.keys(JSON.parse(b.capability)).length === 1, 'capability limited to sel-* channels');
ok(!String(r.body).includes('secret'), 'secret not in response');
// --- scores
const scores = require(root + 'scores.js'); const store = new Map();
global.fetch = async (url, o) => { const cmd = JSON.parse(o.body); const [c, key, ...a] = cmd; let result = null;
  if (c === 'ZADD') { const m = store.get(key) || new Map(); const [mode, sc, nick] = a; const old = m.get(nick); if (old === undefined || (mode === 'LT' ? Number(sc) < old : Number(sc) > old)) m.set(nick, Number(sc)); store.set(key, m); result = 1; }
  else if (c === 'EXPIRE') result = 1; else { const m = [...(store.get(key) || new Map())].sort((x, y) => c === 'ZRANGE' ? x[1] - y[1] : y[1] - x[1]).slice(0, 10); result = m.flatMap(x => [x[0], String(x[1])]); }
  return { ok: true, status: 200, json: async () => ({ result }) }; };
delete process.env.UPSTASH_REDIS_REST_URL; r = mkRes(); await scores({ method: 'GET', query: { game: 'sudoku', day: '2026-12-11' } }, r); ok(r.code === 503, 'scores without storage -> 503');
process.env.UPSTASH_REDIS_REST_URL = 'https://x'; process.env.UPSTASH_REDIS_REST_TOKEN = 't';
const today = new Date().toISOString().slice(0, 10);
const post = (b) => { const rr = mkRes(); return scores({ method: 'POST', body: b }, rr).then(() => rr); };
ok((await post({ day: today, game: 'sudoku', nick: 'Anna', score: 300, lower: true })).code === 200, 'post ok');
await post({ day: today, game: 'sudoku', nick: 'Anna', score: 500, lower: true }); await post({ day: today, game: 'sudoku', nick: 'Bo', score: 200, lower: true });
r = mkRes(); await scores({ method: 'GET', query: { game: 'sudoku', day: today, dir: 'asc' } }, r); ok(JSON.stringify(r.body) === JSON.stringify([{ nick: 'Bo', score: 200 }, { nick: 'Anna', score: 300 }]), 'asc board keeps each nick\'s better score: ' + JSON.stringify(r.body));
ok((await post({ day: '2020-01-01', game: 'sudoku', nick: 'Old', score: 1 })).code === 400, 'old day rejected'); ok((await post({ day: today, game: 'Su doku', nick: 'X', score: 1 })).code === 400, 'bad game rejected');
ok((await post({ day: today, game: 'sudoku', nick: '<b>', score: -5 })).code === 400, 'negative score rejected'); ok((await post({ day: today, game: 'sudoku', nick: '   ', score: 5 })).code === 400, 'blank nick rejected');
console.log(fails ? 'FAILED ' + fails : 'all api checks passed'); process.exit(fails ? 1 : 0);
