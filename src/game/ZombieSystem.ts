import { WORLD_HEIGHT, WORLD_WIDTH, ZOMBIE_STATS } from '../shared/constants';
import type { CoopZombieSnapshot } from '../shared/coopTypes';
import type { Vec2, ZombieAttackState, ZombieType } from '../shared/types';
import { resolveCircleObstacle, type KabukichoMapData, type ZombieSpawn } from './KabukichoMap';
import { isPointInTacticalLight } from './RaycastVisibility';

export interface ZombieTargetCandidate {
  id: string;
  pos: Vec2;
  aimAngle: number;
  downed: boolean;
}

export interface ZombieLungeProfile {
  triggerRange: number;
  windupSec: number;
  lungeSec: number;
  lungeSpeedMult: number;
  recoverSec: number;
  knockback: number;
}

export const ZOMBIE_LUNGE_PROFILES: Record<ZombieType, ZombieLungeProfile> = {
  walker: {
    triggerRange: 36, // 2.6m (1m = 14px)
    windupSec: 0.35,
    lungeSec: 0.18,
    lungeSpeedMult: 2.8,
    recoverSec: 0.45,
    knockback: 16,
  },
  runner: {
    triggerRange: 62, // 4.4m
    windupSec: 0.30,
    lungeSec: 0.22,
    lungeSpeedMult: 3.4,
    recoverSec: 0.65,
    knockback: 22,
  },
  riot: {
    triggerRange: 42, // 3.0m
    windupSec: 0.45,
    lungeSec: 0.22,
    lungeSpeedMult: 2.4,
    recoverSec: 0.60,
    knockback: 42,
  },
  elite: {
    triggerRange: 42, // 3.0m
    windupSec: 0.45,
    lungeSec: 0.22,
    lungeSpeedMult: 2.5,
    recoverSec: 0.60,
    knockback: 48,
  },
  shrieker: {
    triggerRange: 96,
    windupSec: 0.60,
    lungeSec: 0.0,
    lungeSpeedMult: 0,
    recoverSec: 0.50,
    knockback: 0,
  },
};

export interface ZombieEntity {
  id: string;
  type: ZombieType;
  pos: Vec2;
  facing: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  attackCooldown: number;
  attackTimer: number;
  // Explicit attack state machine (ready for multiplayer room sync)
  attackState: ZombieAttackState;
  stateTimer: number;
  targetPlayerId: string | null;
  lungeDir: Vec2;
  lungeHitApplied: boolean;
  enrageTimer: number;
  alerted: boolean;
  alertTarget: Vec2 | null;
  alertTimer: number;
  hitFlash: number;
  // Status effects
  burnTimer: number;
  burnTickTimer: number;
  chillTimer: number;
  // Shrieker mechanics
  lightExposure: number;
  screamCooldown: number;
  screamRingTimer: number;
  // Wander
  wanderDir: Vec2;
  wanderTimer: number;
}

export interface ZombiePlayerHitEvent {
  damage: number;
  dir: Vec2;
  knockback: number;
  attackerType: ZombieType;
}

export interface ZombieUpdateEvents {
  playerHits: ZombiePlayerHitEvent[];
  lungeWindups: Array<{ type: ZombieType; x: number; y: number }>;
  lungeStarts: Array<{ type: ZombieType; x: number; y: number }>;
  lungeStateChanged: boolean;
  shriekerScreamed: Vec2[];
  killedByBurn: number;
  killedElites: Vec2[];
  killedPositions: Array<{ type: ZombieType; x: number; y: number; facing: number }>;
}

export class ZombieSystem {
  zombies: ZombieEntity[] = [];
  killsByType: Record<ZombieType, number> = {
    walker: 0,
    runner: 0,
    riot: 0,
    shrieker: 0,
    elite: 0,
  };
  private zCounter = 1;
  private extractionRushTimer = 0;

  loadSpawns(spawns: ZombieSpawn[]): void {
    this.zombies = spawns.map((s) => this.createZombie(s.type, s.x, s.y));
    this.killsByType = {
      walker: 0,
      runner: 0,
      riot: 0,
      shrieker: 0,
      elite: 0,
    };
    this.extractionRushTimer = 0;
  }

