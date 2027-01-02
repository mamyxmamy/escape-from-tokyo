export type SceneId = 'title' | 'base' | 'tokyo-map' | 'raid' | 'result';

export type ItemTier = 'white' | 'green' | 'blue' | 'purple' | 'gold';

export type WeaponModSlot = 'muzzle' | 'sight' | 'magazine' | 'light' | 'subweapon';

export type LootCategory = WeaponModSlot | 'blueprint';

export interface LootTemplate {
  id: string;
  tier: ItemTier;
  name: string;
  category: LootCategory;
  valueYen: number;
  description: string;
}

export interface UnidentifiedLoot {
  uid: string;
  tier: ItemTier;
  appraisedTemplateId: string;
  inSafetyPocket: boolean;
}

export type AffixStatKey =
  | 'damagePct'
  | 'bulletSpeedPct'
  | 'bulletRangePct'
  | 'rofPct'
  | 'magBonus'
  | 'reloadReductionPct'
  | 'lightRangePct'
  | 'lightAnglePct'
  | 'grenadeDamagePct'
  | 'grenadeRadiusPct'
  | 'subAmmoBonus'
  | 'pierceBonus'
  | 'valueBonusPct';

export type AffixRollGrade = 'low' | 'mid' | 'high' | 'max';

export type QualityRank = 'C' | 'B' | 'A' | 'S';

export interface ItemAffix {
  stat: AffixStatKey;
  label: string;
  value: number;
  unit: '%' | '発' | '';
  isReduction?: boolean;
  grade: AffixRollGrade;
  minVal: number;
  maxVal: number;
}

export interface AppraisedItem {
  uid: string;
  tier: ItemTier;
  name: string;
  category: LootCategory;
  valueYen: number;
  description: string;
  savedViaFulton: boolean;
  affixes?: ItemAffix[];
  rollQuality?: number;
  rerollCount?: number;
}

export type VestId = 'none' | 'fulton_2' | 'fulton_3';

export type EquippedMods = Record<WeaponModSlot, string | null>;

export type FacilityId = 'stash' | 'antenna' | 'workbench' | 'fultonPort';

export type FacilityLevels = Record<FacilityId, number>;

export interface PlayerStatsSummary {
  totalKills: number;
  eliteKills: number;
  cratesBroken: number;
  extractions: number;
  raidsPlayed: number;
}

export interface PlayerProfile {
  version: 1;
  yen: number;
  scrap: number;
  equippedVest: VestId;
  equippedMods: EquippedMods;
  stash: AppraisedItem[];
  facilities: FacilityLevels;
  stats: PlayerStatsSummary;
  claimedTasks: string[];
}

export interface EquippedModVisuals {
  muzzleTier: number;
  sightTier: number;
  magazineTier: number;
  lightTier: number;
  subweaponTier: number;
}

export interface WeaponComputedStats {
  damage: number;
  bulletSpeed: number;
  bulletRange: number;
  fireIntervalSec: number;
  magazineSize: number;
  reloadTimeSec: number;
  pierceBonus: number;
  lightRange: number;
  lightHalfAngle: number;
  initialSubAmmo: number;
  grenadeBlastRadius: number;
  grenadeDamage: number;
  safetyPocketCapacity: number;
  sellBonusMultiplier: number;
  equippedVisuals?: EquippedModVisuals;
}

export type BuffId =
  // Original 7
  | 'bullet_speed'
  | 'twin_barrel'
  | 'piercing'
  | 'move_speed'
  | 'sub_ammo'
  | 'high_tier_detector'
  | 'shockwave_revive'
  // New 30
  | 'hollow_point'
  | 'rapid_bolt'
  | 'extended_drum'
  | 'sleight_of_hand'
  | 'long_barrel'
  | 'critical_eye'
  | 'armor_piercing'
  | 'ricochet_rounds'
  | 'incendiary_rounds'
  | 'cryo_rounds'
  | 'explosive_rounds'
  | 'cluster_grenade'
  | 'blast_radius'
  | 'shrapnel_kill'
  | 'last_stand_mag'
  | 'tactical_reload_burst'
  | 'kevlar_plate'
  | 'field_medic'
  | 'damage_reduction'
  | 'vampiric_rounds'
  | 'emergency_shield'
  | 'adrenaline_rush'
  | 'bleedout_stabilizer'
  | 'wide_flashlight'
  | 'night_vision'
  | 'suppressor_rig'
  | 'shrieker_jammer'
  | 'loot_magnet'
  | 'scavenger_luck'
  | 'elite_hunter';

export interface BuffDefinition {
  id: BuffId;
  name: string;
  shortDesc: string;
  rarity: 'common' | 'rare';
  badge: string;
  stackable: boolean;
  maxStacks: number;
}

export type ZombieType = 'walker' | 'runner' | 'riot' | 'shrieker' | 'elite';

export type ZombieAttackState = 'chase' | 'windup' | 'lunge' | 'recover';

export interface ZombieAttackSyncState {
  attackState: ZombieAttackState;
  stateTimer: number;
  targetPlayerId: string | null;
  lungeDir: Vec2;
}

export type RadioPingType = 'rally' | 'help' | 'retreat';

export interface AreaDefinition {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  lat: number;
  lng: number;
  unlocked: boolean;
  dangerTier: number;
  dangerLabel: string;
  expectedLoot: string;
  dropTendency: string;
  unlockCondition: string;
  description: string;
}

export type RaidPhase = 'exploration' | 'extraction' | 'downed' | 'fulton_launch' | 'complete';

export type RaidOutcome = 'extracted' | 'kia_fulton';

export interface RaidResultSummary {
  areaId: string;
  areaName: string;
  outcome: RaidOutcome;
  durationSec: number;
  killsByType: Record<ZombieType, number>;
  totalKills: number;
  cratesBroken: number;
  recoveredItems: AppraisedItem[];
  lostBagCount: number;
  equipmentLost: boolean;
  totalValueYen: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
}
