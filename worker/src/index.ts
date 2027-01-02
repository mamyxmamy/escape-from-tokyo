import { DurableObject } from 'cloudflare:workers';
import {
  MAX_COOP_PLAYERS,
  SQUAD_SLOT_COLORS,
  isValidRoomCode,
  normalizeRoomCode,
  type ClientToServerMessage,
  type CoopMemberInfo,
  type CoopRoomState,
  type ServerToClientMessage,
} from '../../src/shared/coopTypes';

export interface Env {
  COOP_ROOM: DurableObjectNamespace<CoopRoomDO>;
}

interface SocketAttachment {
  playerId: string | null;
}

interface PersistedMetaRow {
  k: string;
  v: string;
}

function logEvent(level: 'info' | 'warn' | 'error', event: string, detail: Record<string, unknown>): void {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level, event, ...detail }));
}

export class CoopRoomDO extends DurableObject<Env> {
  private room: CoopRoomState | null = null;
  private brokenCrates = new Set<string>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS meta (
          k TEXT PRIMARY KEY,
          v TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS broken_crates (
          crate_id TEXT PRIMARY KEY
        );
      `);
      this.loadStateFromStorage();
    });
  }

  private loadStateFromStorage(): void {
    const metaRows = this.ctx.storage.sql.exec<PersistedMetaRow>('SELECT k, v FROM meta').toArray();
    const roomRow = metaRows.find((r) => r.k === 'room');
    if (roomRow) {
      try {
        this.room = JSON.parse(roomRow.v) as CoopRoomState;
      } catch {
        this.room = null;
      }
    }
    const crateRows = this.ctx.storage.sql
      .exec<{ crate_id: string }>('SELECT crate_id FROM broken_crates')
      .toArray();
    this.brokenCrates = new Set(crateRows.map((r) => r.crate_id));
    if (this.room) {
      this.room.brokenCrateIds = [...this.brokenCrates];
    }
  }

  private persistRoom(): void {
    if (!this.room) return;
    this.room.brokenCrateIds = [...this.brokenCrates];
    this.ctx.storage.sql.exec(
      'INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v',
      'room',
      JSON.stringify(this.room)
    );
  }

  private persistBrokenCrate(crateId: string): boolean {
    if (this.brokenCrates.has(crateId)) return false;
    this.brokenCrates.add(crateId);
    this.ctx.storage.sql.exec('INSERT OR IGNORE INTO broken_crates (crate_id) VALUES (?)', crateId);
    if (this.room) {
      this.room.brokenCrateIds = [...this.brokenCrates];
    }
    return true;
  }

  private clearBrokenCrates(): void {
    this.brokenCrates.clear();
    this.ctx.storage.sql.exec('DELETE FROM broken_crates');
    if (this.room) {
      this.room.brokenCrateIds = [];
    }
  }

  private send(ws: WebSocket, msg: ServerToClientMessage): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Closed socket cleanup occurs via webSocketClose
    }
  }

  private broadcast(msg: ServerToClientMessage, excludePlayerId?: string): void {
    const raw = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() as SocketAttachment | null;
      if (excludePlayerId && att?.playerId === excludePlayerId) continue;
      try {
        ws.send(raw);
      } catch {
        // Ignore stale socket
      }
    }
  }

  private recomputeHost(): void {
    if (!this.room) return;
    const connected = this.room.members
      .filter((m) => m.connected)
      .sort((a, b) => a.slotIndex - b.slotIndex);
    const nextHostId = connected[0]?.id ?? null;
    this.room.hostId = nextHostId;
    for (const m of this.room.members) {
      m.isHost = m.id === nextHostId;
    }
  }

  private checkRaidEnd(): void {
    if (!this.room || this.room.status !== 'in_raid') return;
    const active = this.room.members.filter((m) => m.connected);
    if (active.length === 0) {
      this.room.status = 'ended';
      this.room.endReason = 'squad_wipe';
      this.persistRoom();
      return;
    }
    const anyAlive = active.some((m) => m.aliveStatus === 'alive');
    const anyExtracted = active.some((m) => m.aliveStatus === 'extracted');
    if (!anyAlive) {
      const allDownOrKia = active.every((m) => m.aliveStatus === 'downed' || m.aliveStatus === 'kia');
      if (allDownOrKia) {
        this.room.status = 'ended';
        this.room.endReason = 'squad_wipe';
        this.persistRoom();
        this.broadcast({ type: 'raid_ended', room: this.room, reason: 'squad_wipe' });
      } else if (anyExtracted) {
        this.room.status = 'ended';
        this.room.endReason = 'all_extracted';
        this.persistRoom();
        this.broadcast({ type: 'raid_ended', room: this.room, reason: 'all_extracted' });
      }
    }
  }

  private pickFreeSlot(): number | null {
    if (!this.room) return 1;
    const used = new Set(this.room.members.filter((m) => m.connected).map((m) => m.slotIndex));
    for (let s = 1; s <= MAX_COOP_PLAYERS; s++) {
      if (!used.has(s)) return s;
    }
    return null;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return Response.json(this.room ?? { status: 'empty' });
    }
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ playerId: null } satisfies SocketAttachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let msg: ClientToServerMessage;
    try {
      msg = JSON.parse(message) as ClientToServerMessage;
    } catch {
      this.send(ws, { type: 'room_error', code: 'BAD_CODE', message: 'Invalid JSON payload' });
      return;
    }

    switch (msg.type) {
      case 'join': {
        const roomCode = normalizeRoomCode(msg.roomCode);
        if (!isValidRoomCode(roomCode)) {
          this.send(ws, { type: 'room_error', code: 'BAD_CODE', message: '部屋コードは6桁英数字です' });
          return;
        }
        if (!this.room || (this.room.status === 'ended' && msg.createIfMissing)) {
          if (!msg.createIfMissing) {
            this.send(ws, {
              type: 'room_error',
              code: 'ROOM_NOT_FOUND',
              message: `部屋 ${roomCode} が見つかりません`,
            });
            return;
          }
          this.clearBrokenCrates();
          this.room = {
            roomCode,
            areaId: msg.areaId ?? 'kichijoji',
            status: 'lobby',
            hostId: msg.playerId,
            maxPlayers: MAX_COOP_PLAYERS,
            members: [],
            brokenCrateIds: [],
            raidStartedAtMs: null,
          };
          logEvent('info', 'room_created', { roomCode, hostId: msg.playerId });
        }

        const existing = this.room.members.find((m) => m.id === msg.playerId);
        if (existing) {
          existing.connected = true;
          existing.maxHp = msg.maxHp;
        } else {
          if (this.room.status === 'in_raid') {
            this.send(ws, {
              type: 'room_error',
              code: 'RAID_IN_PROGRESS',
              message: 'この部屋はすでに出撃中です',
            });
            return;
          }
          const slot = this.pickFreeSlot();
          if (slot === null) {
            this.send(ws, {
              type: 'room_error',
              code: 'ROOM_FULL',
              message: `部屋 ${roomCode} は満員です（最大${MAX_COOP_PLAYERS}人）`,
            });
            return;
          }
          const member: CoopMemberInfo = {
            id: msg.playerId,
            slotIndex: slot,
            label: `P${slot}`,
            colorHex: SQUAD_SLOT_COLORS[(slot - 1) % SQUAD_SLOT_COLORS.length],
            isHost: false,
            ready: true,
            connected: true,
            aliveStatus: 'alive',
            hp: msg.maxHp,
            maxHp: msg.maxHp,
          };
          this.room.members.push(member);
        }

        ws.serializeAttachment({ playerId: msg.playerId } satisfies SocketAttachment);
        this.recomputeHost();
        this.persistRoom();
        this.broadcast({ type: 'room_state', room: this.room });
        return;
      }

      case 'leave': {
        this.handleDisconnect(msg.playerId);
        return;
      }

      case 'ready': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        if (!m) return;
        m.ready = msg.ready;
        this.persistRoom();
        this.broadcast({ type: 'room_state', room: this.room });
        return;
      }

      case 'select_area': {
        if (!this.room || this.room.hostId !== msg.playerId || this.room.status !== 'lobby') return;
        this.room.areaId = msg.areaId;
        this.persistRoom();
        this.broadcast({ type: 'room_state', room: this.room });
        return;
      }

      case 'start_raid': {
        if (!this.room || this.room.hostId !== msg.playerId) return;
        this.clearBrokenCrates();
        this.room.areaId = msg.areaId;
        this.room.status = 'in_raid';
        this.room.raidStartedAtMs = Date.now();
        this.room.endReason = undefined;
        this.room.members = this.room.members.filter((m) => m.connected);
        for (const m of this.room.members) {
          m.aliveStatus = 'alive';
          m.hp = m.maxHp;
        }
        this.persistRoom();
        logEvent('info', 'raid_started', {
          roomCode: this.room.roomCode,
          areaId: msg.areaId,
          players: this.room.members.length,
        });
        this.broadcast({ type: 'raid_started', room: this.room, areaId: msg.areaId });
        return;
      }

      case 'player_state': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.snapshot.id);
        if (m) {
          m.hp = msg.snapshot.hp;
          m.maxHp = msg.snapshot.maxHp;
          if (m.aliveStatus !== 'extracted' && m.aliveStatus !== 'kia') {
            m.aliveStatus = msg.snapshot.downed ? 'downed' : 'alive';
          }
        }
        this.broadcast({ type: 'player_state', snapshot: msg.snapshot }, msg.snapshot.id);
        this.checkRaidEnd();
        return;
      }

      case 'player_shot': {
        this.broadcast(
          { type: 'player_shot', playerId: msg.playerId, fx: msg.fx },
          msg.playerId
        );
        return;
      }

      case 'grenade_throw': {
        this.broadcast(
          { type: 'grenade_throw', playerId: msg.playerId, grenade: msg.grenade },
          msg.playerId
        );
        return;
      }

      case 'radio_ping': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        this.broadcast({
          type: 'radio_ping',
          playerId: msg.playerId,
          label: m?.label ?? 'ALLY',
          pingType: msg.pingType,
          pos: msg.pos,
        });
        return;
      }

      case 'crate_break': {
        if (!this.room) return;
        if (this.persistBrokenCrate(msg.crateId)) {
          this.broadcast({
            type: 'crate_broken',
            crateId: msg.crateId,
            brokenByPlayerId: msg.playerId,
          });
        }
        return;
      }

      case 'zombie_snapshot': {
        if (!this.room || this.room.hostId !== msg.playerId) return;
        this.broadcast({ type: 'zombie_snapshot', zombies: msg.zombies }, msg.playerId);
        return;
      }

      case 'zombie_damage': {
        this.broadcast(
          {
            type: 'zombie_damage',
            playerId: msg.playerId,
            zombieId: msg.zombieId,
            damage: msg.damage,
            sourcePos: msg.sourcePos,
            ignoreShield: msg.ignoreShield,
          },
          msg.playerId
        );
        return;
      }

      case 'revive_tick': {
        this.broadcast(
          {
            type: 'revive_tick',
            reviverId: msg.reviverId,
            targetId: msg.targetId,
            progress: msg.progress,
          },
          msg.reviverId
        );
        return;
      }

      case 'revive_complete': {
        if (!this.room) return;
        const target = this.room.members.find((x) => x.id === msg.targetId);
        if (target && target.aliveStatus === 'downed') {
          target.aliveStatus = 'alive';
          this.persistRoom();
        }
        this.broadcast({
          type: 'revive_complete',
          reviverId: msg.reviverId,
          targetId: msg.targetId,
        });
        this.broadcast({ type: 'room_state', room: this.room });
        return;
      }

      case 'phase_sync': {
        if (!this.room || this.room.hostId !== msg.playerId) return;
        this.broadcast(
          {
            type: 'phase_sync',
            phase: msg.phase,
            phaseTimerSec: msg.phaseTimerSec,
            extractionPoints: msg.extractionPoints,
          },
          msg.playerId
        );
        return;
      }

      case 'extract_complete': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        if (m) {
          m.aliveStatus = 'extracted';
          this.persistRoom();
        }
        this.broadcast({ type: 'extract_complete', playerId: msg.playerId });
        this.broadcast({ type: 'room_state', room: this.room });
        this.checkRaidEnd();
        return;
      }

      case 'player_kia': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        if (m) {
          m.aliveStatus = 'kia';
          this.persistRoom();
        }
        this.broadcast({ type: 'player_kia', playerId: msg.playerId });
        this.broadcast({ type: 'room_state', room: this.room });
        this.checkRaidEnd();
        return;
      }
    }
  }

  private handleDisconnect(playerId: string): void {
    if (!this.room) return;
    const m = this.room.members.find((x) => x.id === playerId);
    if (!m) return;
    if (this.room.status === 'lobby') {
      this.room.members = this.room.members.filter((x) => x.id !== playerId);
    } else {
      m.connected = false;
    }
    this.recomputeHost();
    this.persistRoom();
    this.broadcast({ type: 'room_state', room: this.room });
    this.checkRaidEnd();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as SocketAttachment | null;
    if (att?.playerId) {
      this.handleDisconnect(att.playerId);
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as SocketAttachment | null;
    if (att?.playerId) {
      this.handleDisconnect(att.playerId);
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, service: 'escape-from-tokyo-coop' });
    }
    if (url.pathname === '/ws') {
      const code = normalizeRoomCode(url.searchParams.get('room') ?? '');
      if (!isValidRoomCode(code)) {
        return Response.json({ error: 'INVALID_ROOM_CODE' }, { status: 400 });
      }
      const stub = env.COOP_ROOM.getByName(code);
      return stub.fetch(request);
    }
    return Response.json({ error: 'NOT_FOUND' }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
