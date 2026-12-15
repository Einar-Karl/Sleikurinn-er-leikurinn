/* Online-play settings (all optional — leave as is and rooms work between two tabs on one device).
 *
 * Online rooms use Ably (https://ably.com) purely as a message relay; the browser gets a short-lived token from
 * /api/ably-token (a Vercel function in this repo), so no secret ever reaches the page. To switch it on:
 *   1. Create a free Ably account + app, copy an API key ("appId.keyId:secret").
 *   2. Vercel -> your project -> Settings -> Environment Variables: ABLY_API_KEY = that key. Redeploy.
 *   3. That's it: the page asks /api/ably-token?check=1 and switches internet play on by itself.
 * Optional daily leaderboard: add the Upstash Redis integration in Vercel (it fills UPSTASH_REDIS_REST_URL / _TOKEN)
 * and set scores: true.
 */
window.SEL_NET = {
  authUrl: '',   // '' = automatic: internet play switches on by itself once ABLY_API_KEY is set in Vercel (checked via /api/ably-token?check=1)
                 // false = always tabs-only; '/some/url' = use that token URL
  scores: false, // true               -> daily leaderboard (/api/scores)
};
