// Minimal real-time shared counter server.
// Usage: npm install && npm start
// Env: PORT (default 3000), SECRET (optional shared secret to require on mutations)
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;
const SECRET = process.env.SECRET || null;

const publicDir = path.join(__dirname, 'public');

// In-memory counters per "room"
const counters = new Map(); // room -> number
function getRoom(reqUrl) {
  const { query } = url.parse(reqUrl, true);
  return (query.room && String(query.room)) || 'default';
}
function getCounter(room) {
  if (!counters.has(room)) counters.set(room, 0);
  return counters.get(room);
}
function setCounter(room, val) {
  counters.set(room, val);
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  if (pathname === '/count') {
    const room = (parsed.query.room && String(parsed.query.room)) || 'default';
    const count = getCounter(room);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control':'no-store' });
    return res.end(JSON.stringify({ room, count }));
  }

  // Serve static files
  let filePath = path.join(publicDir, pathname === '/' ? 'overlay.html' : pathname.replace(/^\/+/, ''));
  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : ext === '.css' ? 'text/css' : 'text/plain';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

const wss = new WebSocket.Server({ server });

function okSecret(msg) {
  if (!SECRET) return true;
  return msg && msg.secret === SECRET;
}

function broadcast(room, payload) {
  const data = JSON.stringify({ room, ...payload });
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN && client._room === room) {
      client.send(data);
    }
  }
}

wss.on('connection', (ws, req) => {
  const { query } = url.parse(req.url, true);
  const room = (query.room && String(query.room)) || 'default';
  ws._room = room;

  // Send initial value
  ws.send(JSON.stringify({ room, type:'sync', count: getCounter(room) }));

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(String(raw)); } catch { return; }

    if (msg && msg.type === 'ping') {
      ws.send(JSON.stringify({ room, type:'pong' }));
      return;
    }

    if (['inc','add','set','reset','dec'].includes(msg.type)) {
      if (!okSecret(msg)) { return; }

      let val = getCounter(room);
      if (msg.type === 'inc' || msg.type === 'add') {
        const n = Number.isFinite(msg.n) ? msg.n : 1;
        val += n;
      } else if (msg.type === 'dec') {
        const n = Number.isFinite(msg.n) ? msg.n : 1;
        val -= n;
      } else if (msg.type === 'reset') {
        val = 0;
      } else if (msg.type === 'set' && Number.isFinite(msg.value)) {
        val = msg.value|0;
      }
      setCounter(room, val);
      broadcast(room, { type:'update', count: val });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Shared counter server running on http://localhost:${PORT}`);
  console.log(`Overlay:  http://localhost:${PORT}/overlay.html`);
  console.log(`Remote:   http://localhost:${PORT}/remote.html`);
});
