import { ALL_BUFF_IDS, BUFF_DEFINITIONS } from '../shared/buffs';
import { BUFF_SELECT_DURATION_SEC, DOWNED_BLEEDOUT_SEC } from '../shared/constants';
import type { BuffDefinition, BuffId } from '../shared/types';

function createEmptyStacks(): Record<BuffId, number> {
  const rec = {} as Record<BuffId, number>;
  for (const id of ALL_BUFF_IDS) {
    rec[id] = 0;
  }
  return rec;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class BuffSystem {
  private stacks: Record<BuffId, number> = createEmptyStacks();
  private pendingChoices: BuffDefinition[] | null = null;
  private selectionTimer = 0;
  private shockwaveCharge = 0;

  getStacks(id: BuffId): number {
    return this.stacks[id] ?? 0;
  }

  getActiveBadges(): { id: BuffId; name: string; count: number; rare: boolean; unique: boolean }[] {
    return ALL_BUFF_IDS.filter((id) => {
      if (id === 'shockwave_revive') return this.shockwaveCharge > 0;
      return this.stacks[id] > 0;
    }).map((id) => {
      const def = BUFF_DEFINITIONS[id];
      return {
        id,
        name: def.name,
        count: id === 'shockwave_revive' ? this.shockwaveCharge : this.stacks[id],
        rare: def.rarity === 'rare',
        unique: !def.stackable,
      };
    });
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
    // Strictly exclude any buff that has reached its maxStacks (all non-stackable uniques have maxStacks = 1)
    const eligible = ALL_BUFF_IDS.filter((id) => this.stacks[id] < BUFF_DEFINITIONS[id].maxStacks);
    if (eligible.length === 0) {
      this.pendingChoices = null;
      this.selectionTimer = 0;
      return [];
    }

    const eligibleCommons = shuffle(eligible.filter((id) => BUFF_DEFINITIONS[id].rarity === 'common'));
    const eligibleRares = shuffle(eligible.filter((id) => BUFF_DEFINITIONS[id].rarity === 'rare'));

    const chosen: BuffId[] = [];
    const targetCount = Math.min(3, eligible.length);

    let desiredRares = 0;
    if (eligibleRares.length > 0) {
      if (forceIncludeRare) {
        desiredRares = Math.random() < 0.35 && eligibleRares.length >= 2 ? 2 : 1;
      } else {
        const r = Math.random();
        if (r < 0.15 && eligibleRares.length >= 2) desiredRares = 2;
        else if (r < 0.55) desiredRares = 1;
      }
    }

    for (let i = 0; i < desiredRares && chosen.length < targetCount && i < eligibleRares.length; i++) {
      chosen.push(eligibleRares[i]);
    }

    for (const c of eligibleCommons) {
      if (chosen.length >= targetCount) break;
      chosen.push(c);
    }

    // Backfill from remaining rares if commons are exhausted
    for (const r of eligibleRares) {
      if (chosen.length >= targetCount) break;
      if (!chosen.includes(r)) chosen.push(r);
    }

    this.pendingChoices = shuffle(chosen).map((id) => BUFF_DEFINITIONS[id]);
    this.selectionTimer = BUFF_SELECT_DURATION_SEC;
    return this.pendingChoices;
  }

  pickBuff(id: BuffId): BuffDefinition | null {
    if (!this.pendingChoices?.some((c) => c.id === id)) return null;
    const def = BUFF_DEFINITIONS[id];
    this.stacks[id] = Math.min(def.maxStacks, this.stacks[id] + 1);
    if (id === 'shockwave_revive') {
      this.shockwaveCharge = 1;
    }
    this.pendingChoices = null;
    this.selectionTimer = 0;
    return def;
  }

  // ===== Stat Multipliers & Unique Flags =====

  getBulletSpeedMultiplier(): number {
    return 1 + this.stacks.bullet_speed * 0.3 + this.stacks.long_barrel * 0.15;
  }

  getFireRateMultiplier(lowAmmo = false): number {
    const base = 1 + this.stacks.bullet_speed * 0.12 + this.stacks.rapid_bolt * 0.18;
    return lowAmmo && this.stacks.last_stand_mag > 0 ? base * 1.15 : base;
  }

  getDamageMultiplier(lowAmmo = false): number {
    let mult = 1 + this.stacks.hollow_point * 0.18 + (this.stacks.armor_piercing > 0 ? 0.12 : 0);
    if (lowAmmo && this.stacks.last_stand_mag > 0) mult *= 1.45;
    return mult;
  }

  getRangeMultiplier(): number {
    return 1 + this.stacks.long_barrel * 0.25;
  }

  getReloadTimeMultiplier(lowHp = false): number {
    let mult = Math.pow(0.76, this.stacks.sleight_of_hand);
    if (lowHp && this.stacks.adrenaline_rush > 0) mult *= 0.75;
    return Math.max(0.32, mult);
  }

  getMoveSpeedMultiplier(lowHp = false): number {
    let mult = 1 + this.stacks.move_speed * 0.14;
    if (lowHp && this.stacks.adrenaline_rush > 0) mult += 0.28;
    return mult;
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

  getCritChance(): number {
    return Math.min(0.65, this.stacks.critical_eye * 0.15);
  }

  hasArmorPiercing(): boolean {
    return this.stacks.armor_piercing > 0;
  }

  hasRicochet(): boolean {
    return this.stacks.ricochet_rounds > 0;
  }

  hasIncendiary(): boolean {
    return this.stacks.incendiary_rounds > 0;
  }

  hasCryo(): boolean {
    return this.stacks.cryo_rounds > 0;
  }

  hasExplosiveRounds(): boolean {
    return this.stacks.explosive_rounds > 0;
  }

  hasClusterGrenade(): boolean {
    return this.stacks.cluster_grenade > 0;
  }

  hasShrapnelKill(): boolean {
    return this.stacks.shrapnel_kill > 0;
  }

  hasLastStandMag(): boolean {
    return this.stacks.last_stand_mag > 0;
  }

  hasReloadBurst(): boolean {
    return this.stacks.tactical_reload_burst > 0;
  }

  hasVampiric(): boolean {
    return this.stacks.vampiric_rounds > 0;
  }

  hasEmergencyShield(): boolean {
    return this.stacks.emergency_shield > 0;
  }

  hasAdrenalineRush(): boolean {
    return this.stacks.adrenaline_rush > 0;
  }

  hasBleedoutStabilizer(): boolean {
    return this.stacks.bleedout_stabilizer > 0;
  }

  getBleedoutDurationSec(): number {
    return this.stacks.bleedout_stabilizer > 0 ? 18 : DOWNED_BLEEDOUT_SEC;
  }

  hasHighTierDetector(): boolean {
    return this.stacks.high_tier_detector > 0;
  }

  hasNightVision(): boolean {
    return this.stacks.night_vision > 0;
  }

  hasSuppressor(): boolean {
    return this.stacks.suppressor_rig > 0;
  }

  getGunshotNoiseMultiplier(): number {
    return this.stacks.suppressor_rig > 0 ? 0.45 : 1.0;
  }

  hasShriekerJammer(): boolean {
    return this.stacks.shrieker_jammer > 0;
  }

  getShriekerExposureThreshold(): number {
    return this.stacks.shrieker_jammer > 0 ? 1.45 * 2.2 : 1.45;
  }

  hasScavengerLuck(): boolean {
    return this.stacks.scavenger_luck > 0;
  }

  getBlastRadiusMultiplier(): number {
    return 1 + this.stacks.blast_radius * 0.22;
  }

  getBlastDamageMultiplier(): number {
    return 1 + this.stacks.blast_radius * 0.25;
  }

  getHealMultiplier(): number {
    return 1 + this.stacks.field_medic * 0.3;
  }

  getIncomingDamageMultiplier(): number {
    return Math.max(0.42, Math.pow(0.86, this.stacks.damage_reduction));
  }

  getLightRangeMultiplier(): number {
    return 1 + this.stacks.wide_flashlight * 0.22;
  }

  getLightAngleMultiplier(): number {
    return 1 + this.stacks.wide_flashlight * 0.18;
  }

  getMagnetMultiplier(): number {
    return 1 + this.stacks.loot_magnet * 0.55;
  }

  getHeavyDamageMultiplier(): number {
    return 1 + this.stacks.elite_hunter * 0.35;
  }

  reset(): void {
    this.stacks = createEmptyStacks();
    this.pendingChoices = null;
    this.selectionTimer = 0;
    this.shockwaveCharge = 0;
  }
}
