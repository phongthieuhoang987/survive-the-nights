import express from 'express';
import { createServer } from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS = 6;
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{4,8}$/;
const VALID_FLOORS = new Set(['basement', 'f1', 'f2', 'attic']);
const MAX_CHAT_LEN = 80;
const MAX_NAME_LEN = 24;
const WOLF_MAX_HP = 3;

interface PlayerState {
  id: string;
  username: string;
  floor: string;
  x: number;
  y: number;
  angle: number;
  hiding: boolean;
  flashlightOn: boolean;
  alive: boolean;
  moving: boolean;
  holdingGun: boolean;
  bleeding: boolean;
  bleedTimer: number;
  slipping: boolean;
  nightVisionOn: boolean;
  ws: WebSocket;
}

interface DoorState {
  isOpen: boolean;
  isLocked: boolean;
  isBoarded: boolean;
  isBroken: boolean;
}

interface ItemPickup {
  id: string;
  floor: string;
  x: number;
  y: number;
}

interface DroppedItemState extends ItemPickup {
  kind: string;
  count: number;
}

const VALID_DROPPED_KINDS = new Set([
  'gun',
  'freeze_gun',
  'taser_gun',
  'bandage',
  'medkit',
  'axe',
  'bear_trap',
  'bell',
  'energy_drink',
  'snowball',
  'basketball',
  'teleporter',
]);

interface TrapState {
  id: string;
  floor: string;
  x: number;
  y: number;
  armed: boolean;
}

interface WolfSyncState {
  x: number;
  y: number;
  angle: number;
  floor: string;
  mode: string;
  prowlTimer: number;
  stunTimer: number;
  enrageTimer: number;
  slowTimer: number;
  breakRatio: number;
  moving: boolean;
}

const VALID_WEATHERS = new Set(['normal', 'rain', 'snow', 'thunderstorm']);

function pickServerWeather(): 'normal' | 'rain' | 'snow' | 'thunderstorm' {
  const list: Array<'normal' | 'rain' | 'snow' | 'thunderstorm'> = [
    'normal',
    'rain',
    'snow',
    'thunderstorm',
  ];
  return list[crypto.randomInt(0, list.length)];
}

interface RoomState {
  code: string;
  hostId: string;
  phase: 'lobby' | 'playing' | 'win' | 'caught';
  winReason: 'dawn' | 'wolf_defeated' | null;
  startedAt: number;
  lastWolfSyncAt: number;
  selectedNight: number;
  selectedWeather: 'random' | 'normal' | 'rain' | 'snow' | 'thunderstorm';
  activeWeather: 'normal' | 'rain' | 'snow' | 'thunderstorm';
  powerOn: boolean;
  atticCrateOpen: boolean;
  wolfHp: number;
  boardedWindows: Set<string>;
  brokenWindows: Set<string>;
  choppedTrees: Set<number>;
  traps: Map<string, TrapState>;
  doors: Map<string, DoorState>;
  batteries: ItemPickup[];
  planks: ItemPickup[];
  keyPickup: ItemPickup | null;
  droppedItems: DroppedItemState[];
  players: Map<string, PlayerState>;
  wolf: WolfSyncState | null;
}

const rooms = new Map<string, RoomState>();
const socketMeta = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, ROOM_CODE_CHARS.length);
      code += ROOM_CODE_CHARS[idx];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 20000;
}

function isValidFloor(v: unknown): v is string {
  return typeof v === 'string' && VALID_FLOORS.has(v);
}

