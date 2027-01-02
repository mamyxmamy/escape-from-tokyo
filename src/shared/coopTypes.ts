import type { RaidPhase, RadioPingType, Vec2, ZombieAttackState, ZombieType } from './types';

export const MAX_COOP_PLAYERS = 4;
export const ROOM_CODE_LENGTH = 6;

// Avoid visually ambiguous characters (0/O, 1/I/L)
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Co-op rules (aligned with docs/SPEC_multiplayer_coop_rooms.md)
export const COOP_DOWNED_BLEEDOUT_SEC = 45;
export const COOP_DOWNED_SPEED_MULT = 0.25;
export const COOP_REVIVE_RADIUS = 31; // 2.2m @ 14px/m
export const COOP_REVIVE_DURATION_SEC = 3.0;
export const COOP_REVIVE_HP_RATIO = 0.35;
export const COOP_REVIVE_INVULN_SEC = 1.5;
export const INDIVIDUAL_EXTRACT_HOLD_SEC = 3.0;

// Network send frequencies
export const PLAYER_SYNC_HZ = 18;
export const ZOMBIE_SYNC_HZ = 10;

export const SQUAD_SLOT_COLORS: readonly number[] = [
  0x38bdf8, // P1 cyan-blue
  0x4ade80, // P2 emerald
  0xfbbf24, // P3 amber
  0xc084fc, // P4 violet
];

export const SQUAD_SLOT_CSS: readonly string[] = [
  '#38bdf8',
  '#4ade80',
  '#fbbf24',
  '#c084fc',
];

export type CoopAliveStatus = 'alive' | 'downed' | 'extracted' | 'kia';

export type CoopRoomStatus = 'lobby' | 'in_raid' | 'ended';

export type CoopTransportMode = 'websocket' | 'local_tabs';

export interface CoopMemberInfo {
  id: string;
  slotIndex: number; // 1..4
  label: string; // "P1".."P4"
  colorHex: number;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  aliveStatus: CoopAliveStatus;
  hp: number;
  maxHp: number;
}

export interface CoopRoomState {
  roomCode: string;
  areaId: string;
  status: CoopRoomStatus;
  hostId: string | null;
  maxPlayers: number;
  members: CoopMemberInfo[];
  brokenCrateIds: string[];
  raidStartedAtMs: number | null;
  endReason?: 'all_extracted' | 'squad_wipe' | 'closed';
}

export interface CoopPlayerSnapshot {
  id: string;
  pos: Vec2;
  aimAngle: number;
  hp: number;
  maxHp: number;
  firing: boolean;
  muzzleFlash: boolean;
  reloading: boolean;
  downed: boolean;
  bleedoutTimer: number;
  reviveProgress: number; // 0..1
  aliveStatus: CoopAliveStatus;
  pocketCap: number;
}

export interface CoopZombieSnapshot {
  id: string;
  type: ZombieType;
  pos: Vec2;
  facing: number;
  hp: number;
  maxHp: number;
  alerted: boolean;
  attackState: ZombieAttackState;
  stateTimer: number;
  targetPlayerId: string | null;
  lungeDir: Vec2;
  screamRingTimer: number;
  chillTimer: number;
  burnTimer: number;
}

export interface CoopBulletFx {
  from: Vec2;
  to: Vec2;
  color: number;
}

export interface CoopGrenadeFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
}

export type CoopErrorCode = 'ROOM_FULL' | 'ROOM_NOT_FOUND' | 'RAID_IN_PROGRESS' | 'BAD_CODE' | 'NETWORK';

