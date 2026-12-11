/* Online (2-player) rooms: transport adapters + lobby UI.
 * Games call SEL.online(ui, gameId, {optKey, sel, onStart, onMsg, onNew, onGone}). */
(function () {
  'use strict';
  const { el, tr, store } = window.SEL;
  const cfg = () => window.SEL_NET || {};
  const forceLocal = () => new URLSearchParams(location.search).get('net') === 'local';
  const useRealtime = () => !!(cfg().url && cfg().key) && !forceLocal();
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const makeCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  const pid = Math.random().toString(36).slice(2, 10);

  // ---- transports: open(topic, onmsg) -> { send(obj), close(), ready: Promise } ----
  function localTransport(topic, onmsg) {
    const bc = new BroadcastChannel('sel:' + topic); bc.onmessage = e => onmsg(e.data);
    return { send: m => bc.postMessage(m), close: () => bc.close(), ready: Promise.resolve() };
  }
  function realtimeTransport(topic, onmsg) {
    const c = cfg(); const ws = new WebSocket(c.url + (c.url.includes('?') ? '&' : '?') + 'apikey=' + encodeURIComponent(c.key) + '&vsn=1.0.0'); const full = 'realtime:' + topic; let ref = 0, hb;
    const raw = (t, ev, payload) => ws.readyState === 1 && ws.send(JSON.stringify({ topic: t, event: ev, payload, ref: String(++ref) }));
    const ready = new Promise((res, rej) => {
      ws.onopen = () => { raw(full, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false }, access_token: c.key }); hb = setInterval(() => raw('phoenix', 'heartbeat', {}), 25000); };
      ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.topic === full && m.event === 'phx_reply' && m.payload && m.payload.status === 'ok') res();
        else if (m.topic === full && (m.event === 'phx_reply' && m.payload && m.payload.status === 'error' || m.event === 'phx_error')) rej(new Error('join failed'));
        else if (m.topic === full && m.event === 'broadcast' && m.payload && m.payload.payload) onmsg(m.payload.payload); };
      ws.onerror = () => rej(new Error('socket error')); ws.onclose = () => rej(new Error('closed'));
    });
    return { send: obj => raw(full, 'broadcast', { type: 'broadcast', event: 'msg', payload: obj }), close: () => { clearInterval(hb); try { ws.close(); } catch (e) { /* ignore */ } }, ready };
  }
  const open = (topic, onmsg) => (useRealtime() ? realtimeTransport : localTransport)(topic, onmsg);

  // ---- room: host / guest handshake, heartbeat ----
  function Room(gid) {
    let tr_ = null, code = null, role = 0, peer = null, last = 0, hbT = null, chkT = null, joinT = null, closed = false;
    const cb = { connected() {}, gone() {}, msg() {}, error() {} };
    const post = (o) => tr_ && tr_.send(Object.assign({ pid }, o));
    function onraw(m) {
      if (!m || m.pid === pid || (m.to && m.to !== pid)) return;
      if (role === 1) { // host
        if (m.k === 'join') { if (!peer) { peer = m.pid; last = Date.now(); post({ k: 'welcome', to: m.pid }); startBeat(); cb.connected(1); } else if (peer === m.pid) post({ k: 'welcome', to: m.pid }); else post({ k: 'full', to: m.pid }); return; }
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
      async host() { code = makeCode(); role = 1; tr_ = open(gid + '-' + code, onraw); await tr_.ready; return code; },
      async join(c) {
        code = String(c).trim().toUpperCase(); role = 2; tr_ = open(gid + '-' + code, onraw); await tr_.ready; const t0 = Date.now();
        joinT = setInterval(() => { if (closed || room.connected) return clearInterval(joinT); if (Date.now() - t0 > 7000) { clearInterval(joinT); cb.error('noroom'); return; } post({ k: 'join' }); }, 800); post({ k: 'join' });
      },
      send(d) { post({ k: 'g', d }); },
      close() { closed = true; try { post({ k: 'bye' }); } catch (e) { /* ignore */ } clearInterval(hbT); clearInterval(chkT); clearInterval(joinT); setTimeout(() => tr_ && tr_.close(), 60); room.connected = false; peer = null; },
    };
    return room;
  }

  // ---- lobby UI + glue for a game ----
  function online(ui, gid, h) {
    let room = null, panel = null, active = false, role = 0;
    const optKey = h.optKey, isMode = () => ui.opt(optKey) === 'online';
    const link = code => { const u = new URL(location.href); u.search = ''; u.searchParams.set('g', gid); u.searchParams.set('room', code); return u.toString(); };
    function showPanel() { if (!panel) { panel = el('div', { class: 'netp' }); ui.root.prepend(panel); } return panel; }
    function setPanel(...kids) { showPanel().replaceChildren(...kids.flat().filter(Boolean)); }
    function hidePanel() { if (panel) { panel.remove(); panel = null; } }
    function teardown(keepPanel) { if (room) { room.close(); room = null; } active = false; role = 0; if (!keepPanel) hidePanel(); }
    const err = k => { const msgs = { full: tr('roomFull'), noroom: tr('noRoom'), fail: tr('opponentLeft') }; return el('div', { class: 'neterr', text: msgs[k] || k }); };
    function menu(initial, errKey) {
      const input = el('input', { class: 'netin', placeholder: tr('enterCode'), maxlength: '5', 'aria-label': tr('roomCode'), autocapitalize: 'characters', value: initial || '' });
      const go = () => { if (input.value.trim().length >= 4) doJoin(input.value); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      setPanel(el('div', { class: 'netrow' }, el('button', { class: 'btn primary', id: 'netCreate', text: tr('createRoom'), onclick: doHost }), el('span', { class: 'netor', text: '·' }), input, el('button', { class: 'btn', id: 'netJoin', text: tr('joinRoom'), onclick: go })),
        errKey ? err(errKey) : null, useRealtime() ? null : el('div', { class: 'netnote', text: tr('localOnly') }));
    }
    function wire(r) {
      r.cb.connected = rl => { role = rl; active = true; setPanel(el('div', { class: 'netrow ok' }, el('b', { text: tr('connected') }), el('span', { text: tr('roomCode') + ': ' }), el('code', { class: 'netcode', text: r.code }), el('span', { text: ' · ' + (rl === 1 ? tr('youFirst') : tr('youSecond')) }))); h.onStart(rl); };
      r.cb.gone = () => { active = false; setPanel(el('div', { class: 'netrow' }, el('b', { text: tr('opponentLeft') }), r.role === 1 ? el('span', { text: ' ' + tr('waitingFriend') }) : el('button', { class: 'btn', text: tr('createRoom'), onclick: () => { teardown(true); doHost(); } }))); h.onGone && h.onGone(r.role); };
      r.cb.msg = d => { if (d && d.k === '_new') { h.onNew && h.onNew(); ui.toast(tr('oppNew'), 2200); } else h.onMsg(d); };
      r.cb.error = k => { teardown(true); menu('', k); };
    }
    async function doHost() {
      teardown(true); room = Room(gid); wire(room); setPanel(el('div', { class: 'netrow' }, tr('connecting')));
      try { const code = await room.host(); const url = link(code);
        const copy = el('button', { class: 'btn', text: tr('copy'), onclick: async () => { try { await navigator.clipboard.writeText(url); ui.toast(tr('copied'), 1500); } catch (e) { prompt(tr('shareLink'), url); } } });
        setPanel(el('div', { class: 'netrow' }, el('span', { text: tr('roomCode') + ': ' }), el('code', { class: 'netcode', id: 'netCode', text: code }), copy, el('button', { class: 'btn', text: tr('cancel'), onclick: () => { teardown(); menu(); } })),
          el('div', { class: 'netnote', text: tr('shareLink') + ': ' + url }), el('div', { class: 'netnote', text: tr('waitingFriend') }), useRealtime() ? null : el('div', { class: 'netnote', text: tr('localOnly') }));
      } catch (e) { teardown(true); menu('', 'fail'); }
    }
    async function doJoin(code) {
      teardown(true); room = Room(gid); wire(room); setPanel(el('div', { class: 'netrow' }, tr('connecting')));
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
  window.SEL.netTransport = { open, useRealtime, makeCode };
  window.SEL.netCss = `.netp{background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 auto 10px;max-width:640px}
  .netrow{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}.netrow.ok{color:#2e7d32}
  .netcode{font:800 1.5rem ui-monospace,Menlo,monospace;letter-spacing:.2em;background:var(--bg);padding:2px 12px;border-radius:8px;border:1px solid var(--line)}
  .netin{font:700 1.2rem ui-monospace,Menlo,monospace;letter-spacing:.15em;text-transform:uppercase;width:7.5em;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
  .netnote{font-size:.8rem;color:var(--muted);text-align:center;margin-top:6px;word-break:break-all}.neterr{color:#c62828;text-align:center;font-weight:600;margin-top:6px}.netor{color:var(--muted)}`;
})();
