/* Test stand-in for Ably's browser SDK (v2 API surface used by js/net.js): Realtime({clientId, authUrl}), channels.get(name),
 * channel.subscribe/attach/detach/publish and channel.presence.get/enter/leave. It relays through tests/mock-realtime.mjs
 * (window.__ablyRelay = ws url), so host and guest can be in separate browsers like with the real service. */
(function () {
  var seen = (window.__ablyCalls = window.__ablyCalls || []);
  window.Ably = { Realtime: function (opts) {
    window.__ablyOpts = opts; seen.push(['Realtime', opts.clientId, opts.authUrl || null]);
    var ws = new WebSocket(window.__ablyRelay), ref = 0, chans = {}, joins = {};
    var open = new Promise(function (r) { ws.onopen = r; });
    var raw = function (t, ev, p) { return open.then(function () { ws.send(JSON.stringify({ topic: t, event: ev, payload: p, ref: String(++ref) })); }); };
    ws.onmessage = function (e) { var m = JSON.parse(e.data);
      if (m.event === 'broadcast' && chans[m.topic]) chans[m.topic]._in(m.payload.payload);
      else if (m.event === 'phx_reply' && joins[m.topic]) { joins[m.topic](); delete joins[m.topic]; } };
    this.channels = { get: function (name) {
      if (chans['realtime:' + name]) return chans['realtime:' + name];
      var topic = 'realtime:' + name, subs = [], members = {}, mine = null, att = null;
      var send = function (o) { return raw(topic, 'broadcast', { type: 'broadcast', event: 'msg', payload: o }); };
      var ch = chans[topic] = { name: name,
        _in: function (o) {
          if (o && o.__p) { // presence gossip
            if (o.__p === 'enter') members[o.clientId] = { clientId: o.clientId, data: o.data }; else if (o.__p === 'leave') delete members[o.clientId];
            else if (o.__p === 'who' && mine) send({ __p: 'enter', clientId: opts.clientId, data: mine }); return; }
          subs.forEach(function (f) { f({ name: 'msg', data: o }); }); },
        subscribe: function (ev, fn) { subs.push(fn); return Promise.resolve(); },
        attach: function () { if (!att) att = new Promise(function (res) { joins[topic] = res; raw(topic, 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' } } }); }); return att; },
        detach: function () { return Promise.resolve(); },
        publish: function (ev, data) { seen.push(['publish', name]); return send(data); },
        presence: {
          get: function () { return ch.attach().then(function () { send({ __p: 'who' }); return new Promise(function (r) { setTimeout(function () { r(Object.keys(members).map(function (k) { return members[k]; })); }, 250); }); }); },
          enter: function (d) { return ch.attach().then(function () { mine = d; return send({ __p: 'enter', clientId: opts.clientId, data: d }); }); },
          leave: function () { mine = null; return send({ __p: 'leave', clientId: opts.clientId }); } } };
      return ch; } };
  } };
})();
