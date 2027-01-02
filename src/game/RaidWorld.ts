import { soundManager } from '../audio/SoundManager';
import type { CoopClient } from '../net/CoopClient';
import {
  ACTIVE_EXTRACTION_COUNT,
  EXPLORATION_DURATION_SEC,
  EXTRACTION_DURATION_SEC,
  EXTRACTION_RADIUS,
  FULTON_LAUNCH_DURATION_SEC,
  GRENADE_FUSE_SEC,
  GRENADE_SPEED,
  RADIO_PING_META,
  TIER_META,
  ZOMBIE_STATS,
} from '../shared/constants';
import {
  COOP_DOWNED_BLEEDOUT_SEC,
  COOP_REVIVE_DURATION_SEC,
  COOP_REVIVE_HP_RATIO,
  COOP_REVIVE_INVULN_SEC,
  COOP_REVIVE_RADIUS,
  INDIVIDUAL_EXTRACT_HOLD_SEC,
  PLAYER_SYNC_HZ,
  SQUAD_SLOT_COLORS,
  ZOMBIE_SYNC_HZ,
  type CoopAliveStatus,
  type CoopMemberInfo,
} from '../shared/coopTypes';
import { appraiseLoot } from '../shared/lootTables';
import type {
  AreaDefinition,
  BuffId,
  RadioPingType,
  RaidOutcome,
  RaidPhase,
  RaidResultSummary,
  Vec2,
  WeaponComputedStats,
} from '../shared/types';
import { BuffSystem } from './BuffSystem';
import {
  closestObstacleNormal,
  pointInObstacle,
  pointInRect,
  type ActiveExtractionPoint,
  type KabukichoMapData,
} from './KabukichoMap';
import { buildMapForArea } from './TokyoMaps';
import { LootSystem } from './LootSystem';
import { PlayerController } from './PlayerController';
import { castSingleRay } from './RaycastVisibility';
import { ShelterGeometry } from './ShelterGeometry';
import { TrainPassSystem } from './TrainPassSystem';
import { ZombieSystem, type ZombieEntity, type ZombieTargetCandidate } from './ZombieSystem';
import type { InputSnapshot } from '../core/InputManager';

export interface RemoteAllyState {
  id: string;
  label: string;
  colorHex: number;
  pos: Vec2;
  targetPos: Vec2;
  aimAngle: number;
  hp: number;
  maxHp: number;
  firing: boolean;
  muzzleFlash: boolean;
  reloading: boolean;
  downed: boolean;
  bleedoutTimer: number;
  reviveProgress: number;
  aliveStatus: CoopAliveStatus;
  pocketCap: number;
  connected: boolean;
}

export interface RemoteShotFx {
  from: Vec2;
  to: Vec2;
  color: number;
  age: number;
  maxAge: number;
}

export type TracerKind = 'normal' | 'incendiary' | 'cryo' | 'ap' | 'ricochet' | 'explosive';

export interface BulletEntity {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  damage: number;
  distTraveled: number;
  maxDist: number;
  pierceLeft: number;
  bouncesLeft: number;
  isExplosiveMicro: boolean;
  tracerKind: TracerKind;
  hitIds: Set<string>;
}

export interface GrenadeEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
  isMini?: boolean;
}

export interface ExplosionEffect {
  x: number;
  y: number;
  radius: number;
  age: number;
  maxAge: number;
  color: number;
}

export interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  age: number;
  maxAge: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  age: number;
  maxAge: number;
  size: number;
}

export type GroundDecalKind = 'blood' | 'corpse' | 'scorch' | 'debris' | 'spent_mag';

export interface GroundDecal {
  kind: GroundDecalKind;
  x: number;
  y: number;
  rot: number;
  scale: number;
  color: number;
  alpha: number;
}

export interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  growRate: number;
  color: number;
  alpha: number;
  age: number;
  maxAge: number;
}

export interface RadioPingEffect {
  type: RadioPingType;
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface SlashEffect {
  angle: number;
  age: number;
  maxAge: number;
  heavy: boolean;
}

const MAX_DECALS = 220;
const MAX_SMOKE = 75;

export class RaidWorld {
  readonly area: AreaDefinition;
  readonly map: KabukichoMapData;
  readonly player: PlayerController;
  readonly zombies: ZombieSystem;
  readonly loot: LootSystem;
  readonly buffs: BuffSystem;
  readonly shelter: ShelterGeometry;
  readonly trains: TrainPassSystem;
  readonly loadoutStats: WeaponComputedStats;

  phase: RaidPhase = 'exploration';
  elapsedSec = 0;
  phaseTimerSec = EXPLORATION_DURATION_SEC;
  extractionPoints: ActiveExtractionPoint[] = [];
  extractionRadius = EXTRACTION_RADIUS;
  discoveredZones = new Set<string>();
  fultonTimer = 0;
  fultonLaunchOrigin: Vec2 = { x: 0, y: 0 };

  get extractionPoint(): ActiveExtractionPoint | null {
    return this.getNearestExtractionPoint();
  }

  bullets: BulletEntity[] = [];
  grenades: GrenadeEntity[] = [];
  explosions: ExplosionEffect[] = [];
  casings: ShellCasing[] = [];
  sparks: SparkParticle[] = [];
  decals: GroundDecal[] = [];
  smokePuffs: SmokePuff[] = [];
  pings: RadioPingEffect[] = [];
  floatingTexts: FloatingText[] = [];
  slashEffects: SlashEffect[] = [];
  remoteShots: RemoteShotFx[] = [];

  // Co-op multiplayer state (null in SOLO mode)
  readonly coopClient: CoopClient | null;
  readonly localPlayerId: string;
  remoteAllies = new Map<string, RemoteAllyState>();
  localExtracted = false;
  localKia = false;
  localReviveProgress = 0; // progress being revived by an ally (0..1)
  revivingTargetId: string | null = null;
  revivingProgress = 0; // progress reviving a nearby downed ally (0..1)
  extractHoldSec = 0;
  spectatingTargetId: string | null = null;

  cameraPos: Vec2;
  shakeAmount = 0;
  hitStopTimer = 0;
  damageVignetteTimer = 0;
  damageVignetteAngle = 0;
  announcement: { text: string; tone: 'normal' | 'warning' | 'extract' | 'radio'; timer: number } | null =
    null;
  detectedCrateId: string | null = null;
  laserHitPoint: Vec2 = { x: 0, y: 0 };

  private onComplete?: (summary: RaidResultSummary) => void;
  private bagFullCooldown = 0;
  private pausedForBag = false;
  private windupSfxCooldown = 0;
  private swipeSfxCooldown = 0;
  private coopUnsub: (() => void) | null = null;
  private playerSyncTimer = 0;
  private zombieSyncTimer = 0;
  private phaseSyncTimer = 0;
  private reviveTickTimer = 0;
  private lastInputFiring = false;
  private pendingOutcome: RaidOutcome | null = null;

  constructor(
    area: AreaDefinition,
    loadoutStats: WeaponComputedStats,
    onComplete?: (summary: RaidResultSummary) => void,
    coopClient: CoopClient | null = null
  ) {
    this.area = area;
    this.loadoutStats = loadoutStats;
    this.onComplete = onComplete;
    this.coopClient = coopClient;
    this.localPlayerId = coopClient ? coopClient.playerId : 'local';
    this.map = buildMapForArea(area.id);
    this.shelter = new ShelterGeometry(this.map);
    this.trains = new TrainPassSystem(this.map);
    const rc = this.map.raidConfig;
    this.phaseTimerSec = rc?.explorationDurationSec ?? EXPLORATION_DURATION_SEC;
    this.extractionRadius = rc?.extractionRadius ?? EXTRACTION_RADIUS;
    this.player = new PlayerController(this.map.playerSpawn, loadoutStats);
    if (coopClient) {
      this.player.state.bleedoutTimer = COOP_DOWNED_BLEEDOUT_SEC;
      // Offset spawn slightly by slotIndex so squadmates don't overlap on frame 0
      const selfMember = coopClient.getSelfMember();
      if (selfMember && selfMember.slotIndex > 1) {
        const ang = ((selfMember.slotIndex - 1) * Math.PI * 2) / 3;
        this.player.state.pos.x += Math.cos(ang) * 28;
        this.player.state.pos.y += Math.sin(ang) * 28;
      }
    }
    if (rc?.lightRangeMultiplier) {
      this.player.state.lightRange *= rc.lightRangeMultiplier;
    }
    this.zombies = new ZombieSystem();
    this.loot = new LootSystem(loadoutStats.safetyPocketCapacity);
    this.buffs = new BuffSystem();

    this.zombies.loadSpawns(this.map.zombieSpawns);
    this.loot.loadSpawns(this.map.crateSpawns);

    if (coopClient) {
      this.setupCoopSubscriptions(coopClient);
    }

    this.checkZoneDiscovery(true);

    this.cameraPos = { x: this.player.state.pos.x, y: this.player.state.pos.y };
    const districtLabel = rc?.pixelsPerMeter
      ? `${area.shortName} 完全再現封鎖区`
      : `${area.shortName} 広域封鎖区（8K）`;
    const roomNote = coopClient?.getRoom()
      ? ` [ROOM: ${coopClient.getRoom()!.roomCode}]`
      : '';
    this.showAnnouncement(
      loadoutStats.safetyPocketCapacity > 0
        ? `${districtLabel}${roomNote}に降下。物資箱を破壊し脱出に備えろ。`
        : `⚠ 安全ベスト未装着！${roomNote} 死亡時は全ロストします。`,
      loadoutStats.safetyPocketCapacity > 0 ? 'normal' : 'warning',
      5.0
    );
  }