  createZombie(type: ZombieType, x: number, y: number, alerted = false): ZombieEntity {
    const st = ZOMBIE_STATS[type];
    const angle = Math.random() * Math.PI * 2;
    return {
      id: `z_${this.zCounter++}`,
      type,
      pos: { x, y },
      facing: angle,
      hp: st.hp,
      maxHp: st.hp,
      radius: st.radius,
      speed: st.speed,
      damage: st.damage,
      attackCooldown: st.attackCooldown,
      attackTimer: 0,
      attackState: 'chase',
      stateTimer: 0,
      targetPlayerId: alerted ? 'local' : null,
      lungeDir: { x: Math.cos(angle), y: Math.sin(angle) },
      lungeHitApplied: false,
      enrageTimer: 0,
      alerted,
      alertTarget: null,
      alertTimer: 0,
      hitFlash: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      chillTimer: 0,
      lightExposure: 0,
      screamCooldown: 0,
      screamRingTimer: 0,
      wanderDir: { x: Math.cos(angle), y: Math.sin(angle) },
      wanderTimer: 1 + Math.random() * 2.5,
    };
  }

  notifyNoise(x: number, y: number, radius: number, enrageSec = 0): void {
    for (const z of this.zombies) {
      const dist = Math.hypot(z.pos.x - x, z.pos.y - y);
      const hearingMult =
        enrageSec > 0 ? 1.0 : z.type === 'runner' ? 1.5 : z.type === 'walker' ? 1.0 : 0.8;
      if (dist <= radius * hearingMult) {
        z.alerted = true;
        z.targetPlayerId = 'local';
        z.alertTarget = { x, y };
        z.alertTimer = enrageSec > 0 ? Math.max(z.alertTimer, 7.5) : 5.5;
        if (enrageSec > 0) {
          z.enrageTimer = Math.max(z.enrageTimer, enrageSec);
        }
      }
    }
  }

  triggerExtractionAlert(playerPos: Vec2, map?: KabukichoMapData): void {
    for (const z of this.zombies) {
      if (Math.hypot(z.pos.x - playerPos.x, z.pos.y - playerPos.y) <= 2800) {
        z.alerted = true;
        z.alertTarget = { x: playerPos.x, y: playerPos.y };
        z.alertTimer = 99;
      }
    }
    this.spawnReinforcementsAround(playerPos, 6, 680, map);
  }

  spawnReinforcementsAround(
    center: Vec2,
    count: number,
    ringRadius: number,
    map?: KabukichoMapData
  ): void {
    if (this.zombies.length >= 110) return;
    for (let i = 0; i < count; i++) {
      if (this.zombies.length >= 110) break;
      const a = Math.random() * Math.PI * 2;
      const dist = ringRadius + Math.random() * 140;
      const mw = map?.width ?? WORLD_WIDTH;
      const mh = map?.height ?? WORLD_HEIGHT;
      const pos = {
        x: Math.max(100, Math.min(mw - 100, center.x + Math.cos(a) * dist)),
        y: Math.max(100, Math.min(mh - 100, center.y + Math.sin(a) * dist)),
      };
      const type: ZombieType = Math.random() < 0.38 ? 'runner' : 'walker';
      const z = this.createZombie(type, pos.x, pos.y, true);
      if (map) {
        for (let pass = 0; pass < 2; pass++) {
          for (const o of map.obstacles) {
            if (
              z.pos.x + z.radius < o.x ||
              z.pos.x - z.radius > o.x + o.w ||
              z.pos.y + z.radius < o.y ||
              z.pos.y - z.radius > o.y + o.h
            ) {
              continue;
            }
            resolveCircleObstacle(z.pos, z.radius + 4, o);
          }
        }
      }
      z.alertTarget = { x: center.x, y: center.y };
      z.alertTimer = 14;
      this.zombies.push(z);
    }
  }

