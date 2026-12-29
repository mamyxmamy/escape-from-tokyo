import {
  BASE_LIGHT_HALF_ANGLE,
  BASE_LIGHT_RANGE,
  BULLET_DAMAGE,
  BULLET_RANGE,
  BULLET_SPEED,
  DOWNED_BLEEDOUT_SEC,
  FIRE_INTERVAL_SEC,
  GRENADE_COOLDOWN_SEC,
  INITIAL_SUB_AMMO,
  MAGAZINE_SIZE,
  PLAYER_BASE_SPEED,
  PLAYER_MAX_HP,
  PLAYER_RADIUS,
  RELOAD_TIME_SEC,
} from '../shared/constants';
import type { Vec2 } from '../shared/types';
import type { BuffSystem } from './BuffSystem';
import { resolveCircleRect, type KabukichoMapData } from './KabukichoMap';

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
  fireCooldown: number;
  subAmmo: number;
  subCooldown: number;
  muzzleFlashTimer: number;
  hitFlashTimer: number;
  downed: boolean;
  bleedoutTimer: number;
  lightRange: number;
  lightHalfAngle: number;
}

export class PlayerController {
  readonly state: PlayerState;

  constructor(spawn: Vec2) {
    this.state = {
      pos: { x: spawn.x, y: spawn.y },
      aimAngle: -Math.PI / 2,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      radius: PLAYER_RADIUS,
      ammo: MAGAZINE_SIZE,
      maxAmmo: MAGAZINE_SIZE,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0,
      subAmmo: INITIAL_SUB_AMMO,
      subCooldown: 0,
      muzzleFlashTimer: 0,
      hitFlashTimer: 0,
      downed: false,
      bleedoutTimer: DOWNED_BLEEDOUT_SEC,
      lightRange: BASE_LIGHT_RANGE,
      lightHalfAngle: BASE_LIGHT_HALF_ANGLE,
    };
  }

  getMuzzleWorldPos(): Vec2 {
    const offset = 24;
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
  ): void {
    const s = this.state;
    if (s.muzzleFlashTimer > 0) s.muzzleFlashTimer = Math.max(0, s.muzzleFlashTimer - dt);
    if (s.hitFlashTimer > 0) s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
    if (s.fireCooldown > 0) s.fireCooldown = Math.max(0, s.fireCooldown - dt);
    if (s.subCooldown > 0) s.subCooldown = Math.max(0, s.subCooldown - dt);

    if (s.downed) {
      s.bleedoutTimer = Math.max(0, s.bleedoutTimer - dt);
      return;
    }

    // Move
    const speed = PLAYER_BASE_SPEED * buffs.getMoveSpeedMultiplier();
    s.pos.x += moveX * speed * dt;
    s.pos.y += moveY * speed * dt;

    // Collide with walls & obstacles
    for (const o of map.obstacles) {
      resolveCircleRect(s.pos, s.radius, o);
    }
    s.pos.x = Math.max(s.radius + 44, Math.min(map.width - s.radius - 44, s.pos.x));
    s.pos.y = Math.max(s.radius + 44, Math.min(map.height - s.radius - 44, s.pos.y));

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
    if (s.reloading) {
      s.reloadTimer -= dt;
      if (s.reloadTimer <= 0) {
        s.reloading = false;
        s.reloadTimer = 0;
        s.ammo = s.maxAmmo;
      }
    }
  }

  startReload(): boolean {
    const s = this.state;
    if (s.downed || s.reloading || s.ammo >= s.maxAmmo) return false;
    s.reloading = true;
    s.reloadTimer = RELOAD_TIME_SEC;
    return true;
  }

  tryFireBullet(buffs: BuffSystem): {
    fired: boolean;
    startedAutoReload: boolean;
    spawnBullets: { x: number; y: number; vx: number; vy: number; damage: number; pierce: number; maxDist: number }[];
  } {
    const s = this.state;
    if (s.downed || s.reloading || s.fireCooldown > 0) {
      return { fired: false, startedAutoReload: false, spawnBullets: [] };
    }
    if (s.ammo <= 0) {
      const started = this.startReload();
      return { fired: false, startedAutoReload: started, spawnBullets: [] };
    }

    s.ammo -= 1;
    s.fireCooldown = FIRE_INTERVAL_SEC / buffs.getFireRateMultiplier();
    s.muzzleFlashTimer = 0.065;

    const muzzle = this.getMuzzleWorldPos();
    const speed = BULLET_SPEED * buffs.getBulletSpeedMultiplier();
    const dx = Math.cos(s.aimAngle);
    const dy = Math.sin(s.aimAngle);
    const perpX = -dy;
    const perpY = dx;
    const pierce = buffs.getPierceCount();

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
        damage: BULLET_DAMAGE,
        pierce,
        maxDist: BULLET_RANGE,
      });
    }

    let startedAutoReload = false;
    if (s.ammo <= 0) {
      startedAutoReload = this.startReload();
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

  applyDamage(amount: number): boolean {
    const s = this.state;
    if (s.downed) return false;
    s.hp = Math.max(0, s.hp - amount);
    s.hitFlashTimer = 0.16;
    if (s.hp <= 0) {
      s.downed = true;
      s.bleedoutTimer = DOWNED_BLEEDOUT_SEC;
      s.reloading = false;
      return true;
    }
    return false;
  }

  forceDown(): void {
    const s = this.state;
    s.hp = 0;
    s.downed = true;
    s.bleedoutTimer = DOWNED_BLEEDOUT_SEC;
    s.reloading = false;
  }

  reviveWithShockwave(): void {
    const s = this.state;
    s.downed = false;
    s.hp = Math.round(s.maxHp * 0.65);
    s.bleedoutTimer = DOWNED_BLEEDOUT_SEC;
    s.hitFlashTimer = 0.25;
  }

  heal(amount: number): void {
    const s = this.state;
    if (s.downed) return;
    s.hp = Math.min(s.maxHp, s.hp + amount);
  }
}