function isValidPickupList(raw: unknown, maxLen: number): ItemPickup[] {
  if (!Array.isArray(raw)) return [];
  const out: ItemPickup[] = [];
  for (let i = 0; i < Math.min(raw.length, maxLen); i++) {
    const it = raw[i];
    if (
      it &&
      typeof it === 'object' &&
      typeof it.id === 'string' &&
      it.id.length > 0 &&
      it.id.length <= 64 &&
      isValidFloor(it.floor) &&
      isFiniteNum(it.x) &&
      isFiniteNum(it.y)
    ) {
      out.push({ id: it.id, floor: it.floor, x: it.x, y: it.y });
    }
  }
  return out;
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(room: RoomState, payload: Record<string, unknown>, excludeId?: string): void {
  const serialized = JSON.stringify(payload);
  for (const player of room.players.values()) {
    if (excludeId && player.id === excludeId) continue;
    if (player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(serialized);
    }
  }
}

function serializePlayer(p: PlayerState) {
  return {
    id: p.id,
    username: p.username,
    floor: p.floor,
    x: p.x,
    y: p.y,
    angle: p.angle,
    hiding: p.hiding,
    flashlightOn: p.flashlightOn,
    alive: p.alive,
    moving: p.moving,
    holdingGun: p.holdingGun,
    bleeding: p.bleeding,
    bleedTimer: p.bleedTimer,
    slipping: p.slipping,
    nightVisionOn: p.nightVisionOn,
  };
}

function serializeLobby(room: RoomState) {
  return {
    type: 'lobby:state',
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    maxPlayers: MAX_PLAYERS,
    selectedNight: room.selectedNight,
    selectedWeather: room.selectedWeather,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      username: p.username,
      isHost: p.id === room.hostId,
      floor: p.floor,
      alive: p.alive,
    })),
  };
}

function serializeGameInit(room: RoomState, youId: string) {
  const doorsObj: Record<string, DoorState> = {};
  for (const [id, st] of room.doors.entries()) {
    doorsObj[id] = st;
  }
  return {
    type: 'game:init',
    code: room.code,
    hostId: room.hostId,
    youId,
    phase: room.phase,
    winReason: room.winReason,
    startedAt: room.startedAt,
    selectedNight: room.selectedNight,
    weather: room.activeWeather,
    powerOn: room.powerOn,
    atticCrateOpen: room.atticCrateOpen,
    wolfHp: room.wolfHp,
    boardedWindows: Array.from(room.boardedWindows),
    brokenWindows: Array.from(room.brokenWindows),
    choppedTrees: Array.from(room.choppedTrees),
    traps: Array.from(room.traps.values()),
    doors: doorsObj,
    batteries: room.batteries,
    planks: room.planks,
    keyPickup: room.keyPickup,
    droppedItems: room.droppedItems,
    players: Array.from(room.players.values()).map(serializePlayer),
    wolf: room.wolf,
  };
}

function leaveCurrentRoom(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta) return;
  socketMeta.delete(ws);

  const room = rooms.get(meta.roomCode);
  if (!room) return;

  room.players.delete(meta.playerId);
  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === meta.playerId) {
    const nextHost = room.players.values().next().value as PlayerState | undefined;
    if (nextHost) {
      room.hostId = nextHost.id;
      broadcast(room, { type: 'host:changed', hostId: room.hostId });
    }
  }

  broadcast(room, { type: 'player:left', playerId: meta.playerId });
  broadcast(room, serializeLobby(room));

  // If playing and nobody alive remains, mark caught
  if (room.phase === 'playing') {
    const anyAlive = Array.from(room.players.values()).some((p) => p.alive);
    if (!anyAlive) {
      room.phase = 'caught';
      broadcast(room, { type: 'game:outcome', outcome: 'caught', reason: null });
    }
  }
}