  private setupCoopSubscriptions(client: CoopClient): void {
    const initialRoom = client.getRoom();
    if (initialRoom) {
      this.syncMembersFromRoom(initialRoom.members);
      for (const cid of initialRoom.brokenCrateIds) {
        this.loot.markCrateBrokenByRemote(cid);
      }
    }

    this.coopUnsub = client.subscribe({
      onRoomState: (room) => {
        this.syncMembersFromRoom(room.members);
      },
      onPlayerState: (snap) => {
        if (snap.id === this.localPlayerId) return;
        let ally = this.remoteAllies.get(snap.id);
        if (!ally) {
          const member = client.getRoom()?.members.find((m) => m.id === snap.id);
          const slotIdx = (member?.slotIndex ?? 2) - 1;
          ally = {
            id: snap.id,
            label: member?.label ?? 'ALLY',
            colorHex: member?.colorHex ?? SQUAD_SLOT_COLORS[slotIdx % SQUAD_SLOT_COLORS.length],
            pos: { x: snap.pos.x, y: snap.pos.y },
            targetPos: { x: snap.pos.x, y: snap.pos.y },
            aimAngle: snap.aimAngle,
            hp: snap.hp,
            maxHp: snap.maxHp,
            firing: snap.firing,
            muzzleFlash: snap.muzzleFlash,
            reloading: snap.reloading,
            downed: snap.downed,
            bleedoutTimer: snap.bleedoutTimer,
            reviveProgress: snap.reviveProgress,
            aliveStatus: snap.aliveStatus,
            pocketCap: snap.pocketCap,
            connected: true,
          };
          this.remoteAllies.set(snap.id, ally);
        } else {
          ally.targetPos.x = snap.pos.x;
          ally.targetPos.y = snap.pos.y;
          ally.aimAngle = snap.aimAngle;
          ally.hp = snap.hp;
          ally.maxHp = snap.maxHp;
          ally.firing = snap.firing;
          ally.muzzleFlash = snap.muzzleFlash;
          ally.reloading = snap.reloading;
          ally.downed = snap.downed;
          ally.bleedoutTimer = snap.bleedoutTimer;
          ally.reviveProgress = Math.max(ally.reviveProgress, snap.reviveProgress);
          ally.aliveStatus = snap.aliveStatus;
          ally.pocketCap = snap.pocketCap;
          ally.connected = true;
        }
      },
      onPlayerShot: (playerId, fx) => {
        if (playerId === this.localPlayerId) return;
        this.remoteShots.push({
          from: { ...fx.from },
          to: { ...fx.to },
          color: fx.color,
          age: 0,
          maxAge: 0.09,
        });
        if (this.remoteShots.length > 24) {
          this.remoteShots.splice(0, this.remoteShots.length - 24);
        }
      },
      onGrenadeThrow: (playerId, g) => {
        if (playerId === this.localPlayerId) return;
        this.grenades.push({
          x: g.x,
          y: g.y,
          vx: g.vx,
          vy: g.vy,
          fuse: g.fuse,
        });
        soundManager.playGrenadeLaunch();
      },
      onRadioPing: (playerId, label, pingType, pos) => {
        const meta = RADIO_PING_META[pingType];
        soundManager.playRadioPing(pingType);
        this.pings.push({
          type: pingType,
          x: pos.x,
          y: pos.y,
          age: 0,
          maxAge: 4.5,
        });
        const prefix = playerId === this.localPlayerId ? `[${label}]` : `[${label}]`;
        const shortReq =
          pingType === 'rally' ? '集合要請！' : pingType === 'help' ? '援護要請！' : '退却要請！';
        this.showAnnouncement(`${prefix} ${shortReq} ${meta.label}`, 'radio', 3.4);
      },
      onCrateBroken: (crateId) => {
        const c = this.loot.crates.find((x) => x.id === crateId);
        if (c && this.loot.markCrateBrokenByRemote(crateId)) {
          this.addDecal(
            'debris',
            c.x,
            c.y,
            Math.random() * Math.PI * 2,
            c.kind === 'military' ? 1.15 : 1,
            c.kind === 'military' ? 0x385747 : 0x9a6b3e,
            0.9
          );
        }
      },
      onZombieSnapshot: (zombies) => {
        if (this.isCoopHost()) return;
        this.zombies.applySyncSnapshots(zombies);
      },
      onZombieDamage: (_playerId, zombieId, damage, sourcePos, ignoreShield) => {
        if (!this.isCoopHost()) return;
        const res = this.zombies.damageZombieById(zombieId, damage, sourcePos, ignoreShield, false);
        if (res.killed && res.zombie) {
          this.handleZombieKilled(res.zombie, ignoreShield);
        }
      },
      onReviveTick: (_reviverId, targetId, progress) => {
        if (targetId === this.localPlayerId) {
          this.localReviveProgress = progress;
        } else {
          const ally = this.remoteAllies.get(targetId);
          if (ally) ally.reviveProgress = progress;
        }
      },
      onReviveComplete: (_reviverId, targetId) => {
        if (targetId === this.localPlayerId) {
          this.player.reviveFromAlly(COOP_REVIVE_HP_RATIO, COOP_REVIVE_INVULN_SEC);
          this.localReviveProgress = 0;
          this.phase = this.extractionPoints.length > 0 ? 'extraction' : 'exploration';
          soundManager.playSyringe();
          this.showAnnouncement('味方の蘇生で復帰！（HP 35% / 無敵 1.5s）', 'extract', 3.2);
        } else {
          const ally = this.remoteAllies.get(targetId);
          if (ally) {
            ally.downed = false;
            ally.reviveProgress = 0;
            ally.aliveStatus = 'alive';
            ally.hp = Math.round(ally.maxHp * COOP_REVIVE_HP_RATIO);
          }
          if (this.revivingTargetId === targetId) {
            this.revivingTargetId = null;
            this.revivingProgress = 0;
          }
          soundManager.playSyringe();
        }
      },
      onPhaseSync: (phase, phaseTimerSec, extractionPoints) => {
        if (this.isCoopHost()) return;
        if (phase === 'extraction' && this.phase === 'exploration') {
          this.phase = 'extraction';
          this.extractionPoints = extractionPoints;
          soundManager.playExtractionAlert();
          this.showAnnouncement(
            '回収ポイント開放！回収円に 3.0秒 滞在で個別脱出可能',
            'extract',
            5.5
          );
        }
        if (phase === 'extraction' || phase === 'exploration') {
          this.phaseTimerSec = phaseTimerSec;
        }
      },
      onExtractComplete: (playerId) => {
        const ally = this.remoteAllies.get(playerId);
        if (ally) {
          ally.aliveStatus = 'extracted';
          ally.downed = false;
          this.showAnnouncement(`[${ally.label}] 個別脱出成功！`, 'extract', 3.0);
        }
        this.refreshSpectateTarget();
      },
      onPlayerKia: (playerId) => {
        const ally = this.remoteAllies.get(playerId);
        if (ally) {
          ally.aliveStatus = 'kia';
          this.showAnnouncement(`[${ally.label}] 戦線離脱（出血）`, 'warning', 3.0);
        }
        this.refreshSpectateTarget();
      },
      onRaidEnded: (_room, reason) => {
        if (this.phase === 'complete') return;
        if (this.localExtracted) {
          this.finalizeRaid('extracted');
        } else if (reason === 'squad_wipe') {
          if (this.pendingOutcome) {
            this.finalizeRaid(this.pendingOutcome);
          } else {
            this.startFultonOrKia();
          }
        }
      },
    });
  }

  private syncMembersFromRoom(members: CoopMemberInfo[]): void {
    for (const m of members) {
      if (m.id === this.localPlayerId) continue;
      const existing = this.remoteAllies.get(m.id);
      if (existing) {
        existing.label = m.label;
        existing.colorHex = m.colorHex;
        existing.connected = m.connected;
        existing.aliveStatus = m.aliveStatus;
      } else {
        this.remoteAllies.set(m.id, {
          id: m.id,
          label: m.label,
          colorHex: m.colorHex,
          pos: { x: this.map.playerSpawn.x, y: this.map.playerSpawn.y },
          targetPos: { x: this.map.playerSpawn.x, y: this.map.playerSpawn.y },
          aimAngle: -Math.PI / 2,
          hp: m.hp,
          maxHp: m.maxHp,
          firing: false,
          muzzleFlash: false,
          reloading: false,
          downed: m.aliveStatus === 'downed',
          bleedoutTimer: COOP_DOWNED_BLEEDOUT_SEC,
          reviveProgress: 0,
          aliveStatus: m.aliveStatus,
          pocketCap: 2,
          connected: m.connected,
        });
      }
    }
  }

  isCoop(): boolean {
    return this.coopClient !== null && Boolean(this.coopClient.getRoom());
  }

  isCoopHost(): boolean {
    return !this.coopClient || this.coopClient.isHost();
  }

  isSpectating(): boolean {
    return (this.localExtracted || this.localKia) && this.spectatingTargetId !== null;
  }

