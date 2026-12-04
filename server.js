'use strict';
// Serveur de la Contrée entre amis — aucune dépendance, Node 18+.
// Temps réel par Server-Sent Events (GET /api/stream) + actions en POST.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Game } = require('./game');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const rooms = new Map(); // code -> { game, clients:Set<{pid,res}>, last }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from(crypto.randomBytes(4), b => A[b % A.length]).join(''); } while (rooms.has(c));
  return c;
}

function createRoom() {
  const code = newCode();
  const room = { code, clients: new Set(), last: Date.now() };
  room.game = new Game(() => broadcast(room));
  rooms.set(code, room);
  return room;
}

function broadcast(room) {
  room.last = Date.now();
  for (const c of room.clients) send(c.res, room.game.view(c.pid));
}
function send(res, data) { res.write(`data: ${JSON.stringify(data)}\n\n`); }

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', d => { b += d; if (b.length > 1e5) { reject(new Error('trop gros')); req.destroy(); } });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch { reject(new Error('JSON invalide')); } });
  });
}

const validPid = p => typeof p === 'string' && /^[a-zA-Z0-9-]{8,64}$/.test(p);
const getRoom = code => rooms.get(String(code || '').toUpperCase().trim());

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/stream' && req.method === 'GET') {
      const room = getRoom(url.searchParams.get('room'));
      const pid = url.searchParams.get('pid');
      if (!room || !validPid(pid)) return json(res, 404, { error: 'Partie introuvable.' });
      res.writeHead(200, {
        'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store',
        Connection: 'keep-alive', 'X-Accel-Buffering': 'no',
      });
      res.write('retry: 2000\n\n');
      const client = { pid, res };
      room.clients.add(client);
      room.game.setOnline(pid, true);
      send(res, room.game.view(pid));
      const ping = setInterval(() => res.write(': ping\n\n'), 20000);
      req.on('close', () => {
        clearInterval(ping);
        room.clients.delete(client);
        if (![...room.clients].some(c => c.pid === pid)) room.game.setOnline(pid, false);
      });
      return;
    }

    // Photo de profil d'un joueur (servie à part pour ne pas alourdir le flux temps réel)
    if (url.pathname === '/api/photo' && req.method === 'GET') {
      const room = getRoom(url.searchParams.get('room'));
      const p = room && room.game.players[url.searchParams.get('seat') | 0];
      const m = p && p.photo && /^data:(image\/[a-z]+);base64,(.+)$/.exec(p.photo);
      if (!m) return json(res, 404, { error: 'Pas de photo.' });
      res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'public, max-age=86400' });
      return res.end(Buffer.from(m[2], 'base64'));
    }

    if (url.pathname.startsWith('/api/') && req.method === 'POST') {
      const body = await readBody(req);
      if (!validPid(body.pid)) return json(res, 400, { error: 'Identifiant invalide.' });
      if (url.pathname === '/api/create') {
        const room = createRoom();
        room.game.join(body.pid, body.name, body.avatar, body.photo);
        return json(res, 200, { code: room.code });
      }
      const room = getRoom(body.code);
      if (!room) return json(res, 404, { error: "Cette partie n'existe pas (ou a expiré)." });
      if (url.pathname === '/api/join') {
        room.game.join(body.pid, body.name, body.avatar, body.photo);
        return json(res, 200, { code: room.code });
      }
      if (url.pathname === '/api/action') {
        room.game.action(body.pid, body.action || {});
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { error: 'Introuvable.' });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Méthode non autorisée.' });
    let file = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));
    if (!file.startsWith(PUBLIC)) return json(res, 403, { error: 'Interdit.' });
    if (url.pathname === '/' || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, 'index.html');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': /\.(png|webp)$/.test(file) ? 'public, max-age=86400' : 'no-cache',
    });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    json(res, 400, { error: e.message || 'Erreur.' });
  }
});

// Nettoyage des parties abandonnées (aucun joueur connecté depuis 3 h)
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) if (!r.clients.size && now - r.last > 3 * 3600e3) rooms.delete(code);
}, 600e3);

server.listen(PORT, () => console.log(`Contrée prête sur http://localhost:${PORT}`));
