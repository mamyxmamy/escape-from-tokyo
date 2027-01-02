import {
  buildInviteUrl,
  generatePlayerId,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  readCoopWsUrlFromEnvOrQuery,
  type ClientToServerMessage,
  type CoopBulletFx,
  type CoopGrenadeFx,
  type CoopMemberInfo,
  type CoopPlayerSnapshot,
  type CoopRoomState,
  type CoopTransportMode,
  type CoopZombieSnapshot,
  type ServerToClientMessage,
} from '../shared/coopTypes';
import type { RaidPhase, RadioPingType, Vec2 } from '../shared/types';
import {
  BroadcastChannelTransport,
  WebSocketTransport,
  type CoopTransport,
} from './CoopTransport';

export interface CoopSessionCallbacks {
  onRoomState?: (room: CoopRoomState) => void;
  onError?: (message: string) => void;
  onRaidStarted?: (room: CoopRoomState, areaId: string) => void;
  onRaidEnded?: (room: CoopRoomState, reason: 'all_extracted' | 'squad_wipe') => void;
  onPlayerState?: (snapshot: CoopPlayerSnapshot) => void;
  onPlayerShot?: (playerId: string, fx: CoopBulletFx) => void;
  onGrenadeThrow?: (playerId: string, grenade: CoopGrenadeFx) => void;
  onRadioPing?: (playerId: string, label: string, pingType: RadioPingType, pos: Vec2) => void;
  onCrateBroken?: (crateId: string, brokenByPlayerId: string) => void;
  onZombieSnapshot?: (zombies: CoopZombieSnapshot[]) => void;
  onZombieDamage?: (
    playerId: string,
    zombieId: string,
    damage: number,
    sourcePos: Vec2,
    ignoreShield: boolean
  ) => void;
  onReviveTick?: (reviverId: string, targetId: string, progress: number) => void;
  onReviveComplete?: (reviverId: string, targetId: string) => void;
  onPhaseSync?: (
    phase: RaidPhase,
    phaseTimerSec: number,
    extractionPoints: Array<{ id: string; code: string; name: string; x: number; y: number }>
  ) => void;
  onExtractComplete?: (playerId: string) => void;
  onPlayerKia?: (playerId: string) => void;
  onDisconnect?: (reason: string) => void;
}

export class CoopClient {
  readonly playerId: string;
  private transport: CoopTransport | null = null;
  private room: CoopRoomState | null = null;
  private listeners = new Set<CoopSessionCallbacks>();
  private boundBeforeUnload: () => void;

  constructor(playerId?: string) {
    this.playerId = playerId ?? generatePlayerId();
    this.boundBeforeUnload = () => {
      if (this.transport && this.room) {
        this.transport.send({ type: 'leave', playerId: this.playerId });
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this.boundBeforeUnload);
    }
  }

  subscribe(cb: CoopSessionCallbacks): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  getRoom(): CoopRoomState | null {
    return this.room;
  }

  getMode(): CoopTransportMode | null {
    return this.transport?.mode ?? null;
  }

  isConnected(): boolean {
    return this.transport !== null && this.room !== null;
  }

  isHost(): boolean {
    return Boolean(this.room && this.room.hostId === this.playerId);
  }

  getSelfMember(): CoopMemberInfo | null {
    return this.room?.members.find((m) => m.id === this.playerId) ?? null;
  }

  getInviteUrl(): string {
    return this.room ? buildInviteUrl(this.room.roomCode) : '';
  }

  private createTransport(): CoopTransport {
    const wsUrl = readCoopWsUrlFromEnvOrQuery();
    if (wsUrl) {
      return new WebSocketTransport(wsUrl);
    }
    return new BroadcastChannelTransport();
  }

  private handleServerMessage = (msg: ServerToClientMessage): void => {
    switch (msg.type) {
      case 'room_state':
        this.room = msg.room;
        for (const l of this.listeners) l.onRoomState?.(msg.room);
        break;
      case 'room_error':
        for (const l of this.listeners) l.onError?.(msg.message);
        break;
      case 'raid_started':
        this.room = msg.room;
        for (const l of this.listeners) l.onRaidStarted?.(msg.room, msg.areaId);
        break;
      case 'raid_ended':
        this.room = msg.room;
        for (const l of this.listeners) l.onRaidEnded?.(msg.room, msg.reason);
        break;
      case 'player_state':
        for (const l of this.listeners) l.onPlayerState?.(msg.snapshot);
        break;
      case 'player_shot':
        for (const l of this.listeners) l.onPlayerShot?.(msg.playerId, msg.fx);
        break;
      case 'grenade_throw':
        for (const l of this.listeners) l.onGrenadeThrow?.(msg.playerId, msg.grenade);
        break;
      case 'radio_ping':
        for (const l of this.listeners)
          l.onRadioPing?.(msg.playerId, msg.label, msg.pingType, msg.pos);
        break;
      case 'crate_broken':
        if (this.room && !this.room.brokenCrateIds.includes(msg.crateId)) {
          this.room.brokenCrateIds.push(msg.crateId);
        }
        for (const l of this.listeners) l.onCrateBroken?.(msg.crateId, msg.brokenByPlayerId);
        break;
      case 'zombie_snapshot':
        for (const l of this.listeners) l.onZombieSnapshot?.(msg.zombies);
        break;
      case 'zombie_damage':
        for (const l of this.listeners)
          l.onZombieDamage?.(
            msg.playerId,
            msg.zombieId,
            msg.damage,
            msg.sourcePos,
            msg.ignoreShield
          );
        break;
      case 'revive_tick':
        for (const l of this.listeners)
          l.onReviveTick?.(msg.reviverId, msg.targetId, msg.progress);
        break;
      case 'revive_complete':
        for (const l of this.listeners) l.onReviveComplete?.(msg.reviverId, msg.targetId);
        break;
      case 'phase_sync':
        for (const l of this.listeners)
          l.onPhaseSync?.(msg.phase, msg.phaseTimerSec, msg.extractionPoints);
        break;
      case 'extract_complete':
        for (const l of this.listeners) l.onExtractComplete?.(msg.playerId);
        break;
      case 'player_kia':
        for (const l of this.listeners) l.onPlayerKia?.(msg.playerId);
        break;
    }
  };

