// Vercel serverless function: optional daily leaderboard stored in Upstash Redis (free tier), one sorted set per game per day.
// Env: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN (Vercel Marketplace -> Upstash Redis fills these for you).
// GET  /api/scores?game=sudoku&day=2026-12-11&dir=asc   -> [{nick,score}] top 10
// POST /api/scores {day,game,nick,score}                -> stores one score per nickname (keeps the better one)
// Honest limit: scores come from the browser, so a determined cheater can post fake numbers (sanity-capped here).
const GAME = /^[a-z0-9]{1,20}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
// Optional: ALLOWED_ORIGINS="https://yourdomain.com,https://www.yourdomain.com" blocks other websites from using this endpoint.
const originOk = req => { const allow = (process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean); if (!allow.length) return true; const o = req.headers.origin || (req.headers.referer || '').replace(/^(https?:\/\/[^/]+).*$/, '$1'); return allow.includes(o); };
const redis = async cmd => {
  const r = await fetch(process.env.UPSTASH_REDIS_REST_URL, { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('redis ' + r.status); return (await r.json()).result;
};
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!originOk(req)) { res.status(403).json({ error: 'origin not allowed' }); return; }
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) { res.status(503).json({ error: 'leaderboard storage not configured' }); return; }
  try {
    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const nick = String(b.nick || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16), score = Number(b.score), today = Date.now();
      const dayMs = Date.parse(b.day + 'T00:00:00Z');
      if (!GAME.test(b.game || '') || !DAY.test(b.day || '') || !nick || !(score >= 0 && score <= 1e9) || Math.abs(today - dayMs) > 2 * 864e5) { res.status(400).json({ error: 'bad score' }); return; }
      const lowerBetter = !!b.lower; const key = 'sel:' + b.day + ':' + b.game + (lowerBetter ? ':asc' : ':desc');
      await redis(['ZADD', key, lowerBetter ? 'LT' : 'GT', String(score), nick]); await redis(['EXPIRE', key, '604800']);
      res.status(200).json({ ok: true }); return;
    }
    const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    if (!GAME.test(q.game || '') || !DAY.test(q.day || '')) { res.status(400).json({ error: 'bad query' }); return; }
    const out = await redis([q.dir === 'asc' ? 'ZRANGE' : 'ZREVRANGE', 'sel:' + q.day + ':' + q.game + (q.dir === 'asc' ? ':asc' : ':desc'), '0', '9', 'WITHSCORES']);
    const rows = []; for (let i = 0; i < out.length; i += 2) rows.push({ nick: out[i], score: Number(out[i + 1]) });
    res.status(200).json(rows);
  } catch (e) { res.status(502).json({ error: 'storage error' }); }
};
