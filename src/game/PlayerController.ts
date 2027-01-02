import {
  DOWNED_BLEEDOUT_SEC,
  GRENADE_COOLDOWN_SEC,
  PLAYER_BASE_SPEED,
  PLAYER_MAX_HP,
  PLAYER_RADIUS,
} from '../shared/constants';
import type { Vec2, WeaponComputedStats } from '../shared/types';
import type { BuffSystem } from './BuffSystem';
import { resolveCircleObstacle, type KabukichoMapData } from './KabukichoMap';

export interface PlayerState {
  pos: Vec2;
  aimAngle: number;
  hp: number;
  maxHp: number;
  radius: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadTimer: number;
  reloadDurationSec: number;
  fireCooldown: number;
  subAmmo: number;
  subCooldown: number;
  muzzleFlashTimer: number;
  hitFlashTimer: number;
  downed: boolean;
  bleedoutTimer: number;
  lightRange: number;
  lightHalfAngle: number;
  shieldReady: boolean;
  shieldCooldown: number;
  invulnTimer: number;
}

export class PlayerController {
  readonly state: PlayerState;
  readonly stats: WeaponComputedStats;
  private shotCounter = 0;

  constructor(spawn: Vec2, stats: WeaponComputedStats) {
    this.stats = stats;
    this.state = {
      pos: { x: spawn.x, y: spawn.y },
      aimAngle: -Math.PI / 2,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      radius: PLAYER_RADIUS,
      ammo: stats.magazineSize,
      maxAmmo: stats.magazineSize,
      reloading: false,
      reloadTimer: 0,
      reloadDurationSec: stats.reloadTimeSec,
      fireCooldown: 0,
      subAmmo: stats.initialSubAmmo,
      subCooldown: 0,
      muzzleFlashTimer: 0,
      hitFlashTimer: 0,
      downed: false,
      bleedoutTimer: DOWNED_BLEEDOUT_SEC,
      lightRange: stats.lightRange,
      lightHalfAngle: stats.lightHalfAngle,
      shieldReady: false,
      shieldCooldown: 0,
      invulnTimer: 0,
    };
  }

  getMuzzleWorldPos(): Vec2 {
    const offset = 22;
    return {
      x: this.state.pos.x + Math.cos(this.state.aimAngle) * offset,
      y: this.state.pos.y + Math.sin(this.state.aimAngle) * offset,
    };
  }

  updateMovementAndAim(
    dt: number,
    moveX: number,
    moveY: number,
    aimDir: Vec2 | null,
    aimWorldTarget: Vec2 | null,
    map: KabukichoMapData,
    buffs: BuffSystem
  ): { reloadCompleted: boolean } {
    const s = this.state;
    if (s.muzzleFlashTimer > 0) s.muzzleFlashTimer = Math.max(0, s.muzzleFlashTimer - dt);
    if (s.hitFlashTimer > 0) s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
    if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
    if (s.fireCooldown > 0) s.fireCooldown = Math.max(0, s.fireCooldown - dt);
    if (s.subCooldown > 0) s.subCooldown = Math.max(0, s.subCooldown - dt);

    // Tick emergency reactive armor cooldown
    if (buffs.hasEmergencyShield() && !s.shieldReady) {
      s.shieldCooldown = Math.max(0, s.shieldCooldown - dt);
      if (s.shieldCooldown <= 0) {
        s.shieldReady = true;
      }
    }

    if (s.downed) {
      s.bleedoutTimer = Math.max(0, s.bleedoutTimer - dt);
      if (moveX !== 0 || moveY !== 0) {
        const speedScale = map.raidConfig?.moveSpeedMultiplier ?? 1;
        const crawlSpeed = PLAYER_BASE_SPEED * speedScale * 0.25;
        s.pos.x += moveX * crawlSpeed * dt;
        s.pos.y += moveY * crawlSpeed * dt;
        const pr = s.radius;
        for (const o of map.obstacles) {
          if (
            s.pos.x + pr < o.x ||
            s.pos.x - pr > o.x + o.w ||
            s.pos.y + pr < o.y ||
            s.pos.y - pr > o.y + o.h
          ) {
            continue;
          }
          resolveCircleObstacle(s.pos, pr, o);
        }
        s.pos.x = Math.max(s.radius + 48, Math.min(map.width - s.radius - 48, s.pos.x));
        s.pos.y = Math.max(s.radius + 48, Math.min(map.height - s.radius - 48, s.pos.y));
      }
      return { reloadCompleted: false };
    }

    // Move
    const lowHp = s.hp / s.maxHp <= 0.5;
    const speedScale = map.raidConfig?.moveSpeedMultiplier ?? 1;
    const speed = PLAYER_BASE_SPEED * speedScale * buffs.getMoveSpeedMultiplier(lowHp);
    s.pos.x += moveX * speed * dt;
    s.pos.y += moveY * speed * dt;

    // Collide with walls & obstacles (rect or polygon, with fast AABB pre-check)
    const pr = s.radius;
    for (const o of map.obstacles) {
      if (
        s.pos.x + pr < o.x ||
        s.pos.x - pr > o.x + o.w ||
        s.pos.y + pr < o.y ||
        s.pos.y - pr > o.y + o.h
      ) {
        continue;
      }
      resolveCircleObstacle(s.pos, pr, o);
    }
    s.pos.x = Math.max(s.radius + 48, Math.min(map.width - s.radius - 48, s.pos.x));
    s.pos.y = Math.max(s.radius + 48, Math.min(map.height - s.radius - 48, s.pos.y));

    // Aim
    if (aimDir) {
      s.aimAngle = Math.atan2(aimDir.y, aimDir.x);
    } else if (aimWorldTarget) {
      const dx = aimWorldTarget.x - s.pos.x;
      const dy = aimWorldTarget.y - s.pos.y;
      if (dx * dx + dy * dy > 16) {
        s.aimAngle = Math.atan2(dy, dx);
      }
    }

    // Reload timer
    let reloadCompleted = false;
    if (s.reloading) {
      s.reloadTimer -= dt;
      if (s.reloadTimer <= 0) {
        s.reloading = false;
        s.reloadTimer = 0;
        s.ammo = s.maxAmmo;
        reloadCompleted = true;
      }
    }
    return { reloadCompleted };
  }