export type ClientToServerMessage =
  | {
      type: 'join';
      playerId: string;
      roomCode: string;
      areaId?: string;
      createIfMissing?: boolean;
      maxHp: number;
    }
  | { type: 'leave'; playerId: string }
  | { type: 'ready'; playerId: string; ready: boolean }
  | { type: 'select_area'; playerId: string; areaId: string }
  | { type: 'start_raid'; playerId: string; areaId: string }
  | { type: 'player_state'; snapshot: CoopPlayerSnapshot }
  | { type: 'player_shot'; playerId: string; fx: CoopBulletFx }
  | { type: 'grenade_throw'; playerId: string; grenade: CoopGrenadeFx }
  | { type: 'radio_ping'; playerId: string; pingType: RadioPingType; pos: Vec2 }
  | { type: 'crate_break'; playerId: string; crateId: string }
  | { type: 'zombie_snapshot'; playerId: string; zombies: CoopZombieSnapshot[] }
  | {
      type: 'zombie_damage';
      playerId: string;
      zombieId: string;
      damage: number;
      sourcePos: Vec2;
      ignoreShield: boolean;
    }
  | {
      type: 'revive_tick';
      reviverId: string;
      targetId: string;
      progress: number; // 0..1
    }
  | {
      type: 'revive_complete';
      reviverId: string;
      targetId: string;
    }
  | {
      type: 'phase_sync';
      playerId: string;
      phase: RaidPhase;
      phaseTimerSec: number;
      extractionPoints: Array<{ id: string; code: string; name: string; x: number; y: number }>;
    }
  | { type: 'extract_complete'; playerId: string }
  | { type: 'player_kia'; playerId: string };

export type ServerToClientMessage =
  | { type: 'room_state'; room: CoopRoomState }
  | { type: 'room_error'; code: CoopErrorCode; message: string }
  | { type: 'raid_started'; room: CoopRoomState; areaId: string }
  | { type: 'raid_ended'; room: CoopRoomState; reason: 'all_extracted' | 'squad_wipe' }
  | { type: 'player_state'; snapshot: CoopPlayerSnapshot }
  | { type: 'player_shot'; playerId: string; fx: CoopBulletFx }
  | { type: 'grenade_throw'; playerId: string; grenade: CoopGrenadeFx }
  | { type: 'radio_ping'; playerId: string; label: string; pingType: RadioPingType; pos: Vec2 }
  | { type: 'crate_broken'; crateId: string; brokenByPlayerId: string }
  | { type: 'zombie_snapshot'; zombies: CoopZombieSnapshot[] }
  | {
      type: 'zombie_damage';
      playerId: string;
      zombieId: string;
      damage: number;
      sourcePos: Vec2;
      ignoreShield: boolean;
    }
  | { type: 'revive_tick'; reviverId: string; targetId: string; progress: number }
  | { type: 'revive_complete'; reviverId: string; targetId: string }
  | {
      type: 'phase_sync';
      phase: RaidPhase;
      phaseTimerSec: number;
      extractionPoints: Array<{ id: string; code: string; name: string; x: number; y: number }>;
    }
  | { type: 'extract_complete'; playerId: string }
  | { type: 'player_kia'; playerId: string };

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(raw: string): boolean {
  return /^[A-Z0-9]{6}$/.test(normalizeRoomCode(raw));
}

export function generateRoomCode(): string {
  let code = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(ROOM_CODE_LENGTH);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
    }
    return code;
  }
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function buildInviteUrl(roomCode: string): string {
  if (typeof window === 'undefined') return `?room=${normalizeRoomCode(roomCode)}`;
  const url = new URL(window.location.href);
  url.searchParams.set('room', normalizeRoomCode(roomCode));
  return url.toString();
}

export function readRoomCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('room');
  if (!raw) return null;
  const norm = normalizeRoomCode(raw);
  return norm.length === ROOM_CODE_LENGTH ? norm : null;
}

export function readCoopWsUrlFromEnvOrQuery(): string | null {
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('ws');
    if (q && (q.startsWith('ws://') || q.startsWith('wss://'))) {
      return q;
    }
  }
  const envUrl =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_COOP_WS_URL;
  if (envUrl && (envUrl.startsWith('ws://') || envUrl.startsWith('wss://'))) {
    return envUrl;
  }
  return null;
}

export function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}