  async createRoom(areaId: string, maxHp: number): Promise<string> {
    this.leave();
    const roomCode = generateRoomCode();
    const transport = this.createTransport();
    this.transport = transport;
    await transport.connect(roomCode, this.handleServerMessage, (reason) => {
      for (const l of this.listeners) l.onDisconnect?.(reason);
    });
    this.send({
      type: 'join',
      playerId: this.playerId,
      roomCode,
      areaId,
      createIfMissing: true,
      maxHp,
    });
    return roomCode;
  }

  async joinRoom(rawCode: string, maxHp: number): Promise<void> {
    const code = normalizeRoomCode(rawCode);
    if (!isValidRoomCode(code)) {
      throw new Error('部屋コードは6桁の英数字で入力してください');
    }
    this.leave();
    const transport = this.createTransport();
    this.transport = transport;
    await transport.connect(code, this.handleServerMessage, (reason) => {
      for (const l of this.listeners) l.onDisconnect?.(reason);
    });
    this.send({
      type: 'join',
      playerId: this.playerId,
      roomCode: code,
      createIfMissing: false,
      maxHp,
    });
  }

  selectArea(areaId: string): void {
    this.send({ type: 'select_area', playerId: this.playerId, areaId });
  }

  startRaid(areaId: string): void {
    this.send({ type: 'start_raid', playerId: this.playerId, areaId });
  }

  sendPlayerState(snapshot: CoopPlayerSnapshot): void {
    this.send({ type: 'player_state', snapshot });
  }

  sendShot(fx: CoopBulletFx): void {
    this.send({ type: 'player_shot', playerId: this.playerId, fx });
  }

  sendGrenade(grenade: CoopGrenadeFx): void {
    this.send({ type: 'grenade_throw', playerId: this.playerId, grenade });
  }

  sendRadioPing(pingType: RadioPingType, pos: Vec2): void {
    this.send({ type: 'radio_ping', playerId: this.playerId, pingType, pos });
  }

  sendCrateBreak(crateId: string): void {
    this.send({ type: 'crate_break', playerId: this.playerId, crateId });
  }

  sendZombieSnapshots(zombies: CoopZombieSnapshot[]): void {
    this.send({ type: 'zombie_snapshot', playerId: this.playerId, zombies });
  }

  sendZombieDamage(zombieId: string, damage: number, sourcePos: Vec2, ignoreShield: boolean): void {
    this.send({
      type: 'zombie_damage',
      playerId: this.playerId,
      zombieId,
      damage,
      sourcePos,
      ignoreShield,
    });
  }

  sendReviveTick(targetId: string, progress: number): void {
    this.send({ type: 'revive_tick', reviverId: this.playerId, targetId, progress });
  }

  sendReviveComplete(targetId: string): void {
    this.send({ type: 'revive_complete', reviverId: this.playerId, targetId });
  }

  sendPhaseSync(
    phase: RaidPhase,
    phaseTimerSec: number,
    extractionPoints: Array<{ id: string; code: string; name: string; x: number; y: number }>
  ): void {
    this.send({
      type: 'phase_sync',
      playerId: this.playerId,
      phase,
      phaseTimerSec,
      extractionPoints,
    });
  }

  sendExtractComplete(): void {
    this.send({ type: 'extract_complete', playerId: this.playerId });
  }

  sendPlayerKia(): void {
    this.send({ type: 'player_kia', playerId: this.playerId });
  }

  private send(msg: ClientToServerMessage): void {
    this.transport?.send(msg);
  }

  leave(): void {
    if (this.transport) {
      if (this.room) {
        this.transport.send({ type: 'leave', playerId: this.playerId });
      }
      this.transport.close();
      this.transport = null;
    }
    this.room = null;
  }

  destroy(): void {
    this.leave();
    this.listeners.clear();
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this.boundBeforeUnload);
    }
  }
}
