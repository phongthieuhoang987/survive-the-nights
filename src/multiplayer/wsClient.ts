import type { DroppedItem, FloorId, LobbyRoomState, RemotePlayerState } from '../house/types';

export type ServerMessage =
  | ({ type: 'lobby:state' } & LobbyRoomState)
  | { type: 'lobby:error'; message: string }
  | { type: 'host:changed'; hostId: string }
  | {
      type: 'game:init';
      code: string;
      hostId: string;
      youId: string;
      phase: 'lobby' | 'playing' | 'win' | 'caught';
      winReason: 'dawn' | 'wolf_defeated' | null;
      startedAt: number;
      selectedNight: number;
      weather: 'normal' | 'rain' | 'snow' | 'thunderstorm';
      powerOn: boolean;
      atticCrateOpen: boolean;
      wolfHp: number;
      boardedWindows: string[];
      brokenWindows: string[];
      choppedTrees: number[];
      traps: Array<{ id: string; floor: FloorId; x: number; y: number; armed: boolean }>;
      doors: Record<string, { isOpen: boolean; isLocked: boolean; isBoarded: boolean; isBroken: boolean }>;
      batteries: Array<{ id: string; floor: FloorId; x: number; y: number }>;
      planks: Array<{ id: string; floor: FloorId; x: number; y: number }>;
      keyPickup: { id: string; floor: FloorId; x: number; y: number } | null;
      droppedItems?: DroppedItem[];
      players: RemotePlayerState[];
      wolf: {
        x: number;
        y: number;
        angle: number;
        floor: FloorId;
        mode: string;
        prowlTimer?: number;
        stunTimer: number;
        enrageTimer: number;
        slowTimer?: number;
        breakRatio: number;
        moving: boolean;
      } | null;
    }
  | { type: 'player:state'; player: RemotePlayerState }
  | { type: 'player:left'; playerId: string }
  | { type: 'chat:msg'; sender: string; text: string; isWolf?: boolean; senderId?: string }
  | {
      type: 'door:update';
      doorId: string;
      isOpen: boolean;
      isLocked: boolean;
      isBoarded: boolean;
      isBroken: boolean;
    }
  | { type: 'window:update'; winKey: string; isBoarded: boolean; isBroken: boolean }
  | { type: 'power:update'; powerOn: boolean }
  | { type: 'item:removed'; kind: 'battery' | 'plank' | 'key' | 'dropped'; itemId: string }
  | {
      type: 'item:added';
      kind: 'battery' | 'plank' | 'key';
      item: { id: string; floor: FloorId; x: number; y: number };
    }
  | {
      type: 'item:added';
      kind: 'dropped';
      item: DroppedItem;
    }
  | { type: 'crate:opened'; openedBy: string }
  | {
      type: 'gun:fired';
      floor: FloorId;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      hitWolf: boolean;
      hitPlayerId?: string | null;
      hitPlayerName?: string | null;
      shooterName: string;
    }
  | {
      type: 'wolf:state';
      wolf: {
        x: number;
        y: number;
        angle: number;
        floor: FloorId;
        mode: string;
        prowlTimer?: number;
        stunTimer: number;
        enrageTimer: number;
        slowTimer?: number;
        breakRatio: number;
        moving: boolean;
      };
    }
  | { type: 'wolf:hit_by_throw' }
  | { type: 'wolf:lured'; floor: FloorId; x: number; y: number; reason?: string }
  | { type: 'tree:chopped'; treeIdx: number }
  | { type: 'trap:placed'; trap: { id: string; floor: FloorId; x: number; y: number; armed: boolean } }
  | { type: 'trap:triggered'; trapId: string }
  | { type: 'bell:rang'; floor: FloorId; x: number; y: number; by: string }
  | { type: 'lightning:struck'; targetType: 'wolf' | 'player' | 'sky'; targetId?: string | null }
  | { type: 'dev:wolf_frozen'; frozen: boolean }
  | { type: 'dev:clock_paused'; paused: boolean }
  | { type: 'dev:phase_skip'; target: 'night' | 'advance60' }
  | { type: 'dev:bring'; targetId: string; floor: FloorId; x: number; y: number }
  | { type: 'dev:force_whistle'; targetId: string }
  | { type: 'dev:wolf_speed'; mult: number }
  | { type: 'dev:wolf_duplicate' }
  | { type: 'dev:weather'; weather: 'normal' | 'rain' | 'snow' | 'thunderstorm' }
  | { type: 'subtitle:event'; text: string }
  | { type: 'game:outcome'; outcome: 'win' | 'caught'; reason: 'dawn' | 'wolf_defeated' | null };

type MessageListener = (msg: ServerMessage) => void;

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<MessageListener>();
  private queue: string[] = [];
  private closedManually = false;
  private reconnectTimer: number | null = null;
  private lastJoinInfo: { code: string; playerId: string; username: string } | null = null;

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.closedManually = false;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(url);
    this.ws = socket;

    socket.onopen = () => {
      if (this.lastJoinInfo) {
        socket.send(
          JSON.stringify({
            type: 'lobby:join',
            code: this.lastJoinInfo.code,
            playerId: this.lastJoinInfo.playerId,
            username: this.lastJoinInfo.username,
          })
        );
      }
      while (this.queue.length > 0 && socket.readyState === WebSocket.OPEN) {
        const next = this.queue.shift();
        if (next) socket.send(next);
      }
    };

    socket.onmessage = (event) => {
      let parsed: ServerMessage;
      try {
        parsed = JSON.parse(String(event.data)) as ServerMessage;
      } catch {
        return;
      }
      if (parsed.type === 'lobby:state') {
        const you = parsed.players.find((p) => this.lastJoinInfo && p.id === this.lastJoinInfo.playerId);
        if (this.lastJoinInfo && you) {
          this.lastJoinInfo.code = parsed.code;
        }
      }
      for (const listener of this.listeners) {
        listener(parsed);
      }
    };

    socket.onclose = () => {
      if (this.ws === socket) this.ws = null;
      if (!this.closedManually) {
        if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
          this.connect();
        }, 1800);
      }
    };

    socket.onerror = () => {
      // Handled gracefully by onclose reconnect
    };
  }

  public disconnect(): void {
    this.closedManually = true;
    this.lastJoinInfo = null;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.queue = [];
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  public subscribe(listener: MessageListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public send(payload: Record<string, unknown>): void {
    if (payload.type === 'lobby:join') {
      this.lastJoinInfo = {
        code: String(payload.code ?? '').toUpperCase(),
        playerId: String(payload.playerId ?? ''),
        username: String(payload.username ?? ''),
      };
    } else if (payload.type === 'lobby:leave') {
      this.lastJoinInfo = null;
    }

    const encoded = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(encoded);
    } else {
      if (this.queue.length > 40) this.queue.shift();
      this.queue.push(encoded);
      this.connect();
    }
  }

  public rememberRoom(code: string, playerId: string, username: string): void {
    this.lastJoinInfo = { code: code.toUpperCase(), playerId, username };
  }
}

export const mpClient = new MultiplayerClient();
