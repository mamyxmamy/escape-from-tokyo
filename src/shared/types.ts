export type SceneId = 'title' | 'tokyo-map' | 'raid' | 'result';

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

export interface AppraisedItem {
  uid: string;
  tier: ItemTier;
  name: string;
  category: LootCategory;
  valueYen: number;
  description: string;
  savedViaFulton: boolean;
}

export type BuffId =
  | 'bullet_speed'
  | 'twin_barrel'
  | 'piercing'
  | 'move_speed'
  | 'sub_ammo'
  | 'high_tier_detector'
  | 'shockwave_revive';

export interface BuffDefinition {
  id: BuffId;
  name: string;
  shortDesc: string;
  rarity: 'common' | 'rare';
  badge: string;
}

export type ZombieType = 'walker' | 'runner' | 'riot' | 'shrieker' | 'elite';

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
