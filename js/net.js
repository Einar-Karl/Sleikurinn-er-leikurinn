/* Online (2-player) rooms: transport adapters + lobby UI.
 * Games call SEL.online(ui, gameId, {optKey, sel, onStart, onMsg, onNew, onGone}). */
(function () {
  'use strict';
  const { el, tr, store } = window.SEL;
  const cfg = () => window.SEL_NET || {};
  const forceLocal = () => new URLSearchParams(location.search).get('net') === 'local';
  const useRealtime = () => !!(cfg().authUrl || cfg().key) && !forceLocal();
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  const pid = Math.random().toString(36).slice(2, 10);

  // ---- transports: open(topic, onmsg) -> { send(obj), close(), ready: Promise } ----
  function localTransport(topic, onmsg) {
    const bc = new BroadcastChannel('sel:' + topic); bc.onmessage = e => onmsg(e.data);
    return { send: m => bc.postMessage(m), close: () => bc.close(), ready: Promise.resolve() };
  }
  // Ably (https://ably.com): the browser loads Ably's official SDK on demand and gets a short-lived token from /api/ably-token,
  // so the secret key never reaches the page. Channels are named "sel-<game>-<code>" (the token only allows "sel-*").
  const ABLY_SDK = 'https://cdn.ably.com/lib/ably.min-2.js';
  let ablyP = null;
  function ablyClient() {
    if (ablyP) return ablyP; const c = cfg();
    ablyP = new Promise((res, rej) => {
      const go = () => { try { const opts = { clientId: pid, echoMessages: false }; if (c.authUrl) { opts.authUrl = c.authUrl; opts.authParams = { clientId: pid }; } else opts.key = c.key; res(new window.Ably.Realtime(opts)); } catch (e) { rej(e); } };
      if (window.Ably) return go(); const s = document.createElement('script'); s.src = c.sdk || ABLY_SDK; s.onload = go; s.onerror = () => rej(new Error('sdk')); document.head.append(s);
    });
    ablyP.catch(() => { ablyP = null; }); return ablyP;
  }
  function realtimeTransport(topic, onmsg) {
    let ch = null, dead = false;
    const ready = ablyClient().then(cl => { ch = cl.channels.get('sel-' + topic); return ch.subscribe('msg', m => onmsg(m.data)).then(() => ch.attach()); });
    return { send: obj => { if (ch && !dead) ch.publish('msg', obj).catch(() => {}); }, close: () => { dead = true; try { ch && ch.detach(); } catch (e) { /* ignore */ } }, ready };
  }
  // Open-room list for quick match: hosts announce themselves in Ably presence on a per-game lobby channel.
  function lobby(gid) {
    let ch = null, entered = false;
    const get = async () => { const cl = await ablyClient(); ch = ch || cl.channels.get('sel-lobby-' + gid); await ch.attach(); return ch; };
    return {
      async list() { const c = await get(); const m = await c.presence.get(); return m.filter(x => x.data && x.data.code && x.clientId !== pid).map(x => ({ code: x.data.code, at: x.data.at })); },
      async enter(code) { const c = await get(); await c.presence.enter({ code, at: Date.now() }); entered = true; },
      async leave() { if (!entered || !ch) return; entered = false; try { await ch.presence.leave(); } catch (e) { /* ignore */ } },
    };
  }
  const open = (topic, onmsg) => (useRealtime() ? realtimeTransport : localTransport)(topic, onmsg);

  // ---- room: host / guest handshake, heartbeat ----
  function Room(gid, lob) {
    let tr_ = null, code = null, role = 0, peer = null, last = 0, hbT = null, chkT = null, joinT = null, closed = false;
    const cb = { connected() {}, gone() {}, msg() {}, error() {} };
    const post = (o) => tr_ && tr_.send(Object.assign({ pid }, o));
    function onraw(m) {
      if (!m || m.pid === pid || (m.to && m.to !== pid)) return;
      if (role === 1) { // host
        if (m.k === 'join') { if (!peer) { peer = m.pid; last = Date.now(); post({ k: 'welcome', to: m.pid }); startBeat(); cb.connected(1); lob && lob.leave(); } else if (peer === m.pid) post({ k: 'welcome', to: m.pid }); else post({ k: 'full', to: m.pid }); return; }
      } else if (role === 2) { // guest
        if (m.k === 'welcome') { const first = !peer; if (first) { peer = m.pid; clearInterval(joinT); startBeat(); } last = Date.now(); if (first) cb.connected(2); return; }
        if (m.k === 'full') { clearInterval(joinT); cb.error('full'); return; }
      }
      if (m.pid !== peer) return; last = Date.now();
      if (m.k === 'hb') return; if (m.k === 'bye') { dropPeer(); return; } if (m.k === 'g') cb.msg(m.d);
    }
    function startBeat() { room.connected = true; clearInterval(hbT); clearInterval(chkT); hbT = setInterval(() => post({ k: 'hb' }), 2500); chkT = setInterval(() => { if (peer && Date.now() - last > 9000) dropPeer(); }, 3000); }
    function dropPeer() { if (!peer) return; peer = null; room.connected = false; clearInterval(hbT); clearInterval(chkT); cb.gone(); }
    const room = {
      connected: false, get code() { return code; }, get role() { return role; }, cb,
      async host() { code = makeCode(); role = 1; tr_ = open(gid + '-' + code, onraw); await tr_.ready; if (lob) lob.enter(code).catch(() => {}); return code; },
      async join(c) {
        code = String(c).trim().toUpperCase(); role = 2; tr_ = open(gid + '-' + code, onraw); await tr_.ready; const t0 = Date.now();
        joinT = setInterval(() => { if (closed || room.connected) return clearInterval(joinT); if (Date.now() - t0 > 7000) { clearInterval(joinT); cb.error('noroom'); return; } post({ k: 'join' }); }, 800); post({ k: 'join' });
      },
      send(d) { post({ k: 'g', d }); },
      close() { closed = true; lob && lob.leave(); try { post({ k: 'bye' }); } catch (e) { /* ignore */ } clearInterval(hbT); clearInterval(chkT); clearInterval(joinT); setTimeout(() => tr_ && tr_.close(), 60); room.connected = false; peer = null; },
    };
    return room;
  }

  // ---- lobby UI + glue for a game ----
  function online(ui, gid, h) {
    let room = null, panel = null, active = false, role = 0, quick = false;
    const lob = useRealtime() ? lobby(gid) : null;
    const optKey = h.optKey, isMode = () => ui.opt(optKey) === 'online';
    const link = code => { const u = new URL(location.href); u.search = ''; u.searchParams.set('g', gid); u.searchParams.set('room', code); return u.toString(); };
    function showPanel() { if (!panel) { panel = el('div', { class: 'netp' }); ui.root.prepend(panel); } return panel; }
    function setPanel(...kids) { showPanel().replaceChildren(...kids.flat().filter(Boolean)); }
    function hidePanel() { if (panel) { panel.remove(); panel = null; } }
    function teardown(keepPanel) { if (room) { room.close(); room = null; } active = false; role = 0; if (!keepPanel) hidePanel(); }
    const err = k => { const msgs = { full: tr('roomFull'), noroom: tr('noRoom'), fail: tr('opponentLeft') }; return el('div', { class: 'neterr', text: msgs[k] || k }); };
    function menu(initial, errKey) {
      quick = false;
      const input = el('input', { class: 'netin', placeholder: tr('enterCode'), maxlength: '5', 'aria-label': tr('roomCode'), autocapitalize: 'characters', value: initial || '' });
      const go = () => { if (input.value.trim().length >= 4) doJoin(input.value); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      setPanel(el('div', { class: 'netrow' }, el('button', { class: 'btn primary', id: 'netCreate', text: tr('createRoom'), onclick: doHost }), el('span', { class: 'netor', text: '·' }), input, el('button', { class: 'btn', id: 'netJoin', text: tr('joinRoom'), onclick: go })),
        useRealtime() ? el('div', { class: 'netrow' }, el('button', { class: 'btn primary', id: 'netQuick', text: '⚡ ' + tr('quickMatch'), onclick: doQuick })) : null,
        useRealtime() ? el('div', { class: 'netrooms', id: 'netRooms' }) : null,
        errKey ? err(errKey) : null, useRealtime() ? null : el('div', { class: 'netnote', text: tr('localOnly') }));
      fillRooms();
    }
    async function fillRooms() {
      const box = ui.root.querySelector('#netRooms'); if (!box || !lob) return;
      try { const rooms = await lob.list(); if (!ui.root.contains(box)) return;
        box.replaceChildren(el('b', { text: tr('openRooms') + ': ' }), ...(rooms.length ? rooms.slice(0, 6).map(r => el('button', { class: 'btn netroom', text: r.code, onclick: () => doJoin(r.code) })) : [el('span', { class: 'netnote', text: tr('noOpenRooms') })]), el('button', { class: 'btn', text: '↻', 'aria-label': tr('refresh'), onclick: fillRooms }));
      } catch (e) { /* lobby unavailable: room codes still work */ }
    }
    async function doQuick() {
      teardown(true); setPanel(el('div', { class: 'netrow' }, tr('connecting')));
      let rooms = []; try { rooms = await lob.list(); } catch (e) { /* host instead */ }
      if (rooms.length) { quick = true; doJoin(rooms[0].code); } else doHost();
    }
    function wire(r) {
      r.cb.connected = rl => { quick = false; role = rl; active = true; setPanel(el('div', { class: 'netrow ok' }, el('b', { text: tr('connected') }), el('span', { text: tr('roomCode') + ': ' }), el('code', { class: 'netcode', text: r.code }), el('span', { text: ' · ' + (rl === 1 ? tr('youFirst') : tr('youSecond')) }))); h.onStart(rl); };
      r.cb.gone = () => { active = false; setPanel(el('div', { class: 'netrow' }, el('b', { text: tr('opponentLeft') }), r.role === 1 ? el('span', { text: ' ' + tr('waitingFriend') }) : el('button', { class: 'btn', text: tr('createRoom'), onclick: () => { teardown(true); doHost(); } }))); h.onGone && h.onGone(r.role); };
      r.cb.msg = d => { if (d && d.k === '_new') { h.onNew && h.onNew(); ui.toast(tr('oppNew'), 2200); } else h.onMsg(d); };
      r.cb.error = k => { teardown(true); if (quick) { quick = false; doHost(); } else menu('', k); };
    }
    async function doHost() {
      teardown(true); room = Room(gid, lob); wire(room); setPanel(el('div', { class: 'netrow' }, tr('connecting')));
      try { const code = await room.host(); const url = link(code);
        const copy = el('button', { class: 'btn', text: tr('copy'), onclick: async () => { try { await navigator.clipboard.writeText(url); ui.toast(tr('copied'), 1500); } catch (e) { prompt(tr('shareLink'), url); } } });
        setPanel(el('div', { class: 'netrow' }, el('span', { text: tr('roomCode') + ': ' }), el('code', { class: 'netcode', id: 'netCode', text: code }), copy, el('button', { class: 'btn', text: tr('cancel'), onclick: () => { teardown(); menu(); } })),
          el('div', { class: 'netnote', text: tr('shareLink') + ': ' + url }), el('div', { class: 'netnote', text: tr('waitingFriend') }), useRealtime() ? null : el('div', { class: 'netnote', text: tr('localOnly') }));
      } catch (e) { teardown(true); menu('', 'fail'); }
    }
    async function doJoin(code) {
      teardown(true); room = Room(gid, lob); wire(room); setPanel(el('div', { class: 'netrow' }, tr('connecting')));
      try { await room.join(code); } catch (e) { teardown(true); menu('', 'fail'); }
    }
    window.addEventListener('pagehide', () => { if (room) room.close(); });
    const api = {
      get active() { return active; }, get role() { return role; }, get mode() { return isMode(); },
      send(d) { if (room && active) room.send(d); },
      newGame() { if (room && active) room.send({ k: '_new' }); },
      open() { if (active) return; const p = new URLSearchParams(location.search); const rc = p.get('room'); if (rc && !api._used && p.get('g') === gid) { api._used = true; doJoin(rc); } else if (!room) menu(); },
      close() { teardown(); },
    };
    // arriving via an invite link: switch the game to online mode
    const rc = new URLSearchParams(location.search).get('room');
    if (rc && h.sel && [...h.sel.options].some(o => o.value === 'online')) { h.sel.value = 'online'; ui.setOpt(optKey, 'online'); }
    return api;
  }
  window.SEL.online = online;
  window.SEL.netTransport = { open, useRealtime, makeCode, lobby };
  window.SEL.netCss = `.netp{background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 auto 10px;max-width:640px}
  .netrow{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}.netrow.ok{color:#2e7d32}
  .netcode{font:800 1.5rem ui-monospace,Menlo,monospace;letter-spacing:.2em;background:var(--bg);padding:2px 12px;border-radius:8px;border:1px solid var(--line)}
  .netin{font:700 1.2rem ui-monospace,Menlo,monospace;letter-spacing:.15em;text-transform:uppercase;width:7.5em;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
  .netrooms{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:8px}.netroom{font-family:ui-monospace,Menlo,monospace;letter-spacing:.12em}
  .netnote{font-size:.8rem;color:var(--muted);text-align:center;margin-top:6px;word-break:break-all}.neterr{color:#c62828;text-align:center;font-weight:600;margin-top:6px}.netor{color:var(--muted)}`;
})();
