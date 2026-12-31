import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SERVER_ID = 'server-1';
const SERVER_NAME = '1 сервер';
const MAX_PLAYERS = 100;
const SERVER_SEED = 7772026;
const WORLD_WIDTH = 10001;
const WORLD_HEIGHT = 192;
const DAY_DURATION_SEC = 600;
const MAX_DELTA_ENTRIES = 120000;
const MAX_CHAT_HISTORY = 25;

interface ArmorSnapshot {
  helmet: number | null;
  chestplate: number | null;
  leggings: number | null;
  boots: number | null;
}

interface ConnectedPlayer {
  id: string;
  name: string;
  ws: WebSocket;
  x: number;
  y: number;
  facing: number;
  walkPhase: number;
  swinging: boolean;
  heldId: number;
  armor: ArmorSnapshot;
  isAlive: boolean;
  lastChatAt: number;
  lastEditAt: number;
  editBurst: number;
}

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
  ts: number;
}

const players = new Map<string, ConnectedPlayer>();
const modTiles = new Map<string, number>();
const modBg = new Map<string, number>();
const chatHistory: ChatMessage[] = [];

let timeOfDay = 0.14;
let dayCount = 1;
let lastTickMs = Date.now();

let clockTick = 0;
const clockInterval = setInterval(() => {
  const now = Date.now();
  const dt = Math.min((now - lastTickMs) / 1000, 1);
  lastTickMs = now;
  timeOfDay += dt / DAY_DURATION_SEC;
  if (timeOfDay >= 1) {
    timeOfDay -= 1;
    dayCount += 1;
  }
  clockTick += 1;
  if (clockTick >= 5) {
    clockTick = 0;
    if (players.size > 0) {
      broadcast({ type: 'time:sync', timeOfDay, dayCount });
    }
  }
}, 1000);

function sanitizeName(raw: unknown, fallbackNum: number): string {
  if (typeof raw !== 'string') return `Игрок ${fallbackNum}`;
  const cleaned = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16);
  return cleaned.length > 0 ? cleaned : `Игрок ${fallbackNum}`;
}

function sanitizeChat(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 140);
}

function isValidCoord(tx: unknown, ty: unknown): boolean {
  return (
    typeof tx === 'number' &&
    typeof ty === 'number' &&
    Number.isInteger(tx) &&
    Number.isInteger(ty) &&
    tx >= 0 &&
    tx < WORLD_WIDTH &&
    ty >= 0 &&
    ty < WORLD_HEIGHT
  );
}

function isValidTileId(id: unknown): id is number {
  return typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < 128 && id !== 7; // forbid bedrock edits
}

function safeArmor(raw: unknown): ArmorSnapshot {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const check = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 200 && v < 400 ? v : null);
  return {
    helmet: check(obj.helmet),
    chestplate: check(obj.chestplate),
    leggings: check(obj.leggings),
    boots: check(obj.boots),
  };
}

function serializePlayer(p: ConnectedPlayer) {
  return {
    id: p.id,
    name: p.name,
    x: p.x,
    y: p.y,
    facing: p.facing,
    walkPhase: p.walkPhase,
    swinging: p.swinging,
    heldId: p.heldId,
    armor: p.armor,
  };
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(payload: unknown, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const p of players.values()) {
    if (p.id === excludeId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(raw);
    }
  }
}

function pushChat(msg: ChatMessage) {
  chatHistory.push(msg);
  if (chatHistory.length > MAX_CHAT_HISTORY) chatHistory.shift();
  broadcast({ type: 'chat', message: msg });
}

const app = express();
app.use(express.json({ limit: '16kb' }));