  getLivingRemoteAllies(): RemoteAllyState[] {
    const out: RemoteAllyState[] = [];
    for (const a of this.remoteAllies.values()) {
      if (a.connected && (a.aliveStatus === 'alive' || a.aliveStatus === 'downed')) {
        out.push(a);
      }
    }
    return out;
  }

  hasOtherLivingAlly(): boolean {
    for (const a of this.remoteAllies.values()) {
      if (a.connected && a.aliveStatus === 'alive' && !a.downed) {
        return true;
      }
    }
    return false;
  }

  private refreshSpectateTarget(): void {
    if (!this.localExtracted && !this.localKia) return;
    const candidates = this.getLivingRemoteAllies();
    if (candidates.length === 0) {
      this.spectatingTargetId = null;
      return;
    }
    if (!candidates.some((c) => c.id === this.spectatingTargetId)) {
      this.spectatingTargetId = candidates[0].id;
    }
  }

  cycleSpectateTarget(): void {
    const candidates = this.getLivingRemoteAllies();
    if (candidates.length === 0) {
      this.spectatingTargetId = null;
      return;
    }
    const idx = candidates.findIndex((c) => c.id === this.spectatingTargetId);
    this.spectatingTargetId = candidates[(idx + 1) % candidates.length].id;
    soundManager.playUiClick();
  }

  leaveSpectateToResult(): void {
    if (this.phase === 'complete') return;
    this.finalizeRaid(this.localExtracted ? 'extracted' : this.pendingOutcome ?? 'kia_fulton');
  }

  getCameraTargetPos(): Vec2 {
    if (this.isSpectating() && this.spectatingTargetId) {
      const target = this.remoteAllies.get(this.spectatingTargetId);
      if (target) return target.pos;
    }
    return this.player.state.pos;
  }

  destroy(): void {
    soundManager.stopAmbience();
    this.coopUnsub?.();
    this.coopUnsub = null;
    this.coopClient?.destroy();
  }

  private buildCoopZombieTargets(localExcluded: boolean): ZombieTargetCandidate[] {
    const out: ZombieTargetCandidate[] = [
      {
        id: this.localPlayerId,
        pos: this.player.state.pos,
        aimAngle: this.player.state.aimAngle,
        downed: localExcluded || this.player.state.downed || this.localExtracted || this.localKia,
      },
    ];
    for (const ally of this.remoteAllies.values()) {
      if (!ally.connected) continue;
      out.push({
        id: ally.id,
        pos: ally.pos,
        aimAngle: ally.aimAngle,
        downed: ally.downed || ally.aliveStatus !== 'alive',
      });
    }
    return out;
  }

  private handleLocalExtractionSuccess(): void {
    if (!this.isCoop() || !this.coopClient) {
      this.finalizeRaid('extracted');
      return;
    }
    this.localExtracted = true;
    this.pendingOutcome = 'extracted';
    this.coopClient.sendExtractComplete();
    if (this.hasOtherLivingAlly()) {
      this.refreshSpectateTarget();
      soundManager.playPickup('gold');
      this.showAnnouncement('個別脱出成功！生存味方を観戦中（帰還ボタンでリザルトへ）', 'extract', 5.0);
    } else {
      this.finalizeRaid('extracted');
    }
  }

  getNearestExtractionPoint(): ActiveExtractionPoint | null {
    if (this.extractionPoints.length === 0) return null;
    const p = this.player.state.pos;
    let best = this.extractionPoints[0];
    let bestDist = Math.hypot(best.x - p.x, best.y - p.y);
    for (let i = 1; i < this.extractionPoints.length; i++) {
      const ep = this.extractionPoints[i];
      const d = Math.hypot(ep.x - p.x, ep.y - p.y);
      if (d < bestDist) {
        best = ep;
        bestDist = d;
      }
    }
    return best;
  }

  private checkZoneDiscovery(initial = false): void {
    const p = this.player.state.pos;
    for (const z of this.map.zones) {
      if (pointInRect(p, z.rect)) {
        if (!this.discoveredZones.has(z.id)) {
          this.discoveredZones.add(z.id);
          if (!initial) {
            this.floatingTexts.push({
              text: `NEW AREA: ${z.name} [${this.discoveredZones.size}/${this.map.zones.length}]`,
              x: p.x,
              y: p.y - 44,
              color: '#7dd3fc',
              age: 0,
              maxAge: 2.3,
            });
          }
        }
        return;
      }
    }
  }

  setPausedForBag(paused: boolean): void {
    this.pausedForBag = paused;
  }

  showAnnouncement(
    text: string,
    tone: 'normal' | 'warning' | 'extract' | 'radio' = 'normal',
    duration = 4.0
  ): void {
    this.announcement = { text, tone, timer: duration };
  }

  getCurrentZoneName(): string {
    const p = this.player.state.pos;
    for (const z of this.map.zones) {
      if (pointInRect(p, z.rect)) return z.name;
    }
    return `${this.area.shortName} 封鎖区域`;
  }

  sendRadioPing(type: RadioPingType): void {
    if (this.isCoop() && this.coopClient) {
      this.coopClient.sendRadioPing(type, {
        x: this.player.state.pos.x,
        y: this.player.state.pos.y,
      });
      return;
    }
    const meta = RADIO_PING_META[type];
    soundManager.playRadioPing(type);
    this.pings.push({
      type,
      x: this.player.state.pos.x,
      y: this.player.state.pos.y,
      age: 0,
      maxAge: 4.5,
    });
    this.showAnnouncement(meta.text, 'radio', 3.4);
  }

  isTimeFrozen(): boolean {
    return this.buffs.isSelecting();
  }

  pickBuff(id: BuffId, autoPicked = false): void {
    const picked = this.buffs.pickBuff(id);
    if (!picked) return;
    soundManager.playUiClick();

    const ps = this.player.state;
    if (id === 'sub_ammo') {
      ps.subAmmo += 1;
    } else if (id === 'extended_drum') {
      ps.maxAmmo += 35;
      ps.ammo = ps.maxAmmo;
      ps.reloading = false;
      ps.reloadTimer = 0;
    } else if (id === 'kevlar_plate') {
      ps.maxHp += 25;
      this.player.heal(25);
    } else if (id === 'field_medic') {
      this.player.heal(45);
    } else if (id === 'bleedout_stabilizer') {
      this.player.heal(20);
    } else if (id === 'emergency_shield') {
      ps.shieldReady = true;
      ps.shieldCooldown = 0;
    }

    const prefix = autoPicked ? '時間切れ自動選択' : '強化取得';
    if (id === 'high_tier_detector') {
      const target = this.loot.getHighestTierUnbrokenCrate(ps.pos);
      this.detectedCrateId = target ? target.id : null;
      this.showAnnouncement(
        target
          ? `${prefix}：${picked.name}（高ティア箱をミニマップ表示）`
          : `${prefix}：周辺に未破壊の高ティア箱はありません`,
        'extract',
        4
      );
    } else {
      this.showAnnouncement(`${prefix}：${picked.name}（${picked.shortDesc}）`, 'normal', 3.2);
    }
  }

  triggerShockwaveRevive(): boolean {
    if (!this.player.state.downed || !this.buffs.hasShockwaveRevive()) return false;
    this.buffs.consumeShockwaveRevive();
    this.player.reviveWithShockwave(this.buffs);
    this.phase = this.extractionPoint ? 'extraction' : 'exploration';
    this.shakeAmount = 14;
    soundManager.playExplosion();
    this.explosions.push({
      x: this.player.state.pos.x,
      y: this.player.state.pos.y,
      radius: 230,
      age: 0,
      maxAge: 0.55,
      color: 0x38bdf8,
    });
    const killed = this.zombies.knockbackAll(this.player.state.pos, 260, 145, 28);
    for (const kz of killed) {
      this.handleZombieKilled(kz, false);
    }
    this.showAnnouncement('衝撃波復帰発動！周囲の脅威を排除！', 'extract', 3.2);
    return true;
  }

  // DEV panel helpers (for touch-only testing)
  devSkipToExtraction(): void {
    if (this.phase === 'exploration') {
      this.startExtractionPhase();
    } else if (this.extractionPoints.length > 0) {
      const nearest = this.getNearestExtractionPoint();
      if (nearest) {
        const ppm = this.map.raidConfig?.pixelsPerMeter ?? 26;
        const d = Math.round(
          Math.hypot(nearest.x - this.player.state.pos.x, nearest.y - this.player.state.pos.y) / ppm
        );
        this.showAnnouncement(
          `回収進行中：最寄り ${nearest.code}（${nearest.name} / 約${d}m）`,
          'extract',
          3.2
        );
      }
    }
  }

  devForceBuffOffer(): void {
    soundManager.playSyringe();
    const offered = this.buffs.triggerOffer(true);
    if (offered.length === 0) {
      this.showAnnouncement('すべての強化バフが最大レベルに到達しています', 'normal', 3);
      return;
    }
    this.showAnnouncement('強化トリガー発生：3択バフを選択してください', 'normal', 3);
  }

  devSpawnHighTierCrate(): void {
    const c = this.loot.spawnHighTierCrateNear(
      this.player.state.pos,
      this.player.state.aimAngle,
      this.map.width,
      this.map.height
    );
    this.detectedCrateId = c.id;
    soundManager.playUiClick();
    this.showAnnouncement('高ティア軍用箱を前方にスポーン（1発破壊で紫〜金出現）', 'normal', 3.2);
  }