  startReload(buffs?: BuffSystem): boolean {
    const s = this.state;
    if (s.downed || s.reloading || s.ammo >= s.maxAmmo) return false;
    const lowHp = s.hp / s.maxHp <= 0.5;
    const mult = buffs ? buffs.getReloadTimeMultiplier(lowHp) : 1;
    s.reloadDurationSec = Math.max(0.4, Number((this.stats.reloadTimeSec * mult).toFixed(2)));
    s.reloading = true;
    s.reloadTimer = s.reloadDurationSec;
    return true;
  }

  tryFireBullet(buffs: BuffSystem): {
    fired: boolean;
    startedAutoReload: boolean;
    spawnBullets: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      damage: number;
      pierce: number;
      maxDist: number;
      bouncesLeft: number;
      isExplosiveMicro: boolean;
    }[];
  } {
    const s = this.state;
    if (s.downed || s.reloading || s.fireCooldown > 0) {
      return { fired: false, startedAutoReload: false, spawnBullets: [] };
    }
    if (s.ammo <= 0) {
      const started = this.startReload(buffs);
      return { fired: false, startedAutoReload: started, spawnBullets: [] };
    }

    const lowAmmo = s.ammo / s.maxAmmo <= 0.25;
    s.ammo -= 1;
    this.shotCounter += 1;
    s.fireCooldown = this.stats.fireIntervalSec / buffs.getFireRateMultiplier(lowAmmo);
    s.muzzleFlashTimer = 0.065;

    const muzzle = this.getMuzzleWorldPos();
    const speed = this.stats.bulletSpeed * buffs.getBulletSpeedMultiplier();
    const dmg = Math.round(this.stats.damage * buffs.getDamageMultiplier(lowAmmo));
    const maxDist = Math.round(this.stats.bulletRange * buffs.getRangeMultiplier());
    const dx = Math.cos(s.aimAngle);
    const dy = Math.sin(s.aimAngle);
    const perpX = -dy;
    const perpY = dx;
    const pierce = buffs.getPierceCount() + this.stats.pierceBonus;
    const bouncesLeft = buffs.hasRicochet() ? 1 : 0;
    const triggerMicro = buffs.hasExplosiveRounds() && this.shotCounter % 5 === 0;

    const extra = buffs.getExtraBarrels();
    const count = 1 + Math.min(2, extra);
    const spacing = 8;

    const spawnBullets = [];
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spacing;
      spawnBullets.push({
        x: muzzle.x + perpX * offset,
        y: muzzle.y + perpY * offset,
        vx: dx * speed,
        vy: dy * speed,
        damage: dmg,
        pierce,
        maxDist,
        bouncesLeft,
        isExplosiveMicro: i === 0 && triggerMicro,
      });
    }

    let startedAutoReload = false;
    if (s.ammo <= 0) {
      startedAutoReload = this.startReload(buffs);
    }

    return { fired: true, startedAutoReload, spawnBullets };
  }

  tryFireSubWeapon(): boolean {
    const s = this.state;
    if (s.downed || s.subCooldown > 0 || s.subAmmo <= 0) return false;
    s.subAmmo -= 1;
    s.subCooldown = GRENADE_COOLDOWN_SEC;
    s.muzzleFlashTimer = 0.09;
    return true;
  }

  applyKnockback(dir: Vec2, distance: number, map: KabukichoMapData): void {
    const s = this.state;
    if (s.downed || distance <= 0) return;
    const len = Math.hypot(dir.x, dir.y) || 1;
    const nx = dir.x / len;
    const ny = dir.y / len;
    const steps = 3;
    const pr = s.radius;
    for (let step = 0; step < steps; step++) {
      s.pos.x += (nx * distance) / steps;
      s.pos.y += (ny * distance) / steps;
      for (const o of map.obstacles) {
        if (
          s.pos.x + pr < o.x ||
          s.pos.x - pr > o.x + o.w ||
          s.pos.y + pr < o.y ||
          s.pos.y - pr > o.y + o.h
        ) {
          continue;
        }
        resolveCircleObstacle(s.pos, pr, o);
      }
    }
    s.pos.x = Math.max(s.radius + 48, Math.min(map.width - s.radius - 48, s.pos.x));
    s.pos.y = Math.max(s.radius + 48, Math.min(map.height - s.radius - 48, s.pos.y));
  }

  applyDamage(
    amount: number,
    buffs: BuffSystem,
    bleedoutOverrideSec?: number
  ): { downed: boolean; shieldBlocked: boolean; ignoredInvuln: boolean } {
    const s = this.state;
    if (s.downed) return { downed: false, shieldBlocked: false, ignoredInvuln: true };
    if (s.invulnTimer > 0) {
      return { downed: false, shieldBlocked: false, ignoredInvuln: true };
    }
    if (s.shieldReady) {
      s.shieldReady = false;
      s.shieldCooldown = 12.0;
      s.hitFlashTimer = 0.1;
      s.invulnTimer = 0.45;
      return { downed: false, shieldBlocked: true, ignoredInvuln: false };
    }
    const reduced = Math.max(1, Math.round(amount * buffs.getIncomingDamageMultiplier()));
    s.hp = Math.max(0, s.hp - reduced);
    s.hitFlashTimer = 0.18;
    s.invulnTimer = 0.45;
    if (s.hp <= 0) {
      s.downed = true;
      s.bleedoutTimer = bleedoutOverrideSec ?? buffs.getBleedoutDurationSec();
      s.reloading = false;
      return { downed: true, shieldBlocked: false, ignoredInvuln: false };
    }
    return { downed: false, shieldBlocked: false, ignoredInvuln: false };
  }

  forceDown(buffs: BuffSystem, bleedoutOverrideSec?: number): void {
    const s = this.state;
    s.hp = 0;
    s.downed = true;
    s.bleedoutTimer = bleedoutOverrideSec ?? buffs.getBleedoutDurationSec();
    s.reloading = false;
  }

  reviveFromAlly(hpRatio = 0.35, invulnSec = 1.5): void {
    const s = this.state;
    s.downed = false;
    s.hp = Math.max(1, Math.round(s.maxHp * hpRatio));
    s.invulnTimer = invulnSec;
    s.hitFlashTimer = 0.25;
  }

  reviveWithShockwave(buffs: BuffSystem): void {
    const s = this.state;
    s.downed = false;
    s.hp = Math.round(s.maxHp * 0.65);
    s.bleedoutTimer = buffs.getBleedoutDurationSec();
    s.hitFlashTimer = 0.25;
  }

  heal(amount: number): void {
    const s = this.state;
    if (s.downed) return;
    s.hp = Math.min(s.maxHp, s.hp + amount);
  }
}
