/* Online-play settings (all optional — leave as is and rooms work between two tabs on one device).
 *
 * Online rooms use Ably (https://ably.com) purely as a message relay; the browser gets a short-lived token from
 * /api/ably-token (a Vercel function in this repo), so no secret ever reaches the page. To switch it on:
 *   1. Create a free Ably account + app, copy an API key ("appId.keyId:secret").
 *   2. Vercel -> your project -> Settings -> Environment Variables: ABLY_API_KEY = that key. Redeploy.
 *   3. Set authUrl below to '/api/ably-token'.
 * Optional daily leaderboard: add the Upstash Redis integration in Vercel (it fills UPSTASH_REDIS_REST_URL / _TOKEN)
 * and set scores: true.
 */
window.SEL_NET = {
  authUrl: '',   // '/api/ably-token'  -> internet play, quick match and open-rooms list
  scores: false, // true               -> daily leaderboard (/api/scores)
};