  devForceDown(): void {
    if (this.phase === 'fulton_launch' || this.phase === 'complete') return;
    this.player.forceDown(this.buffs, this.isCoop() ? COOP_DOWNED_BLEEDOUT_SEC : undefined);
    this.phase = 'downed';
    this.showAnnouncement(
      this.isCoop()
        ? 'ダウン状態発生：45秒以内に味方の蘇生を待て！'
        : 'ダウン状態発生：出血カウントダウン開始',
      'warning',
      3.5
    );
  }

  devSpawnLungeTest(): void {
    if (this.phase === 'fulton_launch' || this.phase === 'complete') return;
    this.zombies.spawnLungeTestEnemies(
      this.player.state.pos,
      this.player.state.aimAngle,
      this.map
    );
    soundManager.playUiClick();
    this.showAnnouncement(
      '突進テスト：walker/runner/riot を 6m 周囲に出現（回避＆360°警告確認）',
      'warning',
      3.8
    );
  }

  devTriggerTrainPass(): void {
    const ev = this.trains.triggerNearest(this.player.state.pos);
    soundManager.playUiClick();
    if (!ev) {
      this.showAnnouncement('このエリアには高架路線がありません（吉祥寺駅等で有効）', 'normal', 3.0);
      return;
    }
    this.showAnnouncement(
      `電車通過テスト：${ev.corridor.label}（4.5秒・60m以内 銃声探知50%減衰）`,
      'radio',
      3.8
    );
  }

  private getScavengerChance(): number {
    return this.buffs.hasScavengerLuck() ? 0.35 : 0;
  }

  private addDecal(
    kind: GroundDecalKind,
    x: number,
    y: number,
    rot: number,
    scale: number,
    color: number,
    alpha = 0.85
  ): void {
    this.decals.push({ kind, x, y, rot, scale, color, alpha });
    if (this.decals.length > MAX_DECALS) {
      this.decals.splice(0, this.decals.length - MAX_DECALS);
    }
  }

