// Local co-op relay for Grand Ocean. Run with: npm run multiplayer
// Clients connect from the browser and exchange positions, ships and chat.
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || process.env.MP_PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const TICK_MS = 100;
const MAX_PLAYERS = 16;

const wss = new WebSocketServer({ port: PORT, host: HOST, maxPayload: 8 * 1024 });
const clients = new Map();
let nextId = 1;

const num = (v, fallback = 0, min = -5000, max = 5000) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};
const cleanName = (v) => String(v || 'Kapitän').replace(/[<>\r\n\t]/g, '').trim().slice(0, 24) || 'Kapitän';
const cleanText = (v) => String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 180);

function snapshot(c) {
  return {
    id: c.id, name: c.name, x: c.x, z: c.z, yaw: c.yaw, islandId: c.islandId,
    level: c.level, ship: c.ship, shipYaw: c.shipYaw, weapon: c.weapon
  };
}

function send(ws, obj) {
  if (ws.readyState !== 1) return;
  try { ws.send(JSON.stringify(obj)); } catch { /* ignore */ }
}

function broadcast(obj, exceptId = null) {
  const payload = JSON.stringify(obj);
  for (const c of clients.values()) {
    if (c.id === exceptId || c.ws.readyState !== 1) continue;
    try { c.ws.send(payload); } catch { /* ignore */ }
  }
}

function broadcastWorld() {
  const players = [...clients.values()].map(snapshot);
  const payload = JSON.stringify({ type: 'world', players });
  for (const c of clients.values()) {
    if (c.ws.readyState === 1) { try { c.ws.send(payload); } catch { /* ignore */ } }
  }
}

wss.on('connection', (ws) => {
  if (clients.size >= MAX_PLAYERS) {
    send(ws, { type: 'error', message: `Server voll (max. ${MAX_PLAYERS} Spieler).` });
    ws.close(1013, 'full');
    return;
  }
  const id = `p${nextId++}`;
  const client = {
    ws, id, name: 'Kapitän', joined: false, x: 0, z: 0, yaw: 0, islandId: 'ankerbucht',
    level: 1, ship: null, shipYaw: 0, weapon: null, lastSeen: Date.now(), alive: true
  };
  clients.set(id, client);

  ws.on('message', (raw) => {
    client.lastSeen = Date.now();
    let msg; try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'join') {
      if (!client.joined) {
        client.name = cleanName(msg.name);
        client.joined = true;
        send(ws, { type: 'welcome', id, players: [...clients.values()].filter(c => c.joined).map(snapshot) });
        broadcast({ type: 'chat', from: 'Crew', text: `${client.name} ist der Crew beigetreten.`, ts: Date.now(), system: true }, id);
        broadcastWorld();
      }
    } else if (msg.type === 'state') {
      if (!client.joined) return;
      client.x = num(msg.x, client.x, -2000, 2000);
      client.z = num(msg.z, client.z, -2000, 2000);
      client.yaw = num(msg.yaw, client.yaw, -1000, 1000);
      client.islandId = typeof msg.islandId === 'string' ? msg.islandId.slice(0, 32) : null;
      client.level = Math.round(num(msg.level, client.level, 1, 99));
      client.ship = typeof msg.ship === 'string' ? msg.ship.slice(0, 24) : null;
      client.shipYaw = num(msg.shipYaw, client.shipYaw, -1000, 1000);
      client.weapon = typeof msg.weapon === 'string' ? msg.weapon.slice(0, 32) : null;
    } else if (msg.type === 'chat') {
      if (!client.joined) return;
      const text = cleanText(msg.text);
      if (!text) return;
      broadcast({ type: 'chat', from: client.name, text, ts: Date.now() });
    }
  });

  ws.on('close', () => {
    const wasJoined = client.joined;
    clients.delete(id);
    if (wasJoined) {
      broadcast({ type: 'chat', from: 'Crew', text: `${client.name} hat die Crew verlassen.`, ts: Date.now(), system: true });
      broadcastWorld();
    }
  });
  ws.on('error', () => { /* close handler cleans up */ });
});

// Drop silent sockets.
setInterval(() => {
  const now = Date.now();
  for (const c of clients.values()) {
    if (now - c.lastSeen > 60000) { try { c.ws.terminate(); } catch { /* ignore */ } }
    else if (c.ws.readyState === 1) { try { c.ws.ping(); } catch { /* ignore */ } }
  }
}, 15000).unref?.();

const tick = setInterval(broadcastWorld, TICK_MS);

wss.on('listening', () => {
  console.log(`[Grand Ocean] Mehrspieler-Server läuft auf ws://${HOST}:${PORT}`);
  console.log(`[Grand Ocean] Im Spiel unter Menü → Mehrspieler verbinden (z. B. ws://localhost:${PORT}).`);
});
wss.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`[Grand Ocean] Port ${PORT} ist belegt. Setze PORT=8788 npm run multiplayer`);
  else console.error('[Grand Ocean] Serverfehler:', err.message);
  process.exitCode = 1;
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { clearInterval(tick); try { wss.close(); } catch { /* ignore */ } process.exit(0); });
}

export { wss, clients };
