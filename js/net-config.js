/* Online-play server settings.
 *
 * Online rooms use a Supabase Realtime "broadcast" channel purely as a message relay
 * (no database tables, no server code). To switch it on:
 *   1. Create a (dedicated, free) Supabase project.
 *   2. Put its URL host and its publishable (anon) key below.
 * The key is designed to be public. Leave `url` empty to keep rooms local to this device (two browser tabs).
 */
window.SEL_NET = {
  url: '',   // e.g. 'wss://YOUR-PROJECT-REF.supabase.co/realtime/v1/websocket'
  key: '',   // e.g. 'sb_publishable_...' or the legacy anon JWT
};