function resetPlayersForMatch(room: RoomState): void {
  const idxBase = { n: 0 };
  for (const p of room.players.values()) {
    const offset = ((idxBase.n % 3) - 1) * 24;
    const row = Math.floor(idxBase.n / 3) * 24;
    idxBase.n += 1;
    p.floor = 'f1';
    p.x = -21 * 1.2 + offset;
    p.y = 212 * 1.2 + row;
    p.angle = -Math.PI / 2;
    p.hiding = false;
    p.flashlightOn = true;
    p.alive = true;
    p.moving = false;
    p.holdingGun = false;
    p.bleeding = false;
    p.bleedTimer = 0;
    p.slipping = false;
    p.nightVisionOn = false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const server = createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 16 * 1024,
  });

  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString('utf8'));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      const msgType = msg.type;

      if (msgType === 'lobby:create') {
        leaveCurrentRoom(ws);
        const username = cleanText(msg.username, MAX_NAME_LEN) || 'NguoiChoi';
        const playerId = cleanText(msg.playerId, 64) || crypto.randomUUID();
        const code = generateRoomCode();
        const player: PlayerState = {
          id: playerId,
          username,
          floor: 'f1',
          x: -21 * 1.2,
          y: 212 * 1.2,
          angle: -Math.PI / 2,
          hiding: false,
          flashlightOn: true,
          alive: true,
          moving: false,
          holdingGun: false,
          bleeding: false,
          bleedTimer: 0,
          slipping: false,
          nightVisionOn: false,
          ws,
        };
        const room: RoomState = {
          code,
          hostId: playerId,
          phase: 'lobby',
          winReason: null,
          startedAt: 0,
          lastWolfSyncAt: Date.now(),
          selectedNight: 1,
          selectedWeather: 'random',
          activeWeather: 'normal',
          powerOn: true,
          atticCrateOpen: false,
          wolfHp: WOLF_MAX_HP,
          boardedWindows: new Set(),
          brokenWindows: new Set(),
          choppedTrees: new Set(),
          traps: new Map(),
          doors: new Map(),
          batteries: [],
          planks: [],
          keyPickup: null,
          droppedItems: [],
          players: new Map([[playerId, player]]),
          wolf: null,
        };
        rooms.set(code, room);
        socketMeta.set(ws, { roomCode: code, playerId });
        sendJson(ws, serializeLobby(room));
        return;
      }

      if (msgType === 'lobby:join') {
        const code = cleanText(msg.code, 8).toUpperCase();
        if (!ROOM_CODE_REGEX.test(code)) {
          sendJson(ws, { type: 'lobby:error', message: 'Mã phòng không hợp lệ (6 ký tự chữ/số).' });
          return;
        }
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'lobby:error', message: `Không tìm thấy phòng "${code}".` });
          return;
        }
        const playerId = cleanText(msg.playerId, 64) || crypto.randomUUID();
        const existingPlayer = room.players.get(playerId);
        if (!existingPlayer && room.players.size >= MAX_PLAYERS) {
          sendJson(ws, { type: 'lobby:error', message: `Phòng "${code}" đã đầy (tối đa ${MAX_PLAYERS} người).` });
          return;
        }

        leaveCurrentRoom(ws);
        const username = cleanText(msg.username, MAX_NAME_LEN) || 'NguoiChoi';
        const player: PlayerState = existingPlayer ?? {
          id: playerId,
          username,
          floor: 'f1',
          x: -21 * 1.2,
          y: 212 * 1.2,
          angle: -Math.PI / 2,
          hiding: false,
          flashlightOn: true,
          alive: true,
          moving: false,
          holdingGun: false,
          bleeding: false,
          bleedTimer: 0,
          slipping: false,
          nightVisionOn: false,
          ws,
        };
        player.username = username;
        player.ws = ws;
        room.players.set(playerId, player);
        socketMeta.set(ws, { roomCode: code, playerId });

        broadcast(room, serializeLobby(room));
        if (room.phase === 'playing' || room.phase === 'win' || room.phase === 'caught') {
          sendJson(ws, serializeGameInit(room, playerId));
          broadcast(room, { type: 'player:state', player: serializePlayer(player) }, playerId);
        }
        return;
      }

      if (msgType === 'lobby:leave') {
        leaveCurrentRoom(ws);
        return;
      }

      // All following events require room membership
      const meta = socketMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const sender = room.players.get(meta.playerId);
      if (!sender) return;

      if (msgType === 'lobby:config') {
        if (room.hostId !== sender.id) return;
        if (typeof msg.selectedNight === 'number' && Number.isFinite(msg.selectedNight)) {
          room.selectedNight = Math.max(1, Math.min(7, Math.round(msg.selectedNight)));
        }
        if (
          msg.selectedWeather === 'random' ||
          msg.selectedWeather === 'normal' ||
          msg.selectedWeather === 'rain' ||
          msg.selectedWeather === 'snow' ||
          msg.selectedWeather === 'thunderstorm'
        ) {
          room.selectedWeather = msg.selectedWeather;
        }
        broadcast(room, serializeLobby(room));
        return;
      }

      if (msgType === 'lobby:start' || msgType === 'game:restart') {
        if (room.hostId !== sender.id) return;
        if (typeof msg.selectedNight === 'number' && Number.isFinite(msg.selectedNight)) {
          room.selectedNight = Math.max(1, Math.min(7, Math.round(msg.selectedNight)));
        }
        room.phase = 'playing';
        room.winReason = null;
        room.startedAt = Date.now();
        room.lastWolfSyncAt = Date.now();
        room.activeWeather =
          room.selectedWeather === 'random'
            ? pickServerWeather()
            : VALID_WEATHERS.has(room.selectedWeather)
            ? room.selectedWeather
            : 'normal';
        room.powerOn = true;
        room.atticCrateOpen = false;
        room.wolfHp = WOLF_MAX_HP;
        room.boardedWindows = new Set();
        room.brokenWindows = new Set();
        room.choppedTrees = new Set();
        room.traps = new Map();
        room.doors = new Map();
        room.batteries = isValidPickupList(msg.batteries, 24);
        room.planks = isValidPickupList(msg.planks, 24);
        const keyList = isValidPickupList(msg.keyPickup ? [msg.keyPickup] : [], 1);
        room.keyPickup = keyList[0] ?? null;
        room.droppedItems = [];
        room.wolf = null;
        resetPlayersForMatch(room);

        broadcast(room, serializeLobby(room));
        for (const p of room.players.values()) {
          sendJson(p.ws, serializeGameInit(room, p.id));
        }
        return;
      }

      if (msgType === 'player:state') {
        if (isValidFloor(msg.floor)) sender.floor = msg.floor;
        if (isFiniteNum(msg.x)) sender.x = msg.x;
        if (isFiniteNum(msg.y)) sender.y = msg.y;
        if (isFiniteNum(msg.angle)) sender.angle = msg.angle;
        if (typeof msg.hiding === 'boolean') sender.hiding = msg.hiding;
        if (typeof msg.flashlightOn === 'boolean') sender.flashlightOn = msg.flashlightOn;
        if (typeof msg.moving === 'boolean') sender.moving = msg.moving;
        if (typeof msg.holdingGun === 'boolean') sender.holdingGun = msg.holdingGun;
        if (typeof msg.bleeding === 'boolean') sender.bleeding = msg.bleeding;
        if (typeof msg.slipping === 'boolean') sender.slipping = msg.slipping;
        if (typeof msg.nightVisionOn === 'boolean') sender.nightVisionOn = msg.nightVisionOn;
        if (isFiniteNum(msg.bleedTimer)) sender.bleedTimer = Math.max(0, Math.min(30, msg.bleedTimer));
        if (typeof msg.alive === 'boolean') {
          sender.alive = msg.alive;
          if (!sender.alive) {
            sender.bleeding = false;
            sender.bleedTimer = 0;
            sender.slipping = false;
          }
        }

        broadcast(room, { type: 'player:state', player: serializePlayer(sender) }, sender.id);

        if (room.phase === 'playing') {
          const anyAlive = Array.from(room.players.values()).some((p) => p.alive);
          if (!anyAlive) {
            room.phase = 'caught';
            room.winReason = null;
            broadcast(room, { type: 'game:outcome', outcome: 'caught', reason: null });
          }
        }
        return;
      }

      if (msgType === 'chat:send') {
        const text = cleanText(msg.text, MAX_CHAT_LEN);
        if (!text) return;
        const isWolf = Boolean(msg.isWolf) && room.hostId === sender.id;
        broadcast(room, {
          type: 'chat:msg',
          sender: isWolf ? 'Sói' : sender.username,
          text,
          isWolf,
          senderId: sender.id,
        });
        return;
      }

      if (msgType === 'door:update') {
        const id = cleanText(msg.doorId, 64);
        if (!id) return;
        const next: DoorState = {
          isOpen: Boolean(msg.isOpen),
          isLocked: Boolean(msg.isLocked),
          isBoarded: Boolean(msg.isBoarded),
          isBroken: Boolean(msg.isBroken),
        };
        room.doors.set(id, next);
        broadcast(room, { type: 'door:update', doorId: id, ...next }, sender.id);
        return;
      }

      if (msgType === 'window:update') {
        const winKey = cleanText(msg.winKey, 32);
        if (!winKey) return;
        const isBoarded = Boolean(msg.isBoarded);
        const isBroken = Boolean(msg.isBroken);
        if (isBroken) {
          room.brokenWindows.add(winKey);
          room.boardedWindows.delete(winKey);
        } else if (isBoarded) {
          room.boardedWindows.add(winKey);
        } else {
          room.boardedWindows.delete(winKey);
        }
        broadcast(room, { type: 'window:update', winKey, isBoarded, isBroken }, sender.id);
        return;
      }

      if (msgType === 'power:update') {
        room.powerOn = Boolean(msg.powerOn);
        broadcast(room, { type: 'power:update', powerOn: room.powerOn }, sender.id);
        return;
      }

      if (msgType === 'item:pickup') {
        const kind = msg.kind;
        const id = cleanText(msg.itemId, 64);
        if (!id) return;
        if (kind === 'battery') {
          const idx = room.batteries.findIndex((b) => b.id === id);
          if (idx === -1) return;
          room.batteries.splice(idx, 1);
          broadcast(room, { type: 'item:removed', kind: 'battery', itemId: id });
        } else if (kind === 'plank') {
          const idx = room.planks.findIndex((p) => p.id === id);
          if (idx === -1) return;
          room.planks.splice(idx, 1);
          broadcast(room, { type: 'item:removed', kind: 'plank', itemId: id });
        } else if (kind === 'key') {
          if (!room.keyPickup || room.keyPickup.id !== id) return;
          room.keyPickup = null;
          broadcast(room, { type: 'item:removed', kind: 'key', itemId: id });
        } else if (kind === 'dropped') {
          const idx = room.droppedItems.findIndex((d) => d.id === id);
          if (idx === -1) return;
          room.droppedItems.splice(idx, 1);
          broadcast(room, { type: 'item:removed', kind: 'dropped', itemId: id });
        }
        return;
      }

      if (msgType === 'item:drop') {
        const kind = typeof msg.kind === 'string' ? msg.kind : '';
        const id = cleanText(msg.itemId, 64);
        if (!id || !isValidFloor(msg.floor) || !isFiniteNum(msg.x) || !isFiniteNum(msg.y)) return;
        const pickup: ItemPickup = { id, floor: msg.floor, x: msg.x, y: msg.y };
        if (kind === 'battery' && room.batteries.length < 30) {
          room.batteries.push(pickup);
          broadcast(room, { type: 'item:added', kind: 'battery', item: pickup }, sender.id);
        } else if (kind === 'plank' && room.planks.length < 30) {
          room.planks.push(pickup);
          broadcast(room, { type: 'item:added', kind: 'plank', item: pickup }, sender.id);
        } else if (kind === 'key' && !room.keyPickup) {
          room.keyPickup = pickup;
          broadcast(room, { type: 'item:added', kind: 'key', item: pickup }, sender.id);
        } else if (VALID_DROPPED_KINDS.has(kind) && room.droppedItems.length < 40) {
          const rawCount = typeof msg.count === 'number' && Number.isFinite(msg.count) ? Math.round(msg.count) : 1;
          const count = Math.max(1, Math.min(99, rawCount));
          const dropped: DroppedItemState = { ...pickup, kind, count };
          room.droppedItems.push(dropped);
          broadcast(room, { type: 'item:added', kind: 'dropped', item: dropped }, sender.id);
        }
        return;
      }

      if (msgType === 'crate:open') {
        if (room.atticCrateOpen) return;
        room.atticCrateOpen = true;
        broadcast(room, { type: 'crate:opened', openedBy: sender.username });
        return;
      }

      if (msgType === 'gun:fire') {
        if (
          !isValidFloor(msg.floor) ||
          !isFiniteNum(msg.x1) ||
          !isFiniteNum(msg.y1) ||
          !isFiniteNum(msg.x2) ||
          !isFiniteNum(msg.y2)
        ) {
          return;
        }
        const hitWolf = Boolean(msg.hitWolf);
        const rawHitId = typeof msg.hitPlayerId === 'string' ? cleanText(msg.hitPlayerId, 64) : '';
        let hitPlayerId: string | null = null;
        let hitPlayerName: string | null = null;

        if (rawHitId && rawHitId !== sender.id) {
          const target = room.players.get(rawHitId);
          if (target && target.alive) {
            target.bleeding = true;
            target.bleedTimer = 30;
            hitPlayerId = target.id;
            hitPlayerName = target.username;
            broadcast(room, { type: 'player:state', player: serializePlayer(target) });
          }
        }

        // Gun only has 1 bullet and ONLY stuns the wolf (never kills wolf)
        broadcast(room, {
          type: 'gun:fired',
          floor: msg.floor,
          x1: msg.x1,
          y1: msg.y1,
          x2: msg.x2,
          y2: msg.y2,
          hitWolf,
          hitPlayerId,
          hitPlayerName,
          shooterName: sender.username,
        });
        return;
      }

      if (msgType === 'wolf:claim_host') {
        if (room.phase !== 'playing') return;
        const staleMs = Date.now() - room.lastWolfSyncAt;
        if (room.hostId !== sender.id && staleMs > 1800) {
          room.hostId = sender.id;
          room.lastWolfSyncAt = Date.now();
          broadcast(room, { type: 'host:changed', hostId: room.hostId });
          broadcast(room, serializeLobby(room));
        }
        return;
      }

      if (msgType === 'wolf:sync') {
        if (room.hostId !== sender.id) return;
        if (!isValidFloor(msg.floor) || !isFiniteNum(msg.x) || !isFiniteNum(msg.y) || !isFiniteNum(msg.angle)) {
          return;
        }
        room.lastWolfSyncAt = Date.now();
        room.wolf = {
          x: msg.x,
          y: msg.y,
          angle: msg.angle,
          floor: msg.floor,
          mode: cleanText(msg.mode, 32) || 'prowl_outside',
          prowlTimer: isFiniteNum(msg.prowlTimer) ? Math.max(0, msg.prowlTimer) : 0,
          stunTimer: isFiniteNum(msg.stunTimer) ? Math.max(0, msg.stunTimer) : 0,
          enrageTimer: isFiniteNum(msg.enrageTimer) ? Math.max(0, msg.enrageTimer) : 0,
          slowTimer: isFiniteNum(msg.slowTimer) ? Math.max(0, msg.slowTimer) : 0,
          breakRatio: isFiniteNum(msg.breakRatio) ? Math.max(0, Math.min(1, msg.breakRatio)) : 0,
          moving: Boolean(msg.moving),
        };
        broadcast(room, { type: 'wolf:state', wolf: room.wolf }, sender.id);
        return;
      }

      if (msgType === 'tree:chop') {
        const treeIdx = typeof msg.treeIdx === 'number' ? Math.floor(msg.treeIdx) : -1;
        if (treeIdx < 0 || treeIdx > 400) return;
        room.choppedTrees.add(treeIdx);
        broadcast(room, { type: 'tree:chopped', treeIdx }, sender.id);
        return;
      }

      if (msgType === 'trap:place') {
        const id = cleanText(msg.id, 64);
        if (!id || !isValidFloor(msg.floor) || !isFiniteNum(msg.x) || !isFiniteNum(msg.y)) return;
        const trap: TrapState = { id, floor: msg.floor, x: msg.x, y: msg.y, armed: true };
        room.traps.set(id, trap);
        broadcast(room, { type: 'trap:placed', trap }, sender.id);
        return;
      }

      if (msgType === 'trap:trigger') {
        const trapId = cleanText(msg.trapId, 64);
        const t = room.traps.get(trapId);
        if (!t) return;
        t.armed = false;
        broadcast(room, { type: 'trap:triggered', trapId });
        return;
      }

      if (msgType === 'bell:ring') {
        if (!isValidFloor(msg.floor) || !isFiniteNum(msg.x) || !isFiniteNum(msg.y)) return;
        broadcast(room, { type: 'bell:rang', floor: msg.floor, x: msg.x, y: msg.y, by: sender.username });
        return;
      }

      if (msgType === 'wolf:lure') {
        if (!isValidFloor(msg.floor) || !isFiniteNum(msg.x) || !isFiniteNum(msg.y)) return;
        broadcast(room, {
          type: 'wolf:lured',
          floor: msg.floor,
          x: msg.x,
          y: msg.y,
          reason: cleanText(msg.reason, 48),
        });
        return;
      }

      if (msgType === 'lightning:strike') {
        if (room.hostId !== sender.id) return;
        const targetType =
          msg.targetType === 'wolf' || msg.targetType === 'player' ? msg.targetType : 'sky';
        const targetId = typeof msg.targetId === 'string' ? cleanText(msg.targetId, 64) : null;
        broadcast(room, { type: 'lightning:struck', targetType, targetId });
        return;
      }

      if (
        msgType === 'dev:wolf_freeze' ||
        msgType === 'dev:clock_paused' ||
        msgType === 'dev:phase_skip' ||
        msgType === 'dev:bring' ||
        msgType === 'dev:force_whistle' ||
        msgType === 'dev:wolf_speed' ||
        msgType === 'dev:wolf_duplicate' ||
        msgType === 'dev:weather'
      ) {
        if (sender.username.trim().toLowerCase() !== 'phongfemboi') return;
        if (msgType === 'dev:wolf_freeze') {
          broadcast(room, { type: 'dev:wolf_frozen', frozen: Boolean(msg.frozen) });
        } else if (msgType === 'dev:clock_paused') {
          broadcast(room, { type: 'dev:clock_paused', paused: Boolean(msg.paused) });
        } else if (msgType === 'dev:phase_skip') {
          const target = msg.target === 'night' ? 'night' : 'advance60';
          broadcast(room, { type: 'dev:phase_skip', target });
        } else if (msgType === 'dev:bring') {
          const targetId = cleanText(msg.targetId, 64);
          if (targetId && isValidFloor(msg.floor) && isFiniteNum(msg.x) && isFiniteNum(msg.y)) {
            broadcast(room, { type: 'dev:bring', targetId, floor: msg.floor, x: msg.x, y: msg.y });
          }
        } else if (msgType === 'dev:force_whistle') {
          const targetId = cleanText(msg.targetId, 64);
          if (targetId) broadcast(room, { type: 'dev:force_whistle', targetId });
        } else if (msgType === 'dev:wolf_speed') {
          const mult = isFiniteNum(msg.mult) ? Math.max(0.2, Math.min(3.0, msg.mult)) : 1;
          broadcast(room, { type: 'dev:wolf_speed', mult });
        } else if (msgType === 'dev:wolf_duplicate') {
          broadcast(room, { type: 'dev:wolf_duplicate' });
        } else if (msgType === 'dev:weather') {
          if (typeof msg.weather === 'string' && VALID_WEATHERS.has(msg.weather)) {
            room.activeWeather = msg.weather as RoomState['activeWeather'];
            broadcast(room, { type: 'dev:weather', weather: msg.weather });
          }
        }
        return;
      }

      if (msgType === 'wolf:hit_by_throw') {
        broadcast(room, { type: 'wolf:hit_by_throw' });
        return;
      }

      if (msgType === 'subtitle:broadcast') {
        if (room.hostId !== sender.id) return;
        const text = cleanText(msg.text, 64);
        if (!text) return;
        broadcast(room, { type: 'subtitle:event', text }, sender.id);
        return;
      }

      if (msgType === 'game:outcome') {
        if (room.hostId !== sender.id || room.phase !== 'playing') return;
        if (msg.outcome === 'win') {
          room.phase = 'win';
          room.winReason = msg.reason === 'wolf_defeated' ? 'wolf_defeated' : 'dawn';
          broadcast(room, { type: 'game:outcome', outcome: 'win', reason: room.winReason });
        } else if (msg.outcome === 'caught') {
          room.phase = 'caught';
          room.winReason = null;
          broadcast(room, { type: 'game:outcome', outcome: 'caught', reason: null });
        }
      }
    });

    ws.on('close', () => leaveCurrentRoom(ws));
    ws.on('error', () => leaveCurrentRoom(ws));
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Survive the nights server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
