// Minimal stand-in for Supabase Realtime (Phoenix channels, vsn 1.0.0 JSON) — enough to test js/net.js:
// phx_join -> phx_reply ok, broadcast -> relayed to the other sockets on the topic, heartbeat -> reply.
import http from 'node:http';
import crypto from 'node:crypto';
export function startMock(port) {
  const topics = new Map(); // topic -> Set(socket)
  const server = http.createServer((req, res) => { res.writeHead(404); res.end(); });
  const send = (sock, obj) => { const data = Buffer.from(JSON.stringify(obj)); let head; if (data.length < 126) head = Buffer.from([0x81, data.length]); else if (data.length < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(data.length, 2); } else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(data.length), 2); } try { sock.write(Buffer.concat([head, data])); } catch (e) { /* closed */ } };
  server.on('upgrade', (req, sock) => {
    const key = req.headers['sec-websocket-key']; const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
    let buf = Buffer.alloc(0); sock._topics = new Set();
    const handle = text => { let m; try { m = JSON.parse(text); } catch (e) { return; }
      if (m.event === 'phx_join') { if (!topics.has(m.topic)) topics.set(m.topic, new Set()); topics.get(m.topic).add(sock); sock._topics.add(m.topic); send(sock, { topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref }); }
      else if (m.event === 'heartbeat') send(sock, { topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref });
      else if (m.event === 'broadcast') { (topics.get(m.topic) || []).forEach(o => { if (o !== sock) send(o, { topic: m.topic, event: 'broadcast', payload: m.payload, ref: null }); }); } };
    sock.on('data', chunk => { buf = Buffer.concat([buf, chunk]);
      for (;;) { if (buf.length < 2) return; const op = buf[0] & 15; let len = buf[1] & 127, off = 2; if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        const masked = buf[1] & 128; if (buf.length < off + (masked ? 4 : 0) + len) return; const mask = masked ? buf.subarray(off, off + 4) : null; off += masked ? 4 : 0; const payload = Buffer.from(buf.subarray(off, off + len)); if (mask) for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3]; buf = buf.subarray(off + len);
        if (op === 8) { sock.end(); return; } if (op === 1) handle(payload.toString('utf8')); } });
    const drop = () => sock._topics.forEach(t => topics.get(t) && topics.get(t).delete(sock)); sock.on('close', drop); sock.on('error', drop);
  });
  return new Promise(res => server.listen(port, '127.0.0.1', () => res({ close: () => { server.closeAllConnections && server.closeAllConnections(); server.close(); }, port })));
}