  private spawnSmoke(
    x: number,
    y: number,
    count: number,
    color = 0x94a3b8,
    baseRadius = 6,
    speed = 28,
    maxAge = 0.9,
    alpha = 0.28
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.95);
      this.smokePuffs.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: baseRadius * (0.75 + Math.random() * 0.55),
        growRate: baseRadius * 2.1,
        color,
        alpha,
        age: 0,
        maxAge: maxAge * (0.75 + Math.random() * 0.5),
      });
    }
    if (this.smokePuffs.length > MAX_SMOKE) {
      this.smokePuffs.splice(0, this.smokePuffs.length - MAX_SMOKE);
    }
  }

  private dropSpentMag(): void {
    const p = this.player.state;
    const dropAngle = p.aimAngle + Math.PI * 0.65 + (Math.random() - 0.5) * 0.5;
    this.addDecal(
      'spent_mag',
      p.pos.x + Math.cos(dropAngle) * 14,
      p.pos.y + Math.sin(dropAngle) * 14,
      Math.random() * Math.PI,
      1,
      0x475569,
      0.92
    );
  }

  private handleZombieKilled(z: ZombieEntity, allowShrapnel: boolean): void {
    const st = ZOMBIE_STATS[z.type];
    const scale = z.radius / 12;
    this.addDecal('corpse', z.pos.x, z.pos.y, z.facing, scale, st.color, 0.88);
    this.addDecal(
      'blood',
      z.pos.x + Math.cos(z.facing + Math.PI) * 6,
      z.pos.y + Math.sin(z.facing + Math.PI) * 6,
      Math.random() * Math.PI * 2,
      scale * (0.95 + Math.random() * 0.35),
      0x6b121c,
      0.86
    );
    if (z.type === 'elite') {
      this.loot.spawnEliteDrop(z.pos.x, z.pos.y);
      this.showAnnouncement('エリート変異体撃破！高ティア未鑑定品ドロップ！', 'extract', 3.5);
    }
    if (this.buffs.hasVampiric() && !this.player.state.downed) {
      this.player.heal(3);
    }
    if (allowShrapnel && this.buffs.hasShrapnelKill()) {
      this.spawnSparks(z.pos.x, z.pos.y, 0xfbbf24, 8);
      this.spawnSmoke(z.pos.x, z.pos.y, 4, 0x334155, 8, 42, 0.85, 0.34);
      this.explosions.push({
        x: z.pos.x,
        y: z.pos.y,
        radius: 64,
        age: 0,
        maxAge: 0.25,
        color: 0xf59e0b,
      });
      for (let zi = this.zombies.zombies.length - 1; zi >= 0; zi--) {
        const other = this.zombies.zombies[zi];
        if (!other) continue;
        const dist = Math.hypot(other.pos.x - z.pos.x, other.pos.y - z.pos.y);
        if (dist <= 80 + other.radius) {
          const res = this.zombies.damageZombie(other, 26, z.pos, true, true);
          if (res.killed) {
            this.handleZombieKilled(other, false);
          }
        }
      }
    }
  }

  private detonateMicroExplosion(x: number, y: number): void {
    const blastR = 75;
    const blastDmg = 32;
    soundManager.playExplosion();
    this.shakeAmount = Math.max(this.shakeAmount, 4.5);
    this.explosions.push({
      x,
      y,
      radius: blastR,
      age: 0,
      maxAge: 0.3,
      color: 0xfb923c,
    });
    this.addDecal('scorch', x, y, Math.random() * Math.PI * 2, 0.85, 0x05070a, 0.86);
    this.spawnSmoke(x, y, 5, 0x334155, 9, 44, 1.05, 0.34);
    this.spawnSparks(x, y, 0xfde047, 10);

    const scav = this.getScavengerChance();
    for (const c of this.loot.crates) {
      if (!c.broken && Math.hypot(c.x - x, c.y - y) <= blastR) {
        this.loot.breakCrate(c, scav);
        this.addDecal(
          'debris',
          c.x,
          c.y,
          Math.random() * Math.PI * 2,
          c.kind === 'military' ? 1.15 : 1,
          c.kind === 'military' ? 0x385747 : 0x9a6b3e,
          0.9
        );
        soundManager.playCrateBreak();
      }
    }

    for (let zi = this.zombies.zombies.length - 1; zi >= 0; zi--) {
      const z = this.zombies.zombies[zi];
      if (!z) continue;
      const dist = Math.hypot(z.pos.x - x, z.pos.y - y);
      if (dist <= blastR + z.radius) {
        const res = this.zombies.damageZombie(z, blastDmg, { x, y }, true, true);
        if (res.killed) {
          this.handleZombieKilled(z, false);
        }
      }
    }
  }

  private startExtractionPhase(): void {
    const rc = this.map.raidConfig;
    this.phase = 'extraction';
    this.phaseTimerSec = rc?.extractionDurationSec ?? EXTRACTION_DURATION_SEC;

    const p = this.player.state.pos;
    const all = this.map.extractionCandidates.map((c, idx) => ({
      x: c.x,
      y: c.y,
      name: c.name ?? `回収地点 ${idx + 1}`,
      dist: Math.hypot(c.x - p.x, c.y - p.y),
      angle: Math.atan2(c.y - p.y, c.x - p.x),
    }));

    const desired = Math.min(ACTIVE_EXTRACTION_COUNT, all.length);
    const minDist = rc?.minExtractionDist ?? 1500;
    const midMin = minDist + 100;
    const midMax = rc?.midExtractionMaxDist ?? 4500;
    const eligible = all.filter((c) => c.dist >= minDist);
    const pool =
      eligible.length >= desired
        ? [...eligible]
        : [...all].sort((a, b) => b.dist - a.dist);

    const chosen: typeof pool = [];

    if (pool.length > 0) {
      // 1st point: prefer a reachable close-mid range route so player always has tactical choice
      const midRange = pool
        .filter((c) => c.dist >= midMin && c.dist <= midMax)
        .sort((a, b) => a.dist - b.dist);
      const first = midRange[0] ?? [...pool].sort((a, b) => a.dist - b.dist)[0];
      chosen.push(first);
      const idx = pool.indexOf(first);
      if (idx >= 0) pool.splice(idx, 1);
    }

    // 2nd & 3rd points: maximize spatial distance + angular separation from already chosen points
    while (chosen.length < desired && pool.length > 0) {
      let bestIdx = 0;
      let bestScore = -1;
      for (let i = 0; i < pool.length; i++) {
        const cand = pool[i];
        let minDist = Infinity;
        let minAng = Math.PI;
        for (const ch of chosen) {
          const d = Math.hypot(cand.x - ch.x, cand.y - ch.y);
          if (d < minDist) minDist = d;
          let diff = Math.abs(cand.angle - ch.angle);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < minAng) minAng = diff;
        }
        const score = minDist + minAng * 950;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      chosen.push(pool.splice(bestIdx, 1)[0]);
    }

    chosen.sort((a, b) => a.dist - b.dist);
    const letters = ['A', 'B', 'C', 'D', 'E'];
    this.extractionPoints = chosen.map((c, i) => {
      const id = letters[i] ?? String(i + 1);
      return {
        id,
        code: `EX-${id}`,
        name: c.name,
        x: c.x,
        y: c.y,
      };
    });

    this.zombies.triggerExtractionAlert(p, this.map);
    soundManager.playExtractionAlert();
    if (this.isCoop() && this.isCoopHost() && this.coopClient) {
      this.coopClient.sendPhaseSync(this.phase, this.phaseTimerSec, this.extractionPoints);
    }
    this.showAnnouncement(
      this.isCoop()
        ? '回収ポイント開放！回収円に 3.0秒 滞在で味方を待たずに個別脱出可能'
        : '回収ポイントが3箇所（EX-A / EX-B / EX-C）開放！120秒以内にいずれかの回収円へ到達せよ',
      'extract',
      6.5
    );
  }

  private startFultonOrKia(): void {
    this.phase = 'fulton_launch';
    this.fultonTimer = 0;
    this.fultonLaunchOrigin = { ...this.player.state.pos };
    soundManager.playFultonLaunch();
    this.shakeAmount = 8;
    const pocketCount = this.loot.safetyPocket.length;
    this.showAnnouncement(
      pocketCount > 0
        ? `フルトン緊急射出シークエンス起動：安全ポケット内 ${pocketCount}個を回収！`
        : '死亡確定：安全ポケット内に保護アイテムはありません',
      'warning',
      3.5
    );
  }

  private finalizeRaid(outcome: RaidOutcome): void {
    this.phase = 'complete';
    const isExtract = outcome === 'extracted';

    const recoveredItems = isExtract
      ? [
          ...this.loot.safetyPocket.map((i) => appraiseLoot(i, false)),
          ...this.loot.bag.map((i) => appraiseLoot(i, false)),
        ]
      : this.loot.safetyPocket.map((i) => appraiseLoot(i, true));

    const totalValueYen = recoveredItems.reduce((sum, item) => sum + item.valueYen, 0);

    const summary: RaidResultSummary = {
      areaId: this.area.id,
      areaName: this.area.name,
      outcome,
      durationSec: Math.round(this.elapsedSec),
      killsByType: { ...this.zombies.killsByType },
      totalKills: this.zombies.getTotalKills(),
      cratesBroken: this.loot.cratesBroken,
      recoveredItems,
      lostBagCount: isExtract ? 0 : this.loot.bag.length,
      equipmentLost: !isExtract,
      totalValueYen,
    };

    this.onComplete?.(summary);
  }

  update(dt: number, input: InputSnapshot): void {
    if (this.phase === 'complete') return;

    // Completely freeze game time & entities while the 5-second centered upgrade modal is open
    if (this.buffs.isSelecting()) {
      const autoId = this.buffs.tickSelection(dt);
      if (autoId) {
        this.pickBuff(autoId, true);
      }
      return;
    }

    if (this.announcement) {
      this.announcement.timer -= dt;
      if (this.announcement.timer <= 0) this.announcement = null;
    }
    if (this.bagFullCooldown > 0) this.bagFullCooldown -= dt;
    if (this.windupSfxCooldown > 0) this.windupSfxCooldown -= dt;
    if (this.swipeSfxCooldown > 0) this.swipeSfxCooldown -= dt;
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 28);

    // Crisp 35ms hitstop freeze on player slash impact
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    // Fulton launch dramatic sequence
    if (this.phase === 'fulton_launch') {
      this.fultonTimer += dt;
      this.updateEffects(dt);
      if (this.fultonTimer >= FULTON_LAUNCH_DURATION_SEC) {
        this.finalizeRaid('kia_fulton');
      }
      return;
    }

    this.elapsedSec += dt;

    // Phase timers
    // Smoothly interpolate remote allies in co-op
    if (this.isCoop()) {
      for (const ally of this.remoteAllies.values()) {
        if (!ally.connected) continue;
        const dx = ally.targetPos.x - ally.pos.x;
        const dy = ally.targetPos.y - ally.pos.y;
        const d = Math.hypot(dx, dy);
        if (d > 160) {
          ally.pos.x = ally.targetPos.x;
          ally.pos.y = ally.targetPos.y;
        } else {
          const lerp = Math.min(1, dt * 14);
          ally.pos.x += dx * lerp;
          ally.pos.y += dy * lerp;
        }
      }
    }

    // If local player already extracted or bled out in co-op, remain in spectate mode
    if (this.isCoop() && (this.localExtracted || this.localKia)) {
      this.refreshSpectateTarget();
      this.updateBullets(dt);
      this.updateGrenades(dt);
      this.updateEffects(dt);
      const specPos = this.getCameraTargetPos();
      const sLerp = 1 - Math.exp(-8.5 * dt);
      this.cameraPos.x += (specPos.x - this.cameraPos.x) * sLerp;
      this.cameraPos.y += (specPos.y - this.cameraPos.y) * sLerp;
      if (this.isCoopHost()) {
        const hostTargets = this.buildCoopZombieTargets(true);
        const zEv = this.zombies.update(
          dt,
          this.player.state.pos,
          this.player.state.aimAngle,
          0.6,
          0,
          true,
          this.phase === 'extraction',
          this.map,
          this.buffs.getShriekerExposureThreshold(),
          hostTargets,
          this.localPlayerId
        );
        this.zombieSyncTimer += dt;
        if (zEv.lungeStateChanged || this.zombieSyncTimer >= 1 / ZOMBIE_SYNC_HZ) {
          this.zombieSyncTimer = 0;
          const centers = hostTargets.filter((t) => !t.downed).map((t) => t.pos);
          this.coopClient?.sendZombieSnapshots(this.zombies.exportSyncSnapshots(centers));
        }
      } else {
        this.zombies.updateClientGuest(dt, this.player.state.pos, true, this.localPlayerId);
      }
      return;
    }

    // Phase timers
    if (this.phase === 'exploration') {
      this.phaseTimerSec -= dt;
      if (this.phaseTimerSec <= 0) {
        if (!this.isCoop() || this.isCoopHost()) {
          this.startExtractionPhase();
        }
      }
    } else if (this.phase === 'extraction') {
      this.phaseTimerSec -= dt;
      if (this.phaseTimerSec <= 0) {
        const inside = this.extractionPoints.some(
          (ep) =>
            Math.hypot(
              this.player.state.pos.x - ep.x,
              this.player.state.pos.y - ep.y
            ) <= this.extractionRadius
        );
        if (inside && !this.player.state.downed) {
          this.handleLocalExtractionSuccess();
        } else {
          this.startFultonOrKia();
        }
        return;
      }
    }

    const moveX = this.pausedForBag ? 0 : input.moveX;
    const moveY = this.pausedForBag ? 0 : input.moveY;
    this.lastInputFiring = !this.pausedForBag && !this.player.state.downed && input.firing;
    const moveRes = this.player.updateMovementAndAim(
      dt,
      moveX,
      moveY,
      this.pausedForBag ? null : input.aimDir,
      this.pausedForBag ? null : input.aimWorldTarget,
      this.map,
      this.buffs
    );
    this.checkZoneDiscovery(false);

    // Tactical reload completion shockwave burst
    if (moveRes.reloadCompleted && this.buffs.hasReloadBurst() && !this.player.state.downed) {
      soundManager.playExplosion();
      this.shakeAmount = Math.max(this.shakeAmount, 7);
      this.explosions.push({
        x: this.player.state.pos.x,
        y: this.player.state.pos.y,
        radius: 145,
        age: 0,
        maxAge: 0.4,
        color: 0x38bdf8,
      });
      const killed = this.zombies.knockbackAll(this.player.state.pos, 145, 115, 22);
      for (const kz of killed) {
        this.handleZombieKilled(kz, false);
      }
    }

    // Downed bleedout handling
    if (this.player.state.downed) {
      if (this.phase !== 'downed') this.phase = 'downed';
      this.extractHoldSec = 0;
      if (this.revivingTargetId) {
        this.coopClient?.sendReviveTick(this.revivingTargetId, 0);
        this.revivingTargetId = null;
        this.revivingProgress = 0;
      }
      // Auto-trigger shockwave revive right before bleedout ends if player didn't tap manually
      if (this.player.state.bleedoutTimer <= 0.7 && this.buffs.hasShockwaveRevive()) {
        this.triggerShockwaveRevive();
      } else if (this.player.state.bleedoutTimer <= 0) {
        if (this.isCoop() && this.hasOtherLivingAlly()) {
          this.localKia = true;
          this.pendingOutcome = 'kia_fulton';
          this.coopClient?.sendPlayerKia();
          this.refreshSpectateTarget();
          this.showAnnouncement('出血タイムアウト — 生存味方を観戦中', 'warning', 4.0);
          return;
        }
        this.startFultonOrKia();
        return;
      }
    } else {
      // Combat controls (blocked while Bag Modal is open)
      if (!this.pausedForBag) {
        if (input.reloadQueued && this.player.startReload(this.buffs)) {
          soundManager.playReload();
          this.dropSpentMag();
          this.floatingTexts.push({
            text: 'RELOAD...',
            x: this.player.state.pos.x,
            y: this.player.state.pos.y - 26,
            color: '#fde68a',
            age: 0,
            maxAge: 0.9,
          });
        }
        if (input.firing) {
          const res = this.player.tryFireBullet(this.buffs);
          if (res.fired) {
            soundManager.playGunshot(this.buffs.isTwinBarrel());
            this.shakeAmount = Math.max(this.shakeAmount, 2.2);
            this.zombies.notifyNoise(
              this.player.state.pos.x,
              this.player.state.pos.y,
              520 *
                this.buffs.getGunshotNoiseMultiplier() *
                this.trains.getNoiseMultiplier(this.player.state.pos)
            );
            const hasInc = this.buffs.hasIncendiary();
            const hasCryo = this.buffs.hasCryo();
            const hasAp = this.buffs.hasArmorPiercing();
            const muzzlePos = this.player.getMuzzleWorldPos();
            this.spawnSmoke(muzzlePos.x, muzzlePos.y, 1, 0xcbd5e1, 4.2, 22, 0.42, 0.16);
            if (this.isCoop() && this.coopClient && res.spawnBullets[0]) {
              const b0 = res.spawnBullets[0];
              const spd = Math.hypot(b0.vx, b0.vy) || 1;
              const to = {
                x: b0.x + (b0.vx / spd) * 420,
                y: b0.y + (b0.vy / spd) * 420,
              };
              this.coopClient.sendShot({
                from: { x: muzzlePos.x, y: muzzlePos.y },
                to,
                color: hasInc ? 0xfb923c : hasCryo ? 0x38bdf8 : 0xfef08a,
              });
            }
            for (const b of res.spawnBullets) {
              const tracerKind: TracerKind = b.isExplosiveMicro
                ? 'explosive'
                : hasInc
                  ? 'incendiary'
                  : hasCryo
                    ? 'cryo'
                    : hasAp
                      ? 'ap'
                      : b.bouncesLeft > 0
                        ? 'ricochet'
                        : 'normal';
              const rangeMult = this.map.raidConfig?.bulletRangeMultiplier ?? 1;
              this.bullets.push({
                x: b.x,
                y: b.y,
                prevX: b.x,
                prevY: b.y,
                vx: b.vx,
                vy: b.vy,
                damage: b.damage,
                distTraveled: 0,
                maxDist: Math.round(b.maxDist * rangeMult),
                pierceLeft: b.pierce,
                bouncesLeft: b.bouncesLeft,
                isExplosiveMicro: b.isExplosiveMicro,
                tracerKind,
                hitIds: new Set(),
              });
            }
            // Eject brass shell casing
            const ejectAngle = this.player.state.aimAngle + Math.PI / 2 + (Math.random() - 0.5) * 0.6;
            const ejSpeed = 65 + Math.random() * 55;
            this.casings.push({
              x: this.player.state.pos.x + Math.cos(this.player.state.aimAngle) * 8,
              y: this.player.state.pos.y + Math.sin(this.player.state.aimAngle) * 8,
              vx: Math.cos(ejectAngle) * ejSpeed,
              vy: Math.sin(ejectAngle) * ejSpeed,
              rot: Math.random() * Math.PI,
              vrot: (Math.random() - 0.5) * 14,
              age: 0,
              maxAge: 2.2,
            });
          }
          if (res.startedAutoReload) {
            soundManager.playReload();
            this.dropSpentMag();
          }
        }
        if (input.fireSubQueued && this.player.tryFireSubWeapon()) {
          soundManager.playGrenadeLaunch();
          const m = this.player.getMuzzleWorldPos();
          const g = {
            x: m.x,
            y: m.y,
            vx: Math.cos(this.player.state.aimAngle) * GRENADE_SPEED,
            vy: Math.sin(this.player.state.aimAngle) * GRENADE_SPEED,
            fuse: GRENADE_FUSE_SEC,
          };
          this.grenades.push(g);
          if (this.isCoop() && this.coopClient) {
            this.coopClient.sendGrenade(g);
          }
          this.zombies.notifyNoise(m.x, m.y, 700 * this.trains.getNoiseMultiplier(m));
          this.shakeAmount = Math.max(this.shakeAmount, 4.5);
        }
      }

      // Co-op proximity revive (within 2.2m / 31px for 3.0s -> HP 35% + 1.5s invuln)
      if (this.isCoop() && this.coopClient) {
        let candidate: RemoteAllyState | null = null;
        let bestDist = COOP_REVIVE_RADIUS;
        for (const ally of this.remoteAllies.values()) {
          if (!ally.connected || !ally.downed || ally.aliveStatus !== 'downed') continue;
          const d = Math.hypot(
            ally.pos.x - this.player.state.pos.x,
            ally.pos.y - this.player.state.pos.y
          );
          if (d <= bestDist) {
            bestDist = d;
            candidate = ally;
          }
        }
        if (candidate) {
          if (this.revivingTargetId !== candidate.id) {
            this.revivingTargetId = candidate.id;
            this.revivingProgress = 0;
          }
          this.revivingProgress = Math.min(
            1,
            this.revivingProgress + dt / COOP_REVIVE_DURATION_SEC
          );
          candidate.reviveProgress = this.revivingProgress;
          this.reviveTickTimer += dt;
          if (this.reviveTickTimer >= 0.12) {
            this.reviveTickTimer = 0;
            this.coopClient.sendReviveTick(candidate.id, this.revivingProgress);
          }
          if (this.revivingProgress >= 1) {
            const doneId = candidate.id;
            this.revivingTargetId = null;
            this.revivingProgress = 0;
            this.coopClient.sendReviveComplete(doneId);
          }
        } else if (this.revivingTargetId) {
          this.coopClient.sendReviveTick(this.revivingTargetId, 0);
          this.revivingTargetId = null;
          this.revivingProgress = 0;
        }
      }

      // Extraction check: instant in SOLO, 3.0s individual hold in CO-OP
      if (this.extractionPoints.length > 0) {
        const reached = this.extractionPoints.some(
          (ep) =>
            Math.hypot(
              this.player.state.pos.x - ep.x,
              this.player.state.pos.y - ep.y
            ) <=
            this.extractionRadius - 12
        );
        if (reached) {
          if (this.isCoop()) {
            this.extractHoldSec = Math.min(INDIVIDUAL_EXTRACT_HOLD_SEC, this.extractHoldSec + dt);
            if (this.extractHoldSec >= INDIVIDUAL_EXTRACT_HOLD_SEC) {
              this.handleLocalExtractionSuccess();
              return;
            }
          } else {
            this.finalizeRaid('extracted');
            return;
          }
        } else {
          this.extractHoldSec = Math.max(0, this.extractHoldSec - dt * 1.5);
        }
      }
    }

    // Laser sight endpoint raycast
    const muzzle = this.player.getMuzzleWorldPos();
    const laserDir = {
      x: Math.cos(this.player.state.aimAngle),
      y: Math.sin(this.player.state.aimAngle),
    };
    const laserMax = 600 * (this.map.raidConfig?.bulletRangeMultiplier ?? 1);
    const laserHit = castSingleRay(muzzle, laserDir, laserMax, this.map.obstacles);
    this.laserHitPoint = { x: laserHit.x, y: laserHit.y };

    // Update bullets
    this.updateBullets(dt);

    // Update grenades
    this.updateGrenades(dt);

    // Update zombies (host-authoritative in co-op; guests mirror exact lunge state snapshots)
    const effectiveLightHalfAngle = Math.min(
      1.28,
      this.player.state.lightHalfAngle * this.buffs.getLightAngleMultiplier()
    );
    const effectiveLightRange = this.player.state.lightRange * this.buffs.getLightRangeMultiplier();
    const zEvents =
      this.isCoop() && !this.isCoopHost()
        ? this.zombies.updateClientGuest(
            dt,
            this.player.state.pos,
            this.player.state.downed,
            this.localPlayerId
          )
        : this.zombies.update(
            dt,
            this.player.state.pos,
            this.player.state.aimAngle,
            effectiveLightHalfAngle,
            effectiveLightRange,
            this.player.state.downed,
            this.phase === 'extraction',
            this.map,
            this.buffs.getShriekerExposureThreshold(),
            this.isCoop() ? this.buildCoopZombieTargets(false) : undefined,
            this.localPlayerId,
            this.trains.getNoiseMultiplier(this.player.state.pos)
          );

    // Broadcast co-op snapshots (player 18Hz, host zombies 10Hz + immediate on lunge transitions)
    if (this.isCoop() && this.coopClient) {
      this.playerSyncTimer += dt;
      if (this.playerSyncTimer >= 1 / PLAYER_SYNC_HZ) {
        this.playerSyncTimer = 0;
        const ps = this.player.state;
        this.coopClient.sendPlayerState({
          id: this.localPlayerId,
          pos: { x: Math.round(ps.pos.x * 10) / 10, y: Math.round(ps.pos.y * 10) / 10 },
          aimAngle: Math.round(ps.aimAngle * 1000) / 1000,
          hp: ps.hp,
          maxHp: ps.maxHp,
          firing: this.lastInputFiring,
          muzzleFlash: ps.muzzleFlashTimer > 0,
          reloading: ps.reloading,
          downed: ps.downed,
          bleedoutTimer: ps.bleedoutTimer,
          reviveProgress: this.localReviveProgress,
          aliveStatus: ps.downed ? 'downed' : 'alive',
          pocketCap: this.loot.safetyPocketCapacity,
        });
      }
      if (this.isCoopHost()) {
        this.zombieSyncTimer += dt;
        if (zEvents.lungeStateChanged || this.zombieSyncTimer >= 1 / ZOMBIE_SYNC_HZ) {
          this.zombieSyncTimer = 0;
          const centers = this.buildCoopZombieTargets(false)
            .filter((t) => !t.downed)
            .map((t) => t.pos);
          this.coopClient.sendZombieSnapshots(this.zombies.exportSyncSnapshots(centers));
        }
        this.phaseSyncTimer += dt;
        if (this.phaseSyncTimer >= 0.5) {
          this.phaseSyncTimer = 0;
          this.coopClient.sendPhaseSync(this.phase, this.phaseTimerSec, this.extractionPoints);
        }
      }
    }

    if (zEvents.killedByBurn > 0 && this.buffs.hasVampiric() && !this.player.state.downed) {
      this.player.heal(zEvents.killedByBurn * 3);
    }
    for (const kp of zEvents.killedPositions) {
      const st = ZOMBIE_STATS[kp.type];
      this.addDecal('corpse', kp.x, kp.y, kp.facing, st.radius / 12, st.color, 0.86);
      this.addDecal('scorch', kp.x, kp.y, kp.facing, 0.48, 0x05070a, 0.52);
    }
    for (const ePos of zEvents.killedElites) {
      this.loot.spawnEliteDrop(ePos.x, ePos.y);
      this.showAnnouncement('エリート変異体撃破！高ティア未鑑定品ドロップ！', 'extract', 3.5);
    }
    if (zEvents.lungeWindups.length > 0 && this.windupSfxCooldown <= 0) {
      soundManager.playLungeWindup(zEvents.lungeWindups[0].type);
      this.windupSfxCooldown = 0.18;
    }
    if (zEvents.lungeStarts.length > 0 && this.swipeSfxCooldown <= 0) {
      soundManager.playLungeSwipe();
      this.swipeSfxCooldown = 0.12;
    }
    for (const hit of zEvents.playerHits) {
      const dmgRes = this.player.applyDamage(
        hit.damage,
        this.buffs,
        this.isCoop() ? COOP_DOWNED_BLEEDOUT_SEC : undefined
      );
      if (dmgRes.ignoredInvuln) continue;
      if (dmgRes.shieldBlocked) {
        soundManager.playRiotRicochet();
        if (hit.knockback > 0) {
          this.player.applyKnockback(hit.dir, hit.knockback * 0.45, this.map);
        }
        this.floatingTexts.push({
          text: '装甲ガード!',
          x: this.player.state.pos.x,
          y: this.player.state.pos.y - 30,
          color: '#7dd3fc',
          age: 0,
          maxAge: 0.9,
        });
      } else {
        if (hit.knockback > 0) {
          this.player.applyKnockback(hit.dir, hit.knockback, this.map);
        }
        const heavy = hit.attackerType === 'riot' || hit.attackerType === 'elite';
        this.shakeAmount = Math.max(this.shakeAmount, heavy ? 7 : 4.5);
        this.hitStopTimer = 0.035;
        this.slashEffects.push({
          angle: Math.atan2(hit.dir.y, hit.dir.x),
          age: 0,
          maxAge: 0.22,
          heavy,
        });
        if (this.slashEffects.length > 6) {
          this.slashEffects.splice(0, this.slashEffects.length - 6);
        }
        this.damageVignetteTimer = 0.28;
        this.damageVignetteAngle = Math.atan2(-hit.dir.y, -hit.dir.x);
        soundManager.playPlayerHitSlash();
        if (dmgRes.downed) {
          this.phase = 'downed';
          this.showAnnouncement(
            this.isCoop()
              ? 'HP 0 — ダウン状態！45秒以内に味方の蘇生を待て！'
              : 'HP 0 — ダウン状態！出血カウントダウン開始',
            'warning',
            4
          );
        }
      }
    }
    for (const sPos of zEvents.shriekerScreamed) {
      soundManager.playShriekerScream();
      this.floatingTexts.push({
        text: '絶叫！増援接近！',
        x: sPos.x,
        y: sPos.y - 26,
        color: '#facc15',
        age: 0,
        maxAge: 1.5,
      });
    }

    // Update loot auto-pickup
    const lootEv = this.loot.update(
      dt,
      this.player.state.pos,
      this.player.state.hp,
      this.player.state.maxHp,
      this.player.state.downed,
      this.buffs.getMagnetMultiplier(),
      this.buffs.getHealMultiplier()
    );
    for (const item of lootEv.pickedLoot) {
      soundManager.playPickup(item.tier);
      const meta = TIER_META[item.tier];
      this.floatingTexts.push({
        text: item.inSafetyPocket
          ? `安全格納 [${meta.shortLabel}]`
          : `未鑑定 [${meta.shortLabel}]`,
        x: this.player.state.pos.x,
        y: this.player.state.pos.y - 28,
        color: meta.css,
        age: 0,
        maxAge: 1.35,
      });
    }
    if (lootEv.healedAmount > 0) {
      this.player.heal(lootEv.healedAmount);
      soundManager.playHeal();
      this.floatingTexts.push({
        text: `+${Math.round(lootEv.healedAmount)} HP`,
        x: this.player.state.pos.x,
        y: this.player.state.pos.y - 42,
        color: '#34d399',
        age: 0,
        maxAge: 1.2,
      });
    }
    if (lootEv.pickedSyringe) {
      soundManager.playSyringe();
      const offered = this.buffs.triggerOffer(false);
      if (offered.length > 0) {
        this.showAnnouncement('強化シリンジ回収：3択バフが出現！', 'normal', 3.2);
      } else {
        this.showAnnouncement('全強化バフ上限到達（シリンジ無効）', 'normal', 2.4);
      }
    }
    if (lootEv.bagFullWarning && this.bagFullCooldown <= 0) {
      this.bagFullCooldown = 2.0;
      this.showAnnouncement('バッグ満杯（20枠）。バッグ画面でドロップ整理可能', 'warning', 2.2);
    }

    // Keep detector pointing to an unbroken crate
    if (this.detectedCrateId) {
      const target = this.loot.crates.find((c) => c.id === this.detectedCrateId && !c.broken);
      if (!target) {
        this.detectedCrateId = this.buffs.hasHighTierDetector()
          ? (this.loot.getHighestTierUnbrokenCrate(this.player.state.pos)?.id ?? null)
          : null;
      }
    }

    this.updateEffects(dt);

    // Smooth camera chase with slight look-ahead along aim direction
    const lookAhead = 68;
    const targetCamX = this.player.state.pos.x + Math.cos(this.player.state.aimAngle) * lookAhead;
    const targetCamY = this.player.state.pos.y + Math.sin(this.player.state.aimAngle) * lookAhead;
    const lerp = 1 - Math.exp(-7.5 * dt);
    this.cameraPos.x += (targetCamX - this.cameraPos.x) * lerp;
    this.cameraPos.y += (targetCamY - this.cameraPos.y) * lerp;
  }

  private updateBullets(dt: number): void {
    const scav = this.getScavengerChance();
    const critChance = this.buffs.getCritChance();
    const hasAp = this.buffs.hasArmorPiercing();
    const heavyMult = this.buffs.getHeavyDamageMultiplier();
    const hasIncendiary = this.buffs.hasIncendiary();
    const hasCryo = this.buffs.hasCryo();

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      const stepX = b.vx * dt;
      const stepY = b.vy * dt;
      b.x += stepX;
      b.y += stepY;
      b.distTraveled += Math.hypot(stepX, stepY);

      if (b.distTraveled >= b.maxDist) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Hit map obstacle (bullets fly over water; ricochet reflection across polygon or rect normal!)
      let hitWall = false;
      for (const o of this.map.obstacles) {
        if (o.kind === 'water') continue;
        if (pointInObstacle({ x: b.x, y: b.y }, o)) {
          this.spawnSparks(b.x, b.y, b.bouncesLeft > 0 ? 0x38bdf8 : 0xfbbf24, 4);
          this.spawnSmoke(b.x, b.y, 1, 0x94a3b8, 3.8, 18, 0.35, 0.16);
          if (b.bouncesLeft > 0) {
            b.bouncesLeft -= 1;
            if (o.poly && o.poly.length >= 6) {
              const n = closestObstacleNormal({ x: b.prevX, y: b.prevY }, o);
              const dot = b.vx * n.x + b.vy * n.y;
              b.vx -= 2 * dot * n.x;
              b.vy -= 2 * dot * n.y;
            } else {
              const prevInX = b.prevX >= o.x && b.prevX <= o.x + o.w;
              const prevInY = b.prevY >= o.y && b.prevY <= o.y + o.h;
              if (prevInX && !prevInY) {
                b.vy = -b.vy;
              } else if (prevInY && !prevInX) {
                b.vx = -b.vx;
              } else {
                b.vx = -b.vx;
                b.vy = -b.vy;
              }
            }
            b.x = b.prevX;
            b.y = b.prevY;
            b.hitIds.clear();
          } else {
            hitWall = true;
            if (b.isExplosiveMicro) {
              b.isExplosiveMicro = false;
              this.detonateMicroExplosion(b.x, b.y);
            }
          }
          break;
        }
      }
      if (hitWall) {
        this.bullets.splice(i, 1);
        continue;
      }

      // 1-bullet crate destruction!
      let brokeCrate = false;
      for (const c of this.loot.crates) {
        if (c.broken) continue;
        if (Math.hypot(b.x - c.x, b.y - c.y) <= c.size * 0.68) {
          this.loot.breakCrate(c, scav);
          if (this.isCoop() && this.coopClient) {
            this.coopClient.sendCrateBreak(c.id);
          }
          soundManager.playCrateBreak();
          this.addDecal(
            'debris',
            c.x,
            c.y,
            Math.random() * Math.PI * 2,
            c.kind === 'military' ? 1.15 : 1,
            c.kind === 'military' ? 0x385747 : 0x9a6b3e,
            0.9
          );
          this.spawnSmoke(c.x, c.y, 2, c.kind === 'syringe' ? 0x7dd3fc : 0xd6d3d1, 5.5, 24, 0.55, 0.22);
          this.spawnSparks(c.x, c.y, c.kind === 'military' ? 0x60a5fa : 0xd97706, 9);
          brokeCrate = true;
          break;
        }
      }
      if (brokeCrate && b.pierceLeft <= 0) {
        if (b.isExplosiveMicro) {
          b.isExplosiveMicro = false;
          this.detonateMicroExplosion(b.x, b.y);
        }
        this.bullets.splice(i, 1);
        continue;
      }

      // Hit zombies
      let removeBullet = false;
      for (let zi = this.zombies.zombies.length - 1; zi >= 0; zi--) {
        const z = this.zombies.zombies[zi];
        if (!z || b.hitIds.has(z.id)) continue;
        if (Math.hypot(b.x - z.pos.x, b.y - z.pos.y) <= z.radius + 5) {
          b.hitIds.add(z.id);
          const hitPos = { x: b.prevX, y: b.prevY };

          let finalDmg = b.damage;
          if (z.type === 'elite' || z.type === 'riot') {
            finalDmg *= heavyMult;
          }
          const isCrit = critChance > 0 && Math.random() < critChance;
          if (isCrit) {
            finalDmg *= 1.8;
          }

          const dmgInt = Math.round(finalDmg);
          if (this.isCoop() && !this.isCoopHost() && this.coopClient) {
            this.coopClient.sendZombieDamage(z.id, dmgInt, hitPos, false);
          }
          const res = this.zombies.damageZombie(z, dmgInt, hitPos, false, hasAp);
          if (res.shielded) {
            soundManager.playRiotRicochet();
            this.spawnSparks(b.x, b.y, 0x93c5fd, 6);
            this.floatingTexts.push({
              text: '盾軽減',
              x: z.pos.x,
              y: z.pos.y - 24,
              color: '#93c5fd',
              age: 0,
              maxAge: 0.55,
            });
          } else {
            this.spawnSparks(b.x, b.y, isCrit ? 0xfde047 : 0xef4444, isCrit ? 7 : 5);
            const bAng = Math.atan2(b.vy, b.vx);
            this.addDecal(
              'blood',
              z.pos.x + Math.cos(bAng) * 10,
              z.pos.y + Math.sin(bAng) * 10,
              bAng,
              isCrit ? 1.25 : 0.85,
              0x7f1d1d,
              0.78
            );
            if (isCrit) {
              this.floatingTexts.push({
                text: 'CRIT!',
                x: z.pos.x,
                y: z.pos.y - 24,
                color: '#fde047',
                age: 0,
                maxAge: 0.6,
              });
            }
          }

          if (!res.killed) {
            if (hasIncendiary) {
              z.burnTimer = 3.0;
              if (z.burnTickTimer <= 0) z.burnTickTimer = 0.5;
            }
            if (hasCryo) {
              z.chillTimer = 2.5;
            }
          }

          if (b.isExplosiveMicro) {
            b.isExplosiveMicro = false;
            this.detonateMicroExplosion(b.x, b.y);
          }

          if (res.killed) {
            this.handleZombieKilled(z, true);
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft -= 1;
          } else {
            removeBullet = true;
            break;
          }
        }
      }
      if (removeBullet) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private updateGrenades(dt: number): void {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.vx *= Math.pow(0.28, dt);
      g.vy *= Math.pow(0.28, dt);

      let detonate = g.fuse <= 0;
      if (!detonate) {
        for (const o of this.map.obstacles) {
          if (pointInObstacle({ x: g.x, y: g.y }, o)) {
            detonate = true;
            break;
          }
        }
      }
      if (!detonate) {
        for (const z of this.zombies.zombies) {
          if (Math.hypot(g.x - z.pos.x, g.y - z.pos.y) <= z.radius + 10) {
            detonate = true;
            break;
          }
        }
      }

      if (detonate) {
        this.detonateGrenade(g.x, g.y, Boolean(g.isMini));
        this.grenades.splice(i, 1);
      }
    }
  }

  private detonateGrenade(x: number, y: number, isMini = false): void {
    soundManager.playExplosion();
    this.shakeAmount = isMini ? Math.max(this.shakeAmount, 8) : 14;
    const blastR = isMini
      ? 88
      : Math.round(this.loadoutStats.grenadeBlastRadius * this.buffs.getBlastRadiusMultiplier());
    const blastDmg = isMini
      ? 95
      : Math.round(this.loadoutStats.grenadeDamage * this.buffs.getBlastDamageMultiplier());

    this.explosions.push({
      x,
      y,
      radius: blastR,
      age: 0,
      maxAge: isMini ? 0.34 : 0.45,
      color: isMini ? 0xfb923c : 0xf97316,
    });
    this.addDecal('scorch', x, y, Math.random() * Math.PI * 2, isMini ? 0.95 : 1.35, 0x05070a, 0.9);
    this.spawnSmoke(x, y, isMini ? 6 : 11, 0x1e293b, isMini ? 10 : 14, isMini ? 48 : 65, 1.35, 0.4);
    this.spawnSmoke(x, y, isMini ? 3 : 5, 0x9a3412, isMini ? 7 : 10, 32, 0.72, 0.32);
    this.spawnSparks(x, y, 0xfbbf24, isMini ? 10 : 18);

    // Cluster grenade spawns 3 mini grenades around impact
    if (!isMini && this.buffs.hasClusterGrenade()) {
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < 3; i++) {
        const a = baseAngle + (i * Math.PI * 2) / 3;
        this.grenades.push({
          x,
          y,
          vx: Math.cos(a) * 210,
          vy: Math.sin(a) * 210,
          fuse: 0.42,
          isMini: true,
        });
      }
    }

    // Break nearby crates
    const scav = this.getScavengerChance();
    for (const c of this.loot.crates) {
      if (!c.broken && Math.hypot(c.x - x, c.y - y) <= blastR) {
        this.loot.breakCrate(c, scav);
        this.addDecal(
          'debris',
          c.x,
          c.y,
          Math.random() * Math.PI * 2,
          c.kind === 'military' ? 1.15 : 1,
          c.kind === 'military' ? 0x385747 : 0x9a6b3e,
          0.9
        );
        soundManager.playCrateBreak();
      }
    }

    // Blast damage bypasses Riot shields!
    for (let zi = this.zombies.zombies.length - 1; zi >= 0; zi--) {
      const z = this.zombies.zombies[zi];
      if (!z) continue;
      const dist = Math.hypot(z.pos.x - x, z.pos.y - y);
      if (dist <= blastR + z.radius) {
        const falloff = 1 - (dist / (blastR + z.radius)) * 0.35;
        const res = this.zombies.damageZombie(z, Math.round(blastDmg * falloff), { x, y }, true);
        if (res.killed) {
          this.handleZombieKilled(z, true);
        }
      }
    }
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 195;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        age: 0,
        maxAge: 0.22 + Math.random() * 0.2,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].age += dt;
      if (this.explosions[i].age >= this.explosions[i].maxAge) this.explosions.splice(i, 1);
    }
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sm = this.smokePuffs[i];
      sm.age += dt;
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.vx *= Math.pow(0.28, dt);
      sm.vy *= Math.pow(0.28, dt);
      if (sm.age >= sm.maxAge) this.smokePuffs.splice(i, 1);
    }
    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.age += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= Math.pow(0.04, dt);
      c.vy *= Math.pow(0.04, dt);
      c.rot += c.vrot * dt;
      c.vrot *= Math.pow(0.1, dt);
      if (c.age >= c.maxAge) this.casings.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.age += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.pow(0.15, dt);
      sp.vy *= Math.pow(0.15, dt);
      if (sp.age >= sp.maxAge) this.sparks.splice(i, 1);
    }
    for (let i = this.pings.length - 1; i >= 0; i--) {
      this.pings[i].age += dt;
      if (this.pings[i].age >= this.pings[i].maxAge) this.pings.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      ft.y -= 28 * dt;
      if (ft.age >= ft.maxAge) this.floatingTexts.splice(i, 1);
    }
    if (this.damageVignetteTimer > 0) {
      this.damageVignetteTimer = Math.max(0, this.damageVignetteTimer - dt);
    }
    for (let i = this.slashEffects.length - 1; i >= 0; i--) {
      this.slashEffects[i].age += dt;
      if (this.slashEffects[i].age >= this.slashEffects[i].maxAge) {
        this.slashEffects.splice(i, 1);
      }
    }
    for (let i = this.remoteShots.length - 1; i >= 0; i--) {
      this.remoteShots[i].age += dt;
      if (this.remoteShots[i].age >= this.remoteShots[i].maxAge) {
        this.remoteShots.splice(i, 1);
      }
    }
  }
}