  /** Spawns walker / runner / riot safely ~6m (84px) away for touch [DEV] lunge verification */
  spawnLungeTestEnemies(center: Vec2, aimAngle: number, map: KabukichoMapData): ZombieEntity[] {
    const specs: Array<{ type: ZombieType; offsetAngle: number }> = [
      { type: 'walker', offsetAngle: -0.52 }, // front-left
      { type: 'runner', offsetAngle: 0.62 }, // front-right
      { type: 'riot', offsetAngle: Math.PI - 0.35 }, // rear blind-spot (tests 360° warning ring!)
    ];
    const dist = 84; // 6.0m (1m = 14px)
    const spawned: ZombieEntity[] = [];
    for (const sp of specs) {
      const a = aimAngle + sp.offsetAngle;
      const pos = {
        x: Math.max(80, Math.min(map.width - 80, center.x + Math.cos(a) * dist)),
        y: Math.max(80, Math.min(map.height - 80, center.y + Math.sin(a) * dist)),
      };
      const z = this.createZombie(sp.type, pos.x, pos.y, true);
      for (let pass = 0; pass < 3; pass++) {
        for (const o of map.obstacles) {
          if (
            z.pos.x + z.radius < o.x ||
            z.pos.x - z.radius > o.x + o.w ||
            z.pos.y + z.radius < o.y ||
            z.pos.y - z.radius > o.y + o.h
          ) {
            continue;
          }
          resolveCircleObstacle(z.pos, z.radius + 4, o);
        }
      }
      z.alerted = true;
      z.targetPlayerId = 'local';
      z.alertTarget = { x: center.x, y: center.y };
      z.alertTimer = 18;
      z.facing = Math.atan2(center.y - z.pos.y, center.x - z.pos.x);
      z.lungeDir = { x: Math.cos(z.facing), y: Math.sin(z.facing) };
      this.zombies.push(z);
      spawned.push(z);
    }
    return spawned;
  }

  damageZombie(
    z: ZombieEntity,
    amount: number,
    hitFrom: Vec2,
    isExplosive = false,
    armorPiercing = false
  ): { killed: boolean; shielded: boolean } {
    let finalDamage = amount;
    let shielded = false;

    // Riot zombie frontal ballistic shield mitigates 85% normal bullets (AP cuts it to 25%!)
    if (z.type === 'riot' && !isExplosive) {
      const toAttacker = Math.atan2(hitFrom.y - z.pos.y, hitFrom.x - z.pos.x);
      let diff = toAttacker - z.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 1.02) {
        if (armorPiercing) {
          finalDamage = Math.max(4, Math.round(amount * 0.75));
          shielded = false;
        } else {
          finalDamage = Math.max(3, Math.round(amount * 0.15));
          shielded = true;
        }
      }
    }

    z.hp -= finalDamage;
    z.hitFlash = 0.11;
    z.alerted = true;
    z.targetPlayerId = 'local';
    z.alertTarget = { x: hitFrom.x, y: hitFrom.y };
    z.alertTimer = 8;

