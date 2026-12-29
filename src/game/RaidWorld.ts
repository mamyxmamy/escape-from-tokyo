import { soundManager } from '../audio/SoundManager';
import {
  EXPLORATION_DURATION_SEC,
  EXTRACTION_DURATION_SEC,
  EXTRACTION_RADIUS,
  FULTON_LAUNCH_DURATION_SEC,
  GRENADE_FUSE_SEC,
  GRENADE_SPEED,
  RADIO_PING_META,
  TIER_META,
} from '../shared/constants';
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
import { buildKabukichoMap, pointInRect, type KabukichoMapData } from './KabukichoMap';
import { LootSystem } from './LootSystem';
import { PlayerController } from './PlayerController';
import { castSingleRay } from './RaycastVisibility';
import { ZombieSystem } from './ZombieSystem';
import type { InputSnapshot } from '../core/InputManager';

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
  hitIds: Set<string>;
}

export interface GrenadeEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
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

export class RaidWorld {
  readonly area: AreaDefinition;
  readonly map: KabukichoMapData;
  readonly player: PlayerController;
  readonly zombies: ZombieSystem;
  readonly loot: LootSystem;
  readonly buffs: BuffSystem;
  readonly loadoutStats: WeaponComputedStats;

  phase: RaidPhase = 'exploration';
  elapsedSec = 0;
  phaseTimerSec = EXPLORATION_DURATION_SEC;
  extractionPoint: Vec2 | null = null;
  extractionRadius = EXTRACTION_RADIUS;
  fultonTimer = 0;
  fultonLaunchOrigin: Vec2 = { x: 0, y: 0 };

  bullets: BulletEntity[] = [];
  grenades: GrenadeEntity[] = [];
  explosions: ExplosionEffect[] = [];
  casings: ShellCasing[] = [];
  sparks: SparkParticle[] = [];
  pings: RadioPingEffect[] = [];
  floatingTexts: FloatingText[] = [];

  cameraPos: Vec2;
  shakeAmount = 0;
  announcement: { text: string; tone: 'normal' | 'warning' | 'extract' | 'radio'; timer: number } | null =
    null;
  detectedCrateId: string | null = null;
  laserHitPoint: Vec2 = { x: 0, y: 0 };

  private onComplete?: (summary: RaidResultSummary) => void;
  private bagFullCooldown = 0;
  private pausedForBag = false;

  constructor(
    area: AreaDefinition,
    loadoutStats: WeaponComputedStats,
    onComplete?: (summary: RaidResultSummary) => void
  ) {
    this.area = area;
    this.loadoutStats = loadoutStats;
    this.onComplete = onComplete;
    this.map = buildKabukichoMap();
    this.player = new PlayerController(this.map.playerSpawn, loadoutStats);
    this.zombies = new ZombieSystem();
    this.loot = new LootSystem(loadoutStats.safetyPocketCapacity);
    this.buffs = new BuffSystem();

    this.zombies.loadSpawns(this.map.zombieSpawns);
    this.loot.loadSpawns(this.map.crateSpawns);

    this.cameraPos = { x: this.player.state.pos.x, y: this.player.state.pos.y };
    this.showAnnouncement(
      loadoutStats.safetyPocketCapacity > 0
        ? '歌舞伎町封鎖区域に降下。物資箱を破壊し脱出に備えろ。'
        : '⚠ 安全ベスト未装着！死亡時は全ロストします。慎重に脱出せよ。',
      loadoutStats.safetyPocketCapacity > 0 ? 'normal' : 'warning',
      5.0
    );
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
    return '歌舞伎町封鎖区域';
  }

