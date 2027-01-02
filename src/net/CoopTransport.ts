import {
  MAX_COOP_PLAYERS,
  SQUAD_SLOT_COLORS,
  isValidRoomCode,
  normalizeRoomCode,
  type ClientToServerMessage,
  type CoopMemberInfo,
  type CoopRoomState,
  type CoopTransportMode,
  type ServerToClientMessage,
} from '../shared/coopTypes';

export type ServerMessageHandler = (msg: ServerToClientMessage) => void;
export type CloseHandler = (reason: string) => void;

export interface CoopTransport {
  readonly mode: CoopTransportMode;
  connect(roomCode: string, onMessage: ServerMessageHandler, onClose: CloseHandler): Promise<void>;
  send(msg: ClientToServerMessage): void;
  close(): void;
}

export class WebSocketTransport implements CoopTransport {
  readonly mode: CoopTransportMode = 'websocket';
  private ws: WebSocket | null = null;
  private onMessage: ServerMessageHandler | null = null;
  private onClose: CloseHandler | null = null;
  private closedManually = false;

  constructor(private readonly baseWsUrl: string) {}

  async connect(
    roomCode: string,
    onMessage: ServerMessageHandler,
    onClose: CloseHandler
  ): Promise<void> {
    this.onMessage = onMessage;
    this.onClose = onClose;
    this.closedManually = false;
    const norm = normalizeRoomCode(roomCode);
    const url = new URL(this.baseWsUrl);
    if (!url.pathname || url.pathname === '/') {
      url.pathname = '/ws';
    }
    url.searchParams.set('room', norm);

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(url.toString());
      this.ws = ws;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws.close();
          } catch {
            // ignore
          }
          reject(new Error('WebSocket接続がタイムアウトしました'));
        }
      }, 6000);

      ws.addEventListener('open', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      });

      ws.addEventListener('message', (ev) => {
        if (typeof ev.data !== 'string') return;
        try {
          const parsed = JSON.parse(ev.data) as ServerToClientMessage;
          this.onMessage?.(parsed);
        } catch {
          // ignore malformed payload
        }
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error('WebSocketサーバーに接続できませんでした'));
        }
      });

      ws.addEventListener('close', () => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket接続が切断されました'));
          return;
        }
        if (!this.closedManually) {
          this.onClose?.('接続が切断されました');
        }
      });
    });
  }

  send(msg: ClientToServerMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  close(): void {
    this.closedManually = true;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}

interface BcEnvelope {
  senderId: string;
  targetId?: string;
  kind: 'c2s' | 's2c';
  payload: ClientToServerMessage | ServerToClientMessage;
}

/**
 * Zero-server same-browser multi-tab fallback using BroadcastChannel.
 * Mirrors CoopRoomDO authority rules (max 4, no BOT, crate dedup, host handover)
 * so 2–4 tabs can test full co-op rooms on static hosting or local dev without a backend.
 */
export class BroadcastChannelTransport implements CoopTransport {
  readonly mode: CoopTransportMode = 'local_tabs';
  private channel: BroadcastChannel | null = null;
  private onMessage: ServerMessageHandler | null = null;
  private onClose: CloseHandler | null = null;
  private isAuthority = false;
  private room: CoopRoomState | null = null;
  private brokenCrates = new Set<string>();
  private myPlayerId: string | null = null;
  private joinWaitTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;

  async connect(
    roomCode: string,
    onMessage: ServerMessageHandler,
    onClose: CloseHandler
  ): Promise<void> {
    if (typeof BroadcastChannel === 'undefined') {
      throw new Error('このブラウザは同一端末マルチタブ通信に対応していません');
    }
    this.onMessage = onMessage;
    this.onClose = onClose;
    this.closed = false;
    const norm = normalizeRoomCode(roomCode);
    this.channel = new BroadcastChannel(`eft-coop-room-${norm}`);
    this.channel.onmessage = (ev: MessageEvent<BcEnvelope>) => {
      const env = ev.data;
      if (!env || env.senderId === this.myPlayerId) return;
      if (env.targetId && env.targetId !== this.myPlayerId) return;
      if (env.kind === 'c2s') {
        if (this.isAuthority) {
          this.handleAsAuthority(env.payload as ClientToServerMessage, env.senderId);
        }
      } else {
        const s2c = env.payload as ServerToClientMessage;
        if (s2c.type === 'room_state') {
          if (this.joinWaitTimer) {
            clearTimeout(this.joinWaitTimer);
            this.joinWaitTimer = null;
          }
          this.room = s2c.room;
          this.brokenCrates = new Set(s2c.room.brokenCrateIds);
          if (this.myPlayerId && s2c.room.hostId === this.myPlayerId) {
            this.isAuthority = true;
          }
        } else if (s2c.type === 'room_error' && this.joinWaitTimer) {
          clearTimeout(this.joinWaitTimer);
          this.joinWaitTimer = null;
        }
        this.onMessage?.(s2c);
      }
    };
  }

  private emitLocal(msg: ServerToClientMessage): void {
    if (this.closed) return;
    if (msg.type === 'room_state') {
      this.room = msg.room;
      this.brokenCrates = new Set(msg.room.brokenCrateIds);
    }
    this.onMessage?.(msg);
  }

  private postS2C(msg: ServerToClientMessage, targetId?: string): void {
    if (!this.channel || this.closed) return;
    const env: BcEnvelope = {
      senderId: this.myPlayerId ?? 'authority',
      targetId,
      kind: 's2c',
      payload: msg,
    };
    this.channel.postMessage(env);
  }

  private broadcastS2C(msg: ServerToClientMessage, excludePlayerId?: string): void {
    if (!excludePlayerId || excludePlayerId !== this.myPlayerId) {
      this.emitLocal(msg);
    }
    if (!this.channel || this.closed) return;
    if (excludePlayerId && this.room) {
      for (const m of this.room.members) {
        if (m.connected && m.id !== this.myPlayerId && m.id !== excludePlayerId) {
          this.postS2C(msg, m.id);
        }
      }
      return;
    }
    this.postS2C(msg);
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

  private pickFreeSlot(): number | null {
    if (!this.room) return 1;
    const used = new Set(this.room.members.filter((m) => m.connected).map((m) => m.slotIndex));
    for (let s = 1; s <= MAX_COOP_PLAYERS; s++) {
      if (!used.has(s)) return s;
    }
    return null;
  }

  private checkRaidEnd(): void {
    if (!this.room || this.room.status !== 'in_raid') return;
    const active = this.room.members.filter((m) => m.connected);
    if (active.length === 0) {
      this.room.status = 'ended';
      this.room.endReason = 'squad_wipe';
      return;
    }
    const anyAlive = active.some((m) => m.aliveStatus === 'alive');
    const anyExtracted = active.some((m) => m.aliveStatus === 'extracted');
    if (!anyAlive) {
      const allDownOrKia = active.every((m) => m.aliveStatus === 'downed' || m.aliveStatus === 'kia');
      if (allDownOrKia) {
        this.room.status = 'ended';
        this.room.endReason = 'squad_wipe';
        this.broadcastS2C({ type: 'raid_ended', room: this.cloneRoom(), reason: 'squad_wipe' });
      } else if (anyExtracted) {
        this.room.status = 'ended';
        this.room.endReason = 'all_extracted';
        this.broadcastS2C({ type: 'raid_ended', room: this.cloneRoom(), reason: 'all_extracted' });
      }
    }
  }

  private cloneRoom(): CoopRoomState {
    return {
      ...this.room!,
      members: this.room!.members.map((m) => ({ ...m })),
      brokenCrateIds: [...this.brokenCrates],
    };
  }

  private sendErrorTo(targetId: string, code: 'ROOM_FULL' | 'ROOM_NOT_FOUND' | 'RAID_IN_PROGRESS' | 'BAD_CODE', message: string): void {
    const err: ServerToClientMessage = { type: 'room_error', code, message };
    if (targetId === this.myPlayerId) {
      this.emitLocal(err);
    } else {
      this.postS2C(err, targetId);
    }
  }

  private handleAsAuthority(msg: ClientToServerMessage, senderId: string): void {
    switch (msg.type) {
      case 'join': {
        const roomCode = normalizeRoomCode(msg.roomCode);
        if (!isValidRoomCode(roomCode)) {
          this.sendErrorTo(senderId, 'BAD_CODE', '部屋コードは6桁英数字です');
          return;
        }
        if (!this.room || (this.room.status === 'ended' && msg.createIfMissing)) {
          if (!msg.createIfMissing) {
            this.sendErrorTo(senderId, 'ROOM_NOT_FOUND', `部屋 ${roomCode} が見つかりません`);
            return;
          }
          this.brokenCrates.clear();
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
        }
        const existing = this.room.members.find((m) => m.id === msg.playerId);
        if (existing) {
          existing.connected = true;
          existing.maxHp = msg.maxHp;
        } else {
          if (this.room.status === 'in_raid') {
            this.sendErrorTo(senderId, 'RAID_IN_PROGRESS', 'この部屋はすでに出撃中です');
            return;
          }
          const slot = this.pickFreeSlot();
          if (slot === null) {
            this.sendErrorTo(
              senderId,
              'ROOM_FULL',
              `部屋 ${roomCode} は満員です（最大${MAX_COOP_PLAYERS}人）`
            );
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
        this.recomputeHost();
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        return;
      }

      case 'leave': {
        if (!this.room) return;
        if (this.room.status === 'lobby') {
          this.room.members = this.room.members.filter((m) => m.id !== msg.playerId);
        } else {
          const m = this.room.members.find((x) => x.id === msg.playerId);
          if (m) m.connected = false;
        }
        this.recomputeHost();
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        this.checkRaidEnd();
        return;
      }

      case 'ready': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        if (!m) return;
        m.ready = msg.ready;
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        return;
      }

      case 'select_area': {
        if (!this.room || this.room.hostId !== msg.playerId || this.room.status !== 'lobby') return;
        this.room.areaId = msg.areaId;
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        return;
      }

      case 'start_raid': {
        if (!this.room || this.room.hostId !== msg.playerId) return;
        this.brokenCrates.clear();
        this.room.areaId = msg.areaId;
        this.room.status = 'in_raid';
        this.room.raidStartedAtMs = Date.now();
        this.room.endReason = undefined;
        this.room.members = this.room.members.filter((m) => m.connected);
        for (const m of this.room.members) {
          m.aliveStatus = 'alive';
          m.hp = m.maxHp;
        }
        this.broadcastS2C({ type: 'raid_started', room: this.cloneRoom(), areaId: msg.areaId });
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
        this.broadcastS2C({ type: 'player_state', snapshot: msg.snapshot }, msg.snapshot.id);
        this.checkRaidEnd();
        return;
      }

      case 'player_shot': {
        this.broadcastS2C(
          { type: 'player_shot', playerId: msg.playerId, fx: msg.fx },
          msg.playerId
        );
        return;
      }

      case 'grenade_throw': {
        this.broadcastS2C(
          { type: 'grenade_throw', playerId: msg.playerId, grenade: msg.grenade },
          msg.playerId
        );
        return;
      }

      case 'radio_ping': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        this.broadcastS2C({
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
        if (!this.brokenCrates.has(msg.crateId)) {
          this.brokenCrates.add(msg.crateId);
          this.broadcastS2C({
            type: 'crate_broken',
            crateId: msg.crateId,
            brokenByPlayerId: msg.playerId,
          });
        }
        return;
      }

      case 'zombie_snapshot': {
        if (!this.room || this.room.hostId !== msg.playerId) return;
        this.broadcastS2C({ type: 'zombie_snapshot', zombies: msg.zombies }, msg.playerId);
        return;
      }

      case 'zombie_damage': {
        this.broadcastS2C(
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
        this.broadcastS2C(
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
        }
        this.broadcastS2C({
          type: 'revive_complete',
          reviverId: msg.reviverId,
          targetId: msg.targetId,
        });
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        return;
      }

      case 'phase_sync': {
        if (!this.room || this.room.hostId !== msg.playerId) return;
        this.broadcastS2C(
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
        if (m) m.aliveStatus = 'extracted';
        this.broadcastS2C({ type: 'extract_complete', playerId: msg.playerId });
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        this.checkRaidEnd();
        return;
      }

      case 'player_kia': {
        if (!this.room) return;
        const m = this.room.members.find((x) => x.id === msg.playerId);
        if (m) m.aliveStatus = 'kia';
        this.broadcastS2C({ type: 'player_kia', playerId: msg.playerId });
        this.broadcastS2C({ type: 'room_state', room: this.cloneRoom() });
        this.checkRaidEnd();
        return;
      }
    }
  }

  send(msg: ClientToServerMessage): void {
    if (!this.channel || this.closed) return;
    if (msg.type === 'join') {
      this.myPlayerId = msg.playerId;
      if (msg.createIfMissing) {
        this.isAuthority = true;
        this.handleAsAuthority(msg, msg.playerId);
        return;
      }
      // Joining an existing room on another tab
      if (this.joinWaitTimer) clearTimeout(this.joinWaitTimer);
      this.joinWaitTimer = setTimeout(() => {
        this.joinWaitTimer = null;
        if (!this.room && !this.closed) {
          this.emitLocal({
            type: 'room_error',
            code: 'ROOM_NOT_FOUND',
            message: `部屋 ${normalizeRoomCode(msg.roomCode)} が見つかりません（別タブで作成済みか確認してください）`,
          });
        }
      }, 950);
    }

    if (this.isAuthority) {
      this.handleAsAuthority(msg, this.myPlayerId ?? 'authority');
    } else {
      const env: BcEnvelope = {
        senderId: this.myPlayerId ?? 'guest',
        kind: 'c2s',
        payload: msg,
      };
      this.channel.postMessage(env);
    }
  }

  close(): void {
    this.closed = true;
    if (this.joinWaitTimer) {
      clearTimeout(this.joinWaitTimer);
      this.joinWaitTimer = null;
    }
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
    this.onClose?.('closed');
  }
}