    if (z.hp <= 0) {
      this.killsByType[z.type] += 1;
      const idx = this.zombies.indexOf(z);
      if (idx >= 0) this.zombies.splice(idx, 1);
      return { killed: true, shielded };
    }
    return { killed: false, shielded };
  }

  knockbackAll(center: Vec2, radius: number, force: number, damage = 28): ZombieEntity[] {
    const killedList: ZombieEntity[] = [];
    for (const z of this.zombies) {
      const dx = z.pos.x - center.x;
      const dy = z.pos.y - center.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.1 && dist < radius) {
        const strength = (1 - dist / radius) * force;
        z.pos.x += (dx / dist) * strength;
        z.pos.y += (dy / dist) * strength;
        z.hp -= damage;
        z.hitFlash = 0.25;
      }
    }
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      if (this.zombies[i].hp <= 0) {
        const z = this.zombies[i];
        this.killsByType[z.type] += 1;
        killedList.push(z);
        this.zombies.splice(i, 1);
      }
    }
    return killedList;
  }

  damageZombieById(
    zombieId: string,
    amount: number,
    hitFrom: Vec2,
    isExplosive = false,
    armorPiercing = false
  ): { killed: boolean; shielded: boolean; zombie: ZombieEntity | null } {
    const z = this.zombies.find((x) => x.id === zombieId);
    if (!z) return { killed: false, shielded: false, zombie: null };
    const res = this.damageZombie(z, amount, hitFrom, isExplosive, armorPiercing);
    return { ...res, zombie: z };
  }

  exportSyncSnapshots(centers: Vec2[], maxCount = 120): CoopZombieSnapshot[] {
    const out: CoopZombieSnapshot[] = [];
    for (const z of this.zombies) {
      let relevant = z.alerted || z.attackState !== 'chase' || z.screamRingTimer > 0;
      if (!relevant && centers.length > 0) {
        for (const c of centers) {
          if (Math.hypot(z.pos.x - c.x, z.pos.y - c.y) <= 1300) {
            relevant = true;
            break;
          }
        }
      }
      if (!relevant) continue;
      out.push({
        id: z.id,
        type: z.type,
        pos: { x: Math.round(z.pos.x * 10) / 10, y: Math.round(z.pos.y * 10) / 10 },
        facing: Math.round(z.facing * 1000) / 1000,
        hp: z.hp,
        maxHp: z.maxHp,
        alerted: z.alerted,
        attackState: z.attackState,
        stateTimer: Math.round(z.stateTimer * 100) / 100,
        targetPlayerId: z.targetPlayerId,
        lungeDir: { x: z.lungeDir.x, y: z.lungeDir.y },
        screamRingTimer: z.screamRingTimer,
        chillTimer: z.chillTimer,
        burnTimer: z.burnTimer,
      });
      if (out.length >= maxCount) break;
    }
    return out;
  }

  applySyncSnapshots(snaps: CoopZombieSnapshot[]): void {
    const seen = new Set<string>();
    for (const sn of snaps) {
      seen.add(sn.id);
      let z = this.zombies.find((x) => x.id === sn.id);
      if (!z) {
        z = this.createZombie(sn.type, sn.pos.x, sn.pos.y, sn.alerted);
        z.id = sn.id;
        this.zombies.push(z);
      } else {
        const dx = sn.pos.x - z.pos.x;
        const dy = sn.pos.y - z.pos.y;
        const d = Math.hypot(dx, dy);
        if (d > 140) {
          z.pos.x = sn.pos.x;
          z.pos.y = sn.pos.y;
        } else {
          z.pos.x += dx * 0.55;
          z.pos.y += dy * 0.55;
        }
      }
      if (z.attackState !== sn.attackState && sn.attackState === 'lunge') {
        z.lungeHitApplied = false;
      }
      z.facing = sn.facing;
      z.hp = sn.hp;
      z.maxHp = sn.maxHp;
      z.alerted = sn.alerted;
      z.attackState = sn.attackState;
      z.stateTimer = sn.stateTimer;
      z.targetPlayerId = sn.targetPlayerId;
      z.lungeDir = { x: sn.lungeDir.x, y: sn.lungeDir.y };
      z.screamRingTimer = Math.max(z.screamRingTimer, sn.screamRingTimer);
      z.chillTimer = sn.chillTimer;
      z.burnTimer = sn.burnTimer;
    }
    // Prune alerted/synced zombies killed by host/allies
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (!seen.has(z.id) && (z.alerted || z.attackState !== 'chase' || z.hp <= 0)) {
        this.zombies.splice(i, 1);
      }
    }
  }

  /** Lightweight guest-side step: smoothly ticks timers & checks lunge hit vs local player */
  updateClientGuest(
    dt: number,
    localPlayerPos: Vec2,
    localPlayerDowned: boolean,
    localPlayerId: string
  ): ZombieUpdateEvents {
    const events: ZombieUpdateEvents = {
      playerHits: [],
      lungeWindups: [],
      lungeStarts: [],
      lungeStateChanged: false,
      shriekerScreamed: [],
      killedByBurn: 0,
      killedElites: [],
      killedPositions: [],
    };
    for (const z of this.zombies) {
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.screamRingTimer > 0) z.screamRingTimer = Math.max(0, z.screamRingTimer - dt);
      if (z.chillTimer > 0) z.chillTimer = Math.max(0, z.chillTimer - dt);
      if (z.burnTimer > 0) z.burnTimer = Math.max(0, z.burnTimer - dt);
      if (z.attackState === 'windup' || z.attackState === 'lunge' || z.attackState === 'recover') {
        z.stateTimer = Math.max(0, z.stateTimer - dt);
      }
      if (z.attackState === 'lunge') {
        const profile = ZOMBIE_LUNGE_PROFILES[z.type];
        const spd = z.speed * profile.lungeSpeedMult;
        z.pos.x += z.lungeDir.x * spd * dt;
        z.pos.y += z.lungeDir.y * spd * dt;
        if (!z.lungeHitApplied && !localPlayerDowned) {
          const targetedMe = z.targetPlayerId === localPlayerId || z.targetPlayerId === 'local';
          const hitDist = Math.hypot(localPlayerPos.x - z.pos.x, localPlayerPos.y - z.pos.y);
          if (hitDist < z.radius + 17 && (targetedMe || hitDist < z.radius + 12)) {
            z.lungeHitApplied = true;
            events.playerHits.push({
              damage: z.damage,
              dir: { x: z.lungeDir.x, y: z.lungeDir.y },
              knockback: profile.knockback,
              attackerType: z.type,
            });
          }
        }
      }
    }
    return events;
  }

  update(
    dt: number,
    playerPos: Vec2,
    playerAimAngle: number,
    lightHalfAngle: number,
    lightRange: number,
    playerDowned: boolean,
    isExtractionRush: boolean,
    map: KabukichoMapData,
    shriekerExposureThreshold = 1.45,
    allTargets?: ZombieTargetCandidate[],
    selfPlayerId = 'local',
    proximityHearingMultiplier = 1.0
  ): ZombieUpdateEvents {
    const events: ZombieUpdateEvents = {
      playerHits: [],
      lungeWindups: [],
      lungeStarts: [],
      lungeStateChanged: false,
      shriekerScreamed: [],
      killedByBurn: 0,
      killedElites: [],
      killedPositions: [],
    };

    const targets: ZombieTargetCandidate[] =
      allTargets && allTargets.length > 0
        ? allTargets
        : [{ id: selfPlayerId, pos: playerPos, aimAngle: playerAimAngle, downed: playerDowned }];

    if (isExtractionRush) {
      this.extractionRushTimer += dt;
      if (this.extractionRushTimer >= 11.5) {
        this.extractionRushTimer = 0;
        this.spawnReinforcementsAround(playerPos, 3, 680, map);
      }
    }

    const mapSpeedMult = map.raidConfig?.zombieSpeedMultiplier ?? 1.0;

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.attackTimer > 0) z.attackTimer = Math.max(0, z.attackTimer - dt);
      if (z.screamCooldown > 0) z.screamCooldown = Math.max(0, z.screamCooldown - dt);
      if (z.screamRingTimer > 0) z.screamRingTimer = Math.max(0, z.screamRingTimer - dt);
      if (z.chillTimer > 0) z.chillTimer = Math.max(0, z.chillTimer - dt);
      if (z.enrageTimer > 0) z.enrageTimer = Math.max(0, z.enrageTimer - dt);

      // Incendiary DoT
      if (z.burnTimer > 0) {
        z.burnTimer = Math.max(0, z.burnTimer - dt);
        z.burnTickTimer -= dt;
        if (z.burnTickTimer <= 0) {
          z.burnTickTimer = 0.5;
          z.hp -= 7;
          z.hitFlash = 0.06;
          if (z.hp <= 0) {
            this.killsByType[z.type] += 1;
            events.killedByBurn += 1;
            if (z.type === 'elite') events.killedElites.push({ x: z.pos.x, y: z.pos.y });
            events.killedPositions.push({ type: z.type, x: z.pos.x, y: z.pos.y, facing: z.facing });
            this.zombies.splice(i, 1);
            continue;
          }
        }
      }

      // Pick nearest living target (works for both solo and 1–4 player co-op!)
      let chosen: ZombieTargetCandidate | null = null;
      let distToTarget = Infinity;
      for (const t of targets) {
        if (t.downed) continue;
        const d = Math.hypot(t.pos.x - z.pos.x, t.pos.y - z.pos.y);
        if (d < distToTarget) {
          distToTarget = d;
          chosen = t;
        }
      }
      const targetPos = chosen ? chosen.pos : playerPos;
      const targetId = chosen ? chosen.id : selfPlayerId;
      const targetDowned = !chosen;
      const dx = targetPos.x - z.pos.x;
      const dy = targetPos.y - z.pos.y;
      const distToPlayer = chosen ? distToTarget : Math.hypot(dx, dy);
      const profile = ZOMBIE_LUNGE_PROFILES[z.type];
      const chillMult = z.chillTimer > 0 ? 0.65 : 1.0;
      const enrageMult = z.enrageTimer > 0 ? 1.32 : 1.0;

      // Flashlight detection & Shrieker buildup (skip raycast when well outside range)
      const inLight =
        !targetDowned &&
        chosen !== null &&
        distToPlayer <= lightRange + 40 &&
        isPointInTacticalLight(
          z.pos,
          chosen.pos,
          chosen.aimAngle,
          lightHalfAngle,
          lightRange,
          map.obstacles
        );

      if (inLight) {
        z.alerted = true;
        z.targetPlayerId = targetId;
        z.alertTarget = { x: targetPos.x, y: targetPos.y };
        z.alertTimer = 5;

        if (z.type === 'shrieker' && z.screamCooldown <= 0 && z.attackState === 'chase') {
          z.lightExposure += dt;
          if (z.lightExposure >= shriekerExposureThreshold) {
            z.lightExposure = 0;
            z.attackState = 'windup';
            z.stateTimer = profile.windupSec;
            z.targetPlayerId = targetId;
            events.lungeStateChanged = true;
            events.lungeWindups.push({ type: z.type, x: z.pos.x, y: z.pos.y });
          }
        }
      } else if (z.type === 'shrieker' && z.attackState === 'chase') {
        z.lightExposure = Math.max(0, z.lightExposure - dt * 0.6);
      }

      if (!targetDowned && distToPlayer < 220 * proximityHearingMultiplier) {
        z.alerted = true;
        z.targetPlayerId = targetId;
        z.alertTarget = { x: targetPos.x, y: targetPos.y };
        z.alertTimer = 4.5;
        if (z.type === 'shrieker' && z.screamCooldown <= 0 && z.attackState === 'chase' && distToPlayer <= profile.triggerRange) {
          z.lightExposure = 0;
          z.attackState = 'windup';
          z.stateTimer = profile.windupSec;
          z.targetPlayerId = targetId;
          events.lungeStateChanged = true;
          events.lungeWindups.push({ type: z.type, x: z.pos.x, y: z.pos.y });
        }
      }

      // Reset active windup/lunge if all targets are downed
      if (targetDowned && z.attackState !== 'chase') {
        z.attackState = 'chase';
        z.stateTimer = 0;
        events.lungeStateChanged = true;
      }

      let vx = 0;
      let vy = 0;

      // Explicit attack state machine: 'chase' | 'windup' | 'lunge' | 'recover'
      if (z.attackState === 'windup') {
        z.stateTimer -= dt;
        const lockedTarget = targets.find((t) => t.id === z.targetPlayerId && !t.downed) ?? chosen;
        const wdx = lockedTarget ? lockedTarget.pos.x - z.pos.x : dx;
        const wdy = lockedTarget ? lockedTarget.pos.y - z.pos.y : dy;
        const wd = Math.hypot(wdx, wdy);
        if (z.type === 'shrieker') {
          if (wd > 0.1) z.facing = Math.atan2(wdy, wdx);
          if (z.stateTimer <= 0) {
            z.screamCooldown = 12;
            z.screamRingTimer = 0.85;
            events.shriekerScreamed.push({ x: z.pos.x, y: z.pos.y });
            this.notifyNoise(lockedTarget ? lockedTarget.pos.x : targetPos.x, lockedTarget ? lockedTarget.pos.y : targetPos.y, 308, 5.0);
            this.spawnReinforcementsAround(z.pos, 3, 320, map);
            z.attackState = 'recover';
            z.stateTimer = profile.recoverSec;
            events.lungeStateChanged = true;
          }
        } else {
          if (z.stateTimer > profile.windupSec * 0.45 && wd > 0.1) {
            z.lungeDir = { x: wdx / wd, y: wdy / wd };
            z.facing = Math.atan2(z.lungeDir.y, z.lungeDir.x);
          }
          if (z.stateTimer <= 0) {
            z.attackState = 'lunge';
            z.stateTimer = profile.lungeSec;
            z.lungeHitApplied = false;
            events.lungeStateChanged = true;
            events.lungeStarts.push({ type: z.type, x: z.pos.x, y: z.pos.y });
          }
        }
      } else if (z.attackState === 'lunge') {
        z.stateTimer -= dt;
        const lungeSpeed = z.speed * profile.lungeSpeedMult * mapSpeedMult * chillMult * enrageMult;
        vx = z.lungeDir.x * lungeSpeed;
        vy = z.lungeDir.y * lungeSpeed;
        z.facing = Math.atan2(z.lungeDir.y, z.lungeDir.x);

        if (z.stateTimer <= 0) {
          z.attackState = 'recover';
          z.stateTimer = profile.recoverSec;
          z.attackTimer = z.attackCooldown;
          events.lungeStateChanged = true;
        }
      } else if (z.attackState === 'recover') {
        z.stateTimer -= dt;
        if (z.type === 'runner') {
          const frac = Math.max(0, z.stateTimer / Math.max(0.05, profile.recoverSec));
          const slide = z.speed * 0.55 * frac * mapSpeedMult;
          vx = z.lungeDir.x * slide;
          vy = z.lungeDir.y * slide;
        }
        if (z.stateTimer <= 0) {
          z.attackState = 'chase';
          z.stateTimer = 0;
          events.lungeStateChanged = true;
        }
      } else {
        // 'chase' (or wander if unalerted)
        if (z.alerted) {
          const target =
            !targetDowned && (isExtractionRush || distToPlayer < 520)
              ? targetPos
              : (z.alertTarget ?? targetPos);
          const tx = target.x - z.pos.x;
          const ty = target.y - z.pos.y;
          const td = Math.hypot(tx, ty);

          if (
            !targetDowned &&
            z.type !== 'shrieker' &&
            z.attackTimer <= 0 &&
            distToPlayer <= profile.triggerRange
          ) {
            z.attackState = 'windup';
            z.stateTimer = profile.windupSec;
            z.targetPlayerId = targetId;
            if (distToPlayer > 0.1) {
              z.lungeDir = { x: dx / distToPlayer, y: dy / distToPlayer };
              z.facing = Math.atan2(z.lungeDir.y, z.lungeDir.x);
            }
            events.lungeStateChanged = true;
            events.lungeWindups.push({ type: z.type, x: z.pos.x, y: z.pos.y });
          } else if (td > z.radius + 8) {
            const speedBoost = isExtractionRush ? 1.12 : 1.0;
            vx = (tx / td) * z.speed * mapSpeedMult * speedBoost * chillMult * enrageMult;
            vy = (ty / td) * z.speed * mapSpeedMult * speedBoost * chillMult * enrageMult;
            z.facing = Math.atan2(ty, tx);
          }
          if (!isExtractionRush) {
            z.alertTimer -= dt;
            if (z.alertTimer <= 0 && td < 45) z.alerted = false;
          }
        } else {
          z.wanderTimer -= dt;
          if (z.wanderTimer <= 0) {
            const a = Math.random() * Math.PI * 2;
            z.wanderDir = { x: Math.cos(a), y: Math.sin(a) };
            z.wanderTimer = 1.6 + Math.random() * 2.8;
          }
          vx = z.wanderDir.x * z.speed * mapSpeedMult * 0.28 * chillMult;
          vy = z.wanderDir.y * z.speed * mapSpeedMult * 0.28 * chillMult;
          z.facing = Math.atan2(vy, vx);
        }
      }

      z.pos.x += vx * dt;
      z.pos.y += vy * dt;

      // Soft separation between zombies (suppressed during windup/lunge so telegraphs stay true!)
      if ((z.alerted || distToPlayer <= 2000) && z.attackState !== 'windup' && z.attackState !== 'lunge') {
        for (const other of this.zombies) {
          if (other === z) continue;
          const sx = z.pos.x - other.pos.x;
          const sy = z.pos.y - other.pos.y;
          const sd = Math.hypot(sx, sy);
          const minDist = z.radius + other.radius - 2;
          if (sd > 0.01 && sd < minDist) {
            const push = (minDist - sd) * 0.5;
            z.pos.x += (sx / sd) * push;
            z.pos.y += (sy / sd) * push;
          }
        }
      }

      // Resolve map obstacles with fast AABB pre-check
      const zr = z.radius;
      for (const o of map.obstacles) {
        if (
          z.pos.x + zr < o.x ||
          z.pos.x - zr > o.x + o.w ||
          z.pos.y + zr < o.y ||
          z.pos.y - zr > o.y + o.h
        ) {
          continue;
        }
        resolveCircleObstacle(z.pos, zr, o);
      }

      // Hit check against LOCAL player ONLY during active 'lunge' (instant contact slip damage removed!)
      if (z.attackState === 'lunge' && !z.lungeHitApplied && !playerDowned) {
        const hitDist = Math.hypot(playerPos.x - z.pos.x, playerPos.y - z.pos.y);
        if (hitDist < z.radius + 17) {
          z.lungeHitApplied = true;
          events.playerHits.push({
            damage: z.damage,
            dir: { x: z.lungeDir.x, y: z.lungeDir.y },
            knockback: profile.knockback,
            attackerType: z.type,
          });
        }
      }
    }

    return events;
  }

  getTotalKills(): number {
    return (
      this.killsByType.walker +
      this.killsByType.runner +
      this.killsByType.riot +
      this.killsByType.shrieker +
      this.killsByType.elite
    );
  }
}
