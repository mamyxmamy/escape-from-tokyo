import {
  AUTO_PICKUP_RADIUS,
  BAG_CAPACITY,
  MAGNET_PULL_RADIUS,
  MEDKIT_HEAL_AMOUNT,
  SAFETY_POCKET_CAPACITY,
  TIER_META,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../shared/constants';
import { createUnidentifiedLoot, rollLootTier } from '../shared/lootTables';
import type { ItemTier, UnidentifiedLoot, Vec2 } from '../shared/types';
import type { CrateSpawn } from './KabukichoMap';

export interface CrateEntity {
  id: string;
  x: number;
  y: number;
  size: number;
  kind: 'wood' | 'military' | 'syringe';
  guaranteedMinTier?: ItemTier;
  broken: boolean;
}

export type GroundDropKind = 'unidentified' | 'medkit' | 'syringe';

export interface GroundDrop {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: GroundDropKind;
  loot?: UnidentifiedLoot;
  pickupDelay: number;
  pulsePhase: number;
}

export interface LootPickupEvents {
  pickedLoot: UnidentifiedLoot[];
  healedAmount: number;
  pickedSyringe: boolean;
  bagFullWarning: boolean;
}

export class LootSystem {
  crates: CrateEntity[] = [];
  drops: GroundDrop[] = [];
  bag: UnidentifiedLoot[] = [];
  safetyPocket: UnidentifiedLoot[] = [];
  safetyPocketCapacity: number;
  autoPocketPurplePlus = true;
  cratesBroken = 0;

  private dropCounter = 1;
  private crateCounter = 1;

  constructor(safetyPocketCapacity = SAFETY_POCKET_CAPACITY) {
    this.safetyPocketCapacity = Math.max(0, safetyPocketCapacity);
  }

  loadSpawns(spawns: CrateSpawn[]): void {
    this.crates = spawns.map((s) => ({
      id: `crate_${this.crateCounter++}`,
      x: s.x,
      y: s.y,
      size: s.kind === 'military' ? 28 : 24,
      kind: s.kind,
      guaranteedMinTier: s.guaranteedMinTier,
      broken: false,
    }));
    this.drops = [];
    this.bag = [];
    this.safetyPocket = [];
    this.cratesBroken = 0;
  }

  spawnHighTierCrateNear(
    playerPos: Vec2,
    aimAngle: number,
    mapWidth = WORLD_WIDTH,
    mapHeight = WORLD_HEIGHT
  ): CrateEntity {
    const dist = 128;
    const crate: CrateEntity = {
      id: `crate_dev_${this.crateCounter++}`,
      x: Math.max(100, Math.min(mapWidth - 100, playerPos.x + Math.cos(aimAngle) * dist)),
      y: Math.max(100, Math.min(mapHeight - 100, playerPos.y + Math.sin(aimAngle) * dist)),
      size: 28,
      kind: 'military',
      guaranteedMinTier: 'purple',
      broken: false,
    };
    this.crates.push(crate);
    return crate;
  }

  markCrateBrokenByRemote(crateId: string): boolean {
    const c = this.crates.find((x) => x.id === crateId);
    if (!c || c.broken) return false;
    c.broken = true;
    return true;
  }

  breakCrate(crate: CrateEntity, bonusDropChance = 0): void {
    if (crate.broken) return;
    crate.broken = true;
    this.cratesBroken += 1;

    if (crate.kind === 'syringe') {
      this.spawnDrop(crate.x, crate.y, 'syringe');
      if (Math.random() < 0.45) {
        this.spawnDrop(crate.x + 18, crate.y - 10, 'medkit');
      }
      return;
    }

    // Spawn 1–2 unidentified aura drops
    const isMil = crate.kind === 'military';
    const minTier = crate.guaranteedMinTier ?? (isMil ? 'green' : 'white');
    const count = isMil ? (Math.random() < 0.55 ? 2 : 1) : 1;
    for (let i = 0; i < count; i++) {
      const tier = rollLootTier(minTier, isMil);
      this.spawnDrop(crate.x, crate.y, 'unidentified', createUnidentifiedLoot(tier));
    }

    // Scavenger's luck extra drop
    if (bonusDropChance > 0 && Math.random() < bonusDropChance) {
      if (Math.random() < 0.72) {
        const tier = rollLootTier(minTier, isMil);
        this.spawnDrop(crate.x, crate.y, 'unidentified', createUnidentifiedLoot(tier));
      } else {
        this.spawnDrop(crate.x, crate.y, 'medkit');
      }
    }

    // Chance for field medkit (drop-only healing) or surprise syringe
    const r = Math.random();
    if (r < (isMil ? 0.34 : 0.28)) {
      this.spawnDrop(crate.x, crate.y, 'medkit');
    } else if (r > (isMil ? 0.84 : 0.92)) {
      this.spawnDrop(crate.x, crate.y, 'syringe');
    }
  }

  spawnEliteDrop(x: number, y: number): void {
    const tier1 = rollLootTier('blue', true);
    const tier2 = rollLootTier('purple', true);
    this.spawnDrop(x, y, 'unidentified', createUnidentifiedLoot(tier1));
    this.spawnDrop(x, y, 'unidentified', createUnidentifiedLoot(tier2));
    this.spawnDrop(x, y, 'syringe');
    this.spawnDrop(x, y, 'medkit');
  }

  spawnDrop(
    x: number,
    y: number,
    kind: GroundDropKind,
    loot?: UnidentifiedLoot,
    delay = 0.22
  ): void {
    const angle = Math.random() * Math.PI * 2;
    const speed = 55 + Math.random() * 85;
    this.drops.push({
      id: `drop_${this.dropCounter++}`,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      kind,
      loot,
      pickupDelay: delay,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  update(
    dt: number,
    playerPos: Vec2,
    playerHp: number,
    playerMaxHp: number,
    isDowned: boolean,
    magnetMultiplier = 1,
    healMultiplier = 1
  ): LootPickupEvents {
    const events: LootPickupEvents = {
      pickedLoot: [],
      healedAmount: 0,
      pickedSyringe: false,
      bagFullWarning: false,
    };

    const pickupRadius = AUTO_PICKUP_RADIUS * (1 + (magnetMultiplier - 1) * 0.45);
    const magnetRadius = MAGNET_PULL_RADIUS * magnetMultiplier;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.pulsePhase += dt * 4;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= Math.pow(0.06, dt);
      d.vy *= Math.pow(0.06, dt);

      if (d.pickupDelay > 0) {
        d.pickupDelay -= dt;
        continue;
      }

      if (isDowned) continue;

      const dx = playerPos.x - d.x;
      const dy = playerPos.y - d.y;
      const dist = Math.hypot(dx, dy);

      // Medkits stay untouched on ground if HP is already full!
      if (d.kind === 'medkit' && playerHp >= playerMaxHp) {
        continue;
      }

      // Check capacity before pulling unidentified loot
      const canStoreLoot =
        d.kind !== 'unidentified' ||
        this.bag.length < BAG_CAPACITY ||
        (this.autoPocketPurplePlus &&
          d.loot &&
          TIER_META[d.loot.tier].rank >= TIER_META.purple.rank &&
          this.safetyPocket.length < this.safetyPocketCapacity);

      if (!canStoreLoot) {
        if (dist < pickupRadius) {
          events.bagFullWarning = true;
        }
        continue;
      }

      // Magnetic pull toward player
      if (dist < magnetRadius && dist > 1) {
        const pull = 340 * magnetMultiplier * dt;
        d.x += (dx / dist) * pull;
        d.y += (dy / dist) * pull;
      }

      if (dist < pickupRadius) {
        if (d.kind === 'medkit') {
          const healed = Math.min(MEDKIT_HEAL_AMOUNT * healMultiplier, playerMaxHp - playerHp);
          events.healedAmount += healed;
          this.drops.splice(i, 1);
        } else if (d.kind === 'syringe') {
          events.pickedSyringe = true;
          this.drops.splice(i, 1);
        } else if (d.kind === 'unidentified' && d.loot) {
          this.storeLootItem(d.loot);
          events.pickedLoot.push(d.loot);
          this.drops.splice(i, 1);
        }
      }
    }

    return events;
  }

  storeLootItem(item: UnidentifiedLoot): 'pocket' | 'bag' | 'full' {
    const isPurpleOrHigher = TIER_META[item.tier].rank >= TIER_META.purple.rank;
    if (
      this.autoPocketPurplePlus &&
      isPurpleOrHigher &&
      this.safetyPocket.length < this.safetyPocketCapacity
    ) {
      item.inSafetyPocket = true;
      this.safetyPocket.push(item);
      return 'pocket';
    }
    if (this.bag.length < BAG_CAPACITY) {
      item.inSafetyPocket = false;
      this.bag.push(item);
      return 'bag';
    }
    return 'full';
  }

  moveToSafetyPocket(uid: string): boolean {
    if (this.safetyPocket.length >= this.safetyPocketCapacity) return false;
    const idx = this.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return false;
    const [item] = this.bag.splice(idx, 1);
    item.inSafetyPocket = true;
    this.safetyPocket.push(item);
    return true;
  }

  moveToBag(uid: string): boolean {
    if (this.bag.length >= BAG_CAPACITY) return false;
    const idx = this.safetyPocket.findIndex((i) => i.uid === uid);
    if (idx < 0) return false;
    const [item] = this.safetyPocket.splice(idx, 1);
    item.inSafetyPocket = false;
    this.bag.push(item);
    return true;
  }

  dropItemToGround(uid: string, playerPos: Vec2): boolean {
    let idx = this.bag.findIndex((i) => i.uid === uid);
    let item: UnidentifiedLoot | undefined;
    if (idx >= 0) {
      item = this.bag.splice(idx, 1)[0];
    } else {
      idx = this.safetyPocket.findIndex((i) => i.uid === uid);
      if (idx >= 0) item = this.safetyPocket.splice(idx, 1)[0];
    }
    if (!item) return false;
    item.inSafetyPocket = false;
    this.spawnDrop(playerPos.x, playerPos.y, 'unidentified', item, 2.2);
    return true;
  }

  getHighestTierUnbrokenCrate(from: Vec2): CrateEntity | null {
    let best: CrateEntity | null = null;
    let bestScore = -1;
    let bestDist = Infinity;

    for (const c of this.crates) {
      if (c.broken) continue;
      if (c.kind !== 'military' && c.kind !== 'syringe') continue;
      const tierScore =
        c.kind === 'syringe'
          ? 2.5
          : c.guaranteedMinTier
            ? TIER_META[c.guaranteedMinTier].rank + 1
            : 2;
      const dist = Math.hypot(c.x - from.x, c.y - from.y);
      if (tierScore > bestScore || (tierScore === bestScore && dist < bestDist)) {
        best = c;
        bestScore = tierScore;
        bestDist = dist;
      }
    }
    return best;
  }

  getAllUnidentifiedCount(): number {
    return this.bag.length + this.safetyPocket.length;
  }
}