  sendRadioPing(type: RadioPingType): void {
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
    if (id === 'sub_ammo') {
      this.player.state.subAmmo += 1;
    }
    const prefix = autoPicked ? '時間切れ自動選択' : '強化取得';
    if (id === 'high_tier_detector') {
      const target = this.loot.getHighestTierUnbrokenCrate(this.player.state.pos);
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
    this.player.reviveWithShockwave();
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
    this.zombies.knockbackAll(this.player.state.pos, 260, 145);
    this.showAnnouncement('衝撃波復帰発動！周囲の脅威を排除！', 'extract', 3.2);
    return true;
  }

  // DEV panel helpers (for touch-only testing)
  devSkipToExtraction(): void {
    if (this.phase === 'exploration') {
      this.startExtractionPhase();
    } else if (this.extractionPoint) {
      this.showAnnouncement('回収フェーズ進行中：緑の回収サークルへ向かってください', 'extract', 3);
    }
  }

  devForceBuffOffer(): void {
    soundManager.playSyringe();
    this.buffs.triggerOffer(true);
    this.showAnnouncement('強化トリガー発生：3択バフを選択してください', 'normal', 3);
  }

  devSpawnHighTierCrate(): void {
    const c = this.loot.spawnHighTierCrateNear(this.player.state.pos, this.player.state.aimAngle);
    this.detectedCrateId = c.id;
    soundManager.playUiClick();
    this.showAnnouncement('高ティア軍用箱を前方にスポーン（1発破壊で紫〜金出現）', 'normal', 3.2);
  }

  devForceDown(): void {
    if (this.phase === 'fulton_launch' || this.phase === 'complete') return;
    this.player.forceDown();
    this.phase = 'downed';
    this.showAnnouncement('ダウン状態発生：出血カウントダウン開始', 'warning', 3.5);
  }

  private startExtractionPhase(): void {
    this.phase = 'extraction';
    this.phaseTimerSec = EXTRACTION_DURATION_SEC;

    // Pick a candidate far from the player
    const p = this.player.state.pos;
    const sorted = [...this.map.extractionCandidates].sort(
      (a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y)
    );
    this.extractionPoint = { ...sorted[0] };
    this.zombies.triggerExtractionAlert(p);
    soundManager.playExtractionAlert();
    this.showAnnouncement(
      '回収ポイントが定義されました。90秒以内に回収ポイントへ向かってください',
      'extract',
      6.0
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
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 28);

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
    if (this.phase === 'exploration') {
      this.phaseTimerSec -= dt;
      if (this.phaseTimerSec <= 0) {
        this.startExtractionPhase();
      }
    } else if (this.phase === 'extraction') {
      this.phaseTimerSec -= dt;
      if (this.phaseTimerSec <= 0) {
        const inside =
          this.extractionPoint &&
          Math.hypot(
            this.player.state.pos.x - this.extractionPoint.x,
            this.player.state.pos.y - this.extractionPoint.y
          ) <= this.extractionRadius;
        if (inside && !this.player.state.downed) {
          this.finalizeRaid('extracted');
        } else {
          this.startFultonOrKia();
        }
        return;
      }
    }

    const moveX = this.pausedForBag ? 0 : input.moveX;
    const moveY = this.pausedForBag ? 0 : input.moveY;
    this.player.updateMovementAndAim(
      dt,
      moveX,
      moveY,
      this.pausedForBag ? null : input.aimDir,
      this.pausedForBag ? null : input.aimWorldTarget,
      this.map,
      this.buffs
    );

    // Downed bleedout handling
    if (this.player.state.downed) {
      if (this.phase !== 'downed') this.phase = 'downed';
      // Auto-trigger shockwave revive right before bleedout ends if player didn't tap manually
      if (this.player.state.bleedoutTimer <= 0.7 && this.buffs.hasShockwaveRevive()) {
        this.triggerShockwaveRevive();
      } else if (this.player.state.bleedoutTimer <= 0) {
        this.startFultonOrKia();
        return;
      }
    } else {
      // Combat controls (blocked while Bag Modal is open)
      if (!this.pausedForBag) {
        if (input.reloadQueued && this.player.startReload()) {
          soundManager.playReload();
        }
        if (input.firing) {
          const res = this.player.tryFireBullet(this.buffs);
          if (res.fired) {
            soundManager.playGunshot(this.buffs.isTwinBarrel());
            this.shakeAmount = Math.max(this.shakeAmount, 2.2);
            this.zombies.notifyNoise(this.player.state.pos.x, this.player.state.pos.y, 520);
            for (const b of res.spawnBullets) {
              this.bullets.push({
                x: b.x,
                y: b.y,
                prevX: b.x,
                prevY: b.y,
                vx: b.vx,
                vy: b.vy,
                damage: b.damage,
                distTraveled: 0,
                maxDist: b.maxDist,
                pierceLeft: b.pierce,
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
          }
        }
        if (input.fireSubQueued && this.player.tryFireSubWeapon()) {
          soundManager.playGrenadeLaunch();
          const m = this.player.getMuzzleWorldPos();
          this.grenades.push({
            x: m.x,
            y: m.y,
            vx: Math.cos(this.player.state.aimAngle) * GRENADE_SPEED,
            vy: Math.sin(this.player.state.aimAngle) * GRENADE_SPEED,
            fuse: GRENADE_FUSE_SEC,
          });
          this.zombies.notifyNoise(m.x, m.y, 700);
          this.shakeAmount = Math.max(this.shakeAmount, 4.5);
        }
      }

      // Check immediate extraction when living solo player enters green zone
      if (this.extractionPoint) {
        const distToEx = Math.hypot(
          this.player.state.pos.x - this.extractionPoint.x,
          this.player.state.pos.y - this.extractionPoint.y
        );
        if (distToEx <= this.extractionRadius - 12) {
          this.finalizeRaid('extracted');
          return;
        }
      }
    }

    // Laser sight endpoint raycast
    const muzzle = this.player.getMuzzleWorldPos();
    const laserDir = {
      x: Math.cos(this.player.state.aimAngle),
      y: Math.sin(this.player.state.aimAngle),
    };
    const laserHit = castSingleRay(muzzle, laserDir, 600, this.map.obstacles);
    this.laserHitPoint = { x: laserHit.x, y: laserHit.y };

    // Update bullets
    this.updateBullets(dt);

    // Update grenades
    this.updateGrenades(dt);

    // Update zombies
    const zEvents = this.zombies.update(
      dt,
      this.player.state.pos,
      this.player.state.aimAngle,
      this.player.state.lightHalfAngle,
      this.player.state.lightRange,
      this.player.state.downed,
      this.phase === 'extraction',
      this.map
    );
    if (zEvents.playerDamage > 0) {
      this.shakeAmount = Math.max(this.shakeAmount, 7);
      const justDowned = this.player.applyDamage(zEvents.playerDamage);
      if (justDowned) {
        this.phase = 'downed';
        this.showAnnouncement('HP 0 — ダウン状態！出血カウントダウン開始', 'warning', 4);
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
      this.player.state.downed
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
      this.buffs.triggerOffer(false);
      this.showAnnouncement('強化シリンジ回収：3択バフが出現！', 'normal', 3.2);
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

      // Hit map obstacle
      let hitWall = false;
      for (const o of this.map.obstacles) {
        if (pointInRect({ x: b.x, y: b.y }, o)) {
          hitWall = true;
          this.spawnSparks(b.x, b.y, 0xfbbf24, 4);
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
          this.loot.breakCrate(c);
          soundManager.playCrateBreak();
          this.spawnSparks(c.x, c.y, c.kind === 'military' ? 0x60a5fa : 0xd97706, 9);
          brokeCrate = true;
          break;
        }
      }
      if (brokeCrate && b.pierceLeft <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Hit zombies
      let removeBullet = false;
      for (let zi = this.zombies.zombies.length - 1; zi >= 0; zi--) {
        const z = this.zombies.zombies[zi];
        if (b.hitIds.has(z.id)) continue;
        if (Math.hypot(b.x - z.pos.x, b.y - z.pos.y) <= z.radius + 5) {
          b.hitIds.add(z.id);
          const hitPos = { x: b.prevX, y: b.prevY };
          const res = this.zombies.damageZombie(z, b.damage, hitPos, false);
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
            this.spawnSparks(b.x, b.y, 0xef4444, 5);
          }
          if (res.killed && z.type === 'elite') {
            this.loot.spawnEliteDrop(z.pos.x, z.pos.y);
            this.showAnnouncement('エリート変異体撃破！高ティア未鑑定品ドロップ！', 'extract', 3.5);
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
          if (pointInRect({ x: g.x, y: g.y }, o)) {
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
        this.detonateGrenade(g.x, g.y);
        this.grenades.splice(i, 1);
      }
    }
  }

  private detonateGrenade(x: number, y: number): void {
    soundManager.playExplosion();
    this.shakeAmount = 14;
    const blastR = this.loadoutStats.grenadeBlastRadius;
    const blastDmg = this.loadoutStats.grenadeDamage;
    this.explosions.push({
      x,
      y,
      radius: blastR,
      age: 0,
      maxAge: 0.45,
      color: 0xf97316,
    });
    this.spawnSparks(x, y, 0xfbbf24, 18);

    // Break nearby crates
    for (const c of this.loot.crates) {
      if (!c.broken && Math.hypot(c.x - x, c.y - y) <= blastR) {
        this.loot.breakCrate(c);
        soundManager.playCrateBreak();
      }
    }

    // Blast damage bypasses Riot shields!
    for (let zi = this.zombies.zombies.length - 1; zi >= 0; zi--) {
      const z = this.zombies.zombies[zi];
      const dist = Math.hypot(z.pos.x - x, z.pos.y - y);
      if (dist <= blastR + z.radius) {
        const falloff = 1 - (dist / (blastR + z.radius)) * 0.35;
        const res = this.zombies.damageZombie(z, Math.round(blastDmg * falloff), { x, y }, true);
        if (res.killed && z.type === 'elite') {
          this.loot.spawnEliteDrop(z.pos.x, z.pos.y);
          this.showAnnouncement('エリート変異体撃破！高ティア未鑑定品ドロップ！', 'extract', 3.5);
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
  }
}
