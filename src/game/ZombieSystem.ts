import { WORLD_HEIGHT, WORLD_WIDTH, ZOMBIE_STATS } from '../shared/constants';
import type { Vec2, ZombieType } from '../shared/types';
import { resolveCircleObstacle, type KabukichoMapData, type ZombieSpawn } from './KabukichoMap';
import { isPointInTacticalLight } from './RaycastVisibility';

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

export interface ZombieUpdateEvents {
  playerDamage: number;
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

  notifyNoise(x: number, y: number, radius: number): void {
    for (const z of this.zombies) {
      const dist = Math.hypot(z.pos.x - x, z.pos.y - y);
      const hearingMult = z.type === 'runner' ? 1.5 : z.type === 'walker' ? 1.0 : 0.8;
      if (dist <= radius * hearingMult) {
        z.alerted = true;
        z.alertTarget = { x, y };
        z.alertTimer = 5.5;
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

  update(
    dt: number,
    playerPos: Vec2,
    playerAimAngle: number,
    lightHalfAngle: number,
    lightRange: number,
    playerDowned: boolean,
    isExtractionRush: boolean,
    map: KabukichoMapData,
    shriekerExposureThreshold = 1.45
  ): ZombieUpdateEvents {
    const events: ZombieUpdateEvents = {
      playerDamage: 0,
      shriekerScreamed: [],
      killedByBurn: 0,
      killedElites: [],
      killedPositions: [],
    };

    if (isExtractionRush) {
      this.extractionRushTimer += dt;
      if (this.extractionRushTimer >= 11.5) {
        this.extractionRushTimer = 0;
        this.spawnReinforcementsAround(playerPos, 3, 680, map);
      }
    }

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.attackTimer > 0) z.attackTimer = Math.max(0, z.attackTimer - dt);
      if (z.screamCooldown > 0) z.screamCooldown = Math.max(0, z.screamCooldown - dt);
      if (z.screamRingTimer > 0) z.screamRingTimer = Math.max(0, z.screamRingTimer - dt);
      if (z.chillTimer > 0) z.chillTimer = Math.max(0, z.chillTimer - dt);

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

      const dx = playerPos.x - z.pos.x;
      const dy = playerPos.y - z.pos.y;
      const distToPlayer = Math.hypot(dx, dy);

      // Flashlight detection & Shrieker buildup (skip raycast when well outside range)
      const inLight =
        !playerDowned &&
        distToPlayer <= lightRange + 40 &&
        isPointInTacticalLight(
          z.pos,
          playerPos,
          playerAimAngle,
          lightHalfAngle,
          lightRange,
          map.obstacles
        );

      if (inLight) {
        z.alerted = true;
        z.alertTarget = { x: playerPos.x, y: playerPos.y };
        z.alertTimer = 5;

        if (z.type === 'shrieker' && z.screamCooldown <= 0) {
          z.lightExposure += dt;
          if (z.lightExposure >= shriekerExposureThreshold) {
            z.lightExposure = 0;
            z.screamCooldown = 12;
            z.screamRingTimer = 0.85;
            events.shriekerScreamed.push({ x: z.pos.x, y: z.pos.y });
            this.notifyNoise(z.pos.x, z.pos.y, 1050);
            this.spawnReinforcementsAround(z.pos, 3, 320, map);
          }
        }
      } else if (z.type === 'shrieker') {
        z.lightExposure = Math.max(0, z.lightExposure - dt * 0.6);
      }

      if (!playerDowned && distToPlayer < 220) {
        z.alerted = true;
        z.alertTarget = { x: playerPos.x, y: playerPos.y };
        z.alertTimer = 4.5;
      }

      // Movement AI
      const chillMult = z.chillTimer > 0 ? 0.65 : 1.0;
      const mapSpeedMult = map.raidConfig?.zombieSpeedMultiplier ?? 1.0;
      let vx = 0;
      let vy = 0;
      if (z.alerted) {
        const target =
          !playerDowned && (isExtractionRush || distToPlayer < 520)
            ? playerPos
            : (z.alertTarget ?? playerPos);
        const tx = target.x - z.pos.x;
        const ty = target.y - z.pos.y;
        const td = Math.hypot(tx, ty);
        if (td > z.radius + 10) {
          const speedBoost = isExtractionRush ? 1.12 : 1.0;
          vx = (tx / td) * z.speed * mapSpeedMult * speedBoost * chillMult;
          vy = (ty / td) * z.speed * mapSpeedMult * speedBoost * chillMult;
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

      z.pos.x += vx * dt;
      z.pos.y += vy * dt;

      // Soft separation between zombies (skip distant unalerted entities for 8K perf)
      if (z.alerted || distToPlayer <= 2000) {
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

      // Attack player on contact
      if (!playerDowned && distToPlayer < z.radius + 19 && z.attackTimer <= 0) {
        z.attackTimer = z.attackCooldown;
        events.playerDamage += z.damage;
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