app.get('/api/servers', (_req, res) => {
  res.json({
    servers: [
      {
        id: SERVER_ID,
        name: SERVER_NAME,
        online: players.size,
        maxPlayers: MAX_PLAYERS,
        motd: 'Общий мир · 10 000 блоков (−5000 .. +5000)',
        mode: 'survival',
        seed: SERVER_SEED,
        timeOfDay,
        dayCount,
      },
    ],
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

// Heartbeat to remove dead connections cleanly
const heartbeat = setInterval(() => {
  for (const p of players.values()) {
    if (!p.isAlive) {
      p.ws.terminate();
      players.delete(p.id);
      broadcast({ type: 'player:leave', id: p.id, online: players.size });
      continue;
    }
    p.isAlive = false;
    p.ws.ping();
  }
}, 25000);

wss.on('close', () => {
  clearInterval(heartbeat);
  clearInterval(clockInterval);
});

let joinCounter = 1;

wss.on('connection', (ws) => {
  if (players.size >= MAX_PLAYERS) {
    sendJson(ws, {
      type: 'error',
      message: `Сервер «${SERVER_NAME}» заполнен (${MAX_PLAYERS}/${MAX_PLAYERS}). Попробуйте позже.`,
    });
    ws.close(1013, 'Server full');
    return;
  }

  const id = crypto.randomBytes(6).toString('hex');
  const fallbackNum = joinCounter++;
  const player: ConnectedPlayer = {
    id,
    name: `Игрок ${fallbackNum}`,
    ws,
    x: 5000.5,
    y: 58,
    facing: 1,
    walkPhase: 0,
    swinging: false,
    heldId: 0,
    armor: { helmet: null, chestplate: null, leggings: null, boots: null },
    isAlive: true,
    lastChatAt: 0,
    lastEditAt: 0,
    editBurst: 0,
  };

  ws.on('pong', () => {
    player.isAlive = true;
  });

  ws.on('message', (data) => {
    let msg: Record<string, unknown>;
    try {
      const parsed = JSON.parse(data.toString('utf8'));
      if (!parsed || typeof parsed !== 'object') return;
      msg = parsed as Record<string, unknown>;
    } catch {
      return;
    }

    const type = msg.type;

    if (type === 'join') {
      if (players.has(id)) return; // idempotent
      player.name = sanitizeName(msg.name, fallbackNum);
      players.set(id, player);

      const tileEntries: [number, number, number][] = [];
      for (const [k, v] of modTiles.entries()) {
        const [tx, ty] = k.split(',').map(Number);
        tileEntries.push([tx, ty, v]);
      }
      const bgEntries: [number, number, number][] = [];
      for (const [k, v] of modBg.entries()) {
        const [tx, ty] = k.split(',').map(Number);
        bgEntries.push([tx, ty, v]);
      }

      sendJson(ws, {
        type: 'init',
        selfId: id,
        selfName: player.name,
        serverName: SERVER_NAME,
        seed: SERVER_SEED,
        online: players.size,
        maxPlayers: MAX_PLAYERS,
        timeOfDay,
        dayCount,
        players: Array.from(players.values())
          .filter((p) => p.id !== id)
          .map(serializePlayer),
        modTiles: tileEntries,
        modBg: bgEntries,
        chatHistory,
      });

      broadcast(
        {
          type: 'player:join',
          player: serializePlayer(player),
          online: players.size,
        },
        id
      );

      pushChat({
        id: crypto.randomBytes(4).toString('hex'),
        sender: 'Сервер',
        text: `${player.name} присоединился к игре (${players.size}/${MAX_PLAYERS})`,
        system: true,
        ts: Date.now(),
      });
      return;
    }

    if (!players.has(id)) return;

    if (type === 'move') {
      if (typeof msg.x !== 'number' || typeof msg.y !== 'number') return;
      if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return;
      player.x = Math.max(0.5, Math.min(WORLD_WIDTH - 0.5, msg.x));
      player.y = Math.max(0, Math.min(WORLD_HEIGHT, msg.y));
      player.facing = msg.facing === -1 ? -1 : 1;
      player.walkPhase = typeof msg.walkPhase === 'number' && Number.isFinite(msg.walkPhase) ? msg.walkPhase : 0;
      player.swinging = msg.swinging === true;
      player.heldId =
        typeof msg.heldId === 'number' && Number.isInteger(msg.heldId) && msg.heldId >= 0 && msg.heldId < 400
          ? msg.heldId
          : 0;
      if (msg.armor) player.armor = safeArmor(msg.armor);

      broadcast(
        {
          type: 'player:move',
          player: serializePlayer(player),
        },
        id
      );
      return;
    }

    if (type === 'tile' || type === 'bg') {
      const now = Date.now();
      if (now - player.lastEditAt > 1000) {
        player.lastEditAt = now;
        player.editBurst = 0;
      }
      player.editBurst += 1;
      if (player.editBurst > 45) return; // basic anti-flood

      const tx = msg.tx;
      const ty = msg.ty;
      const tileId = msg.id;
      if (!isValidCoord(tx, ty) || !isValidTileId(tileId)) return;

      const key = `${tx},${ty}`;
      const store = type === 'tile' ? modTiles : modBg;
      if (store.size < MAX_DELTA_ENTRIES || store.has(key)) {
        store.set(key, tileId);
      }
      broadcast({ type: type === 'tile' ? 'tile:update' : 'bg:update', tx, ty, id: tileId }, id);
      return;
    }

    if (type === 'chat') {
      const now = Date.now();
      if (now - player.lastChatAt < 500) return;
      const text = sanitizeChat(msg.text);
      if (!text) return;
      player.lastChatAt = now;
      pushChat({
        id: crypto.randomBytes(4).toString('hex'),
        sender: player.name,
        text,
        ts: now,
      });
    }
  });

  ws.on('close', () => {
    if (!players.has(id)) return;
    const leavingName = player.name;
    players.delete(id);
    broadcast({ type: 'player:leave', id, online: players.size });
    pushChat({
      id: crypto.randomBytes(4).toString('hex'),
      sender: 'Сервер',
      text: `${leavingName} покинул игру (${players.size}/${MAX_PLAYERS})`,
      system: true,
      ts: Date.now(),
    });
  });

  ws.on('error', () => {
    ws.terminate();
  });
});

async function start() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Minecraft 2D server ("${SERVER_NAME}", max ${MAX_PLAYERS}) listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
