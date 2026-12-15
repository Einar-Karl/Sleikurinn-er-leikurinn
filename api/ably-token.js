// Vercel serverless function: hands the browser a short-lived Ably token so the secret API key never reaches the page.
// Set ABLY_API_KEY (format "appId.keyId:secret") in Vercel -> Project -> Settings -> Environment Variables.
// Optional: ALLOWED_ORIGINS="https://yourdomain.com" stops other websites from minting tokens on your Ably quota.
const originOk = req => { const allow = (process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean); if (!allow.length) return true; const o = req.headers.origin || (req.headers.referer || '').replace(/^(https?:\/\/[^/]+).*$/, '$1'); return allow.includes(o); };
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!originOk(req)) { res.status(403).json({ error: 'origin not allowed' }); return; }
  const key = process.env.ABLY_API_KEY;
  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  // ?check=1 lets the page find out whether internet play is switched on, without minting a token
  if (q.check) { res.status(200).json({ ok: !!(key && key.includes(':')) }); return; }
  if (!key || !key.includes(':')) { res.status(503).json({ error: 'ABLY_API_KEY is not set' }); return; }
  const clientId = String(q.clientId || '').toLowerCase();
  if (!/^[a-z0-9]{4,24}$/.test(clientId)) { res.status(400).json({ error: 'bad clientId' }); return; }
  const keyName = key.split(':')[0];
  try {
    const r = await fetch('https://rest.ably.io/keys/' + encodeURIComponent(keyName) + '/requestToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(key).toString('base64') },
      // clients may only use channels that start with "sel-" and cannot touch anything else on the account
      body: JSON.stringify({ clientId, ttl: 3600000, capability: JSON.stringify({ 'sel-*': ['publish', 'subscribe', 'presence'] }) }),
    });
    const body = await r.text();
    res.status(r.ok ? 200 : 502).setHeader('Content-Type', 'application/json');
    res.send(r.ok ? body : JSON.stringify({ error: 'ably ' + r.status }));
  } catch (e) { res.status(502).json({ error: 'ably unreachable' }); }
};
