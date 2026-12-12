/* Site settings you may fill in (all optional).
 *   contact:   a public contact e-mail shown on the About and Privacy pages (ad networks like to see one).
 *   ads:       see the block below. Also put your seller line in ads.txt.
 *   analytics: privacy-friendly stats. Plausible example: { src: 'https://plausible.io/js/script.js', domain: 'your-domain.com' }
 *              Events sent: play (game opened), win, daily (daily challenge done), medal. Use them as conversions for ad tests.
 */
window.SEL_SITE = {
  contact: '',
  analytics: null,
  // Ads stay OFF (no script, no cookie, no empty box) until enabled. With Google AdSense: enabled: true, client: 'ca-pub-XXXXXXXXXXXXXXXX',
  // slots: ad-unit IDs from your AdSense account (home = between game sections, play = below the game board). consent: 'banner' asks every
  // visitor first (safe everywhere); 'off' skips the banner — only if you serve regions that don't require consent.
  ads: { enabled: false, client: '', consent: 'banner', slots: { home: '', play: '' } },
};
