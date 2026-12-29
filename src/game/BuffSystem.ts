import { BUFF_DEFINITIONS, BUFF_SELECT_DURATION_SEC } from '../shared/constants';
import type { BuffDefinition, BuffId } from '../shared/types';

export class BuffSystem {
  private stacks: Record<BuffId, number> = {
    bullet_speed: 0,
    twin_barrel: 0,
    piercing: 0,
    move_speed: 0,
    sub_ammo: 0,
    high_tier_detector: 0,
    shockwave_revive: 0,
  };

  private pendingChoices: BuffDefinition[] | null = null;
  private selectionTimer = 0;
  private shockwaveCharge = 0;

  getStacks(id: BuffId): number {
    return this.stacks[id];
  }

  getActiveBadges(): { id: BuffId; name: string; count: number; rare: boolean }[] {
    return (Object.keys(this.stacks) as BuffId[])
      .filter((id) => {
        if (id === 'shockwave_revive') return this.shockwaveCharge > 0;
        return this.stacks[id] > 0;
      })
      .map((id) => ({
        id,
        name: BUFF_DEFINITIONS[id].name,
        count: id === 'shockwave_revive' ? this.shockwaveCharge : this.stacks[id],
        rare: BUFF_DEFINITIONS[id].rarity === 'rare',
      }));
  }

  getPendingChoices(): BuffDefinition[] | null {
    return this.pendingChoices;
  }

  isSelecting(): boolean {
    return this.pendingChoices !== null && this.pendingChoices.length > 0;
  }

  getSelectionTimer(): number {
    return this.selectionTimer;
  }

  tickSelection(dt: number): BuffId | null {
    if (!this.pendingChoices || this.pendingChoices.length === 0) return null;
    this.selectionTimer = Math.max(0, this.selectionTimer - dt);
    if (this.selectionTimer <= 0) {
      const rare = this.pendingChoices.find((c) => c.rarity === 'rare');
      return (rare ?? this.pendingChoices[0]).id;
    }
    return null;
  }

  hasShockwaveRevive(): boolean {
    return this.shockwaveCharge > 0;
  }

  consumeShockwaveRevive(): boolean {
    if (this.shockwaveCharge <= 0) return false;
    this.shockwaveCharge -= 1;
    return true;
  }

  triggerOffer(forceIncludeRare = false): BuffDefinition[] {
    const commons: BuffId[] = [
      'bullet_speed',
      'twin_barrel',
      'piercing',
      'move_speed',
      'sub_ammo',
    ];
    const rares: BuffId[] = ['high_tier_detector', 'shockwave_revive'];

    const pool = new Set<BuffId>();
    if (forceIncludeRare || Math.random() < 0.42) {
      const pickedRare = rares[Math.floor(Math.random() * rares.length)];
      pool.add(pickedRare);
    }

    const shuffled = [...commons].sort(() => Math.random() - 0.5);
    for (const c of shuffled) {
      if (pool.size >= 3) break;
      pool.add(c);
    }

    this.pendingChoices = Array.from(pool).map((id) => BUFF_DEFINITIONS[id]);
    this.selectionTimer = BUFF_SELECT_DURATION_SEC;
    return this.pendingChoices;
  }

  pickBuff(id: BuffId): BuffDefinition | null {
    if (!this.pendingChoices?.some((c) => c.id === id)) return null;
    this.stacks[id] += 1;
    if (id === 'shockwave_revive') {
      this.shockwaveCharge = 1;
    }
    this.pendingChoices = null;
    this.selectionTimer = 0;
    return BUFF_DEFINITIONS[id];
  }

  getBulletSpeedMultiplier(): number {
    return 1 + this.stacks.bullet_speed * 0.35;
  }

  getFireRateMultiplier(): number {
    return 1 + this.stacks.bullet_speed * 0.14;
  }

  getMoveSpeedMultiplier(): number {
    return 1 + this.stacks.move_speed * 0.15;
  }

  isTwinBarrel(): boolean {
    return this.stacks.twin_barrel > 0;
  }

  getExtraBarrels(): number {
    return this.stacks.twin_barrel;
  }

  getPierceCount(): number {
    return this.stacks.piercing;
  }

  hasHighTierDetector(): boolean {
    return this.stacks.high_tier_detector > 0;
  }

  reset(): void {
    this.stacks = {
      bullet_speed: 0,
      twin_barrel: 0,
      piercing: 0,
      move_speed: 0,
      sub_ammo: 0,
      high_tier_detector: 0,
      shockwave_revive: 0,
    };
    this.pendingChoices = null;
    this.selectionTimer = 0;
    this.shockwaveCharge = 0;
  }
}
