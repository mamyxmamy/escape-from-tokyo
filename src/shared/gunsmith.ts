import {
  BASE_LIGHT_HALF_ANGLE,
  BASE_LIGHT_RANGE,
  BULLET_DAMAGE,
  BULLET_RANGE,
  BULLET_SPEED,
  FIRE_INTERVAL_SEC,
  GRENADE_BLAST_RADIUS,
  GRENADE_DAMAGE,
  INITIAL_SUB_AMMO,
  MAGAZINE_SIZE,
  RELOAD_TIME_SEC,
  TIER_META,
} from './constants';
import { LOOT_TEMPLATES } from './lootTables';
import type {
  FacilityId,
  ItemTier,
  LootCategory,
  PlayerProfile,
  VestId,
  WeaponComputedStats,
  WeaponModSlot,
} from './types';

export const WEAPON_MOD_SLOTS: WeaponModSlot[] = [
  'muzzle',
  'sight',
  'magazine',
  'light',
  'subweapon',
];

export interface VestDefinition {
  id: VestId;
  name: string;
  shortName: string;
  pocketSlots: number;
  priceYen: number;
  desc: string;
}

export const VEST_CATALOG: Record<VestId, VestDefinition> = {
  none: {
    id: 'none',
    name: 'ベスト未装着（安全枠なし）',
    shortName: '未装着 [0枠]',
    pocketSlots: 0,
    priceYen: 0,
    desc: '死亡時に物資を一切保護できません。闇市ショップでフルトンベストを購入してください。',
  },
  fulton_2: {
    id: 'fulton_2',
    name: 'フルトン緊急射出ベスト [2枠]',
    shortName: 'フルトン [2枠]',
    pocketSlots: 2,
    priceYen: 4200,
    desc: '死亡時、安全ポケット2枠をバルーン射出で保護（ベスト本体とバッグはロスト）。',
  },
  fulton_3: {
    id: 'fulton_3',
    name: '軍用強化フルトンベスト [3枠]',
    shortName: '強化フルトン [3枠]',
    pocketSlots: 3,
    priceYen: 16500,
    desc: '死亡時、安全ポケット3枠を確実に拠点へ緊急回収（ベスト本体はロスト）。',
  },
};

export const DISMANTLE_SCRAP_BY_TIER: Record<ItemTier, number> = {
  white: 2,
  green: 4,
  blue: 9,
  purple: 18,
  gold: 36,
};

export function isWeaponModCategory(cat: LootCategory): cat is WeaponModSlot {
  return (
    cat === 'muzzle' ||
    cat === 'sight' ||
    cat === 'magazine' ||
    cat === 'light' ||
    cat === 'subweapon'
  );
}

export function getModEffectSummary(category: LootCategory, tier: ItemTier): string {
  const r = TIER_META[tier].rank + 1;
  switch (category) {
    case 'muzzle': {
      const dmgPct = r * 7;
      const spdPct = r * 7;
      const pierce = r >= 4 ? ' / 貫通+1' : '';
      return `威力+${dmgPct}% / 弾速+${spdPct}%${pierce}`;
    }
    case 'sight': {
      const rangePct = r * 7;
      const rofPct = Math.round(r * 4.5);
      return `射程+${rangePct}% / 連射+${rofPct}%`;
    }
    case 'magazine': {
      const magBonus = [12, 20, 35, 50, 65][r - 1] ?? 12;
      const rldPct = Math.round(r * 4.5);
      return `装弾+${magBonus}発 / リロード-${rldPct}%`;
    }
    case 'light': {
      const lRange = Math.round(r * 7.5);
      const lAngle = r * 5;
      return `光距離+${lRange}% / 照射角+${lAngle}%`;
    }
    case 'subweapon': {
      const ammo = r >= 4 ? 2 : 1;
      const rad = r * 5;
      const dmg = r * 7;
      return `グレ弾+${ammo} / 爆風+${rad}% / 威力+${dmg}%`;
    }
    case 'blueprint':
      return '換金・素材分解専用アイテム';
  }
}

export function computeMaxStash(stashLevel: number): number {
  return 24 + Math.max(0, stashLevel - 1) * 12;
}

export function computeLoadoutStats(profile: PlayerProfile): WeaponComputedStats {
  let damage = BULLET_DAMAGE;
  let bulletSpeed = BULLET_SPEED;
  let bulletRange = BULLET_RANGE;
  let fireIntervalSec = FIRE_INTERVAL_SEC;
  let magazineSize = MAGAZINE_SIZE;
  let reloadTimeSec = RELOAD_TIME_SEC;
  let pierceBonus = 0;
  let lightRange = BASE_LIGHT_RANGE;
  let lightHalfAngle = BASE_LIGHT_HALF_ANGLE;
  let initialSubAmmo = INITIAL_SUB_AMMO;
  let grenadeBlastRadius = GRENADE_BLAST_RADIUS;
  let grenadeDamage = GRENADE_DAMAGE;

  const equippedVisuals = {
    muzzleTier: 0,
    sightTier: 0,
    magazineTier: 0,
    lightTier: 0,
    subweaponTier: 0,
  };

  for (const slot of WEAPON_MOD_SLOTS) {
    const uid = profile.equippedMods[slot];
    if (!uid) continue;
    const item = profile.stash.find((it) => it.uid === uid);
    if (!item || item.category !== slot) continue;
    const r = TIER_META[item.tier].rank + 1;
    switch (slot) {
      case 'muzzle':
        equippedVisuals.muzzleTier = r;
        damage *= 1 + 0.07 * r;
        bulletSpeed *= 1 + 0.07 * r;
        if (r >= 4) pierceBonus += 1;
        break;
      case 'sight':
        equippedVisuals.sightTier = r;
        bulletRange *= 1 + 0.07 * r;
        fireIntervalSec /= 1 + 0.045 * r;
        break;
      case 'magazine':
        equippedVisuals.magazineTier = r;
        magazineSize += [12, 20, 35, 50, 65][r - 1] ?? 12;
        reloadTimeSec *= 1 - 0.045 * r;
        break;
      case 'light':
        equippedVisuals.lightTier = r;
        lightRange *= 1 + 0.075 * r;
        lightHalfAngle *= 1 + 0.05 * r;
        break;
      case 'subweapon':
        equippedVisuals.subweaponTier = r;
        initialSubAmmo += r >= 4 ? 2 : 1;
        grenadeBlastRadius *= 1 + 0.05 * r;
        grenadeDamage *= 1 + 0.07 * r;
        break;
    }

    // Apply random rolled affixes on this attachment
    if (item.affixes && item.affixes.length > 0) {
      for (const af of item.affixes) {
        switch (af.stat) {
          case 'damagePct':
            damage *= 1 + af.value / 100;
            break;
          case 'bulletSpeedPct':
            bulletSpeed *= 1 + af.value / 100;
            break;
          case 'bulletRangePct':
            bulletRange *= 1 + af.value / 100;
            break;
          case 'rofPct':
            fireIntervalSec /= 1 + af.value / 100;
            break;
          case 'magBonus':
            magazineSize += af.value;
            break;
          case 'reloadReductionPct':
            reloadTimeSec *= 1 - af.value / 100;
            break;
          case 'lightRangePct':
            lightRange *= 1 + af.value / 100;
            break;
          case 'lightAnglePct':
            lightHalfAngle *= 1 + af.value / 100;
            break;
          case 'grenadeDamagePct':
            grenadeDamage *= 1 + af.value / 100;
            break;
          case 'grenadeRadiusPct':
            grenadeBlastRadius *= 1 + af.value / 100;
            break;
          case 'subAmmoBonus':
            initialSubAmmo += af.value;
            break;
          case 'pierceBonus':
            pierceBonus += af.value;
            break;
          case 'valueBonusPct':
            // Already baked into appraised valueYen
            break;
        }
      }
    }
  }

  // Rooftop hideout permanent facility bonuses
  const antLv = Math.max(1, profile.facilities.antenna);
  const wbLv = Math.max(1, profile.facilities.workbench);
  const fpLv = Math.max(1, profile.facilities.fultonPort);

  lightRange *= 1 + (antLv - 1) * 0.08;
  reloadTimeSec *= 1 - (wbLv - 1) * 0.05;
  if (wbLv >= 3) initialSubAmmo += 1;
  const sellBonusMultiplier = 1 + (fpLv - 1) * 0.1;

  return {
    damage: Math.round(damage),
    bulletSpeed: Math.round(bulletSpeed),
    bulletRange: Math.round(bulletRange),
    fireIntervalSec: Math.max(0.055, Number(fireIntervalSec.toFixed(4))),
    magazineSize: Math.round(magazineSize),
    reloadTimeSec: Math.max(0.65, Number(reloadTimeSec.toFixed(2))),
    pierceBonus,
    lightRange: Math.round(lightRange),
    lightHalfAngle: Math.min(1.05, Number(lightHalfAngle.toFixed(3))),
    initialSubAmmo,
    grenadeBlastRadius: Math.round(grenadeBlastRadius),
    grenadeDamage: Math.round(grenadeDamage),
    safetyPocketCapacity: VEST_CATALOG[profile.equippedVest].pocketSlots,
    sellBonusMultiplier,
    equippedVisuals,
  };
}

export interface ShopPartOffer {
  templateId: string;
  priceYen: number;
}

export const SHOP_PART_OFFERS: ShopPartOffer[] = [
  { templateId: 'w_muzzle_1', priceYen: 1800 },
  { templateId: 'w_mag_1', priceYen: 2200 },
  { templateId: 'w_light_1', priceYen: 2100 },
  { templateId: 'g_muzzle_1', priceYen: 4900 },
  { templateId: 'g_sight_1', priceYen: 5200 },
  { templateId: 'g_mag_1', priceYen: 5800 },
  { templateId: 'g_light_1', priceYen: 4950 },
  { templateId: 'g_sub_1', priceYen: 6400 },
  { templateId: 'b_muzzle_1', priceYen: 12200 },
  { templateId: 'b_mag_1', priceYen: 13400 },
  { templateId: 'b_sub_1', priceYen: 14500 },
];

export function getShopTemplate(templateId: string) {
  return LOOT_TEMPLATES.find((t) => t.id === templateId) ?? null;
}

export interface FacilityDef {
  id: FacilityId;
  name: string;
  icon: string;
  maxLevel: number;
  effectText: (lv: number) => string;
  nextCost: (lv: number) => { yen: number; scrap: number };
}

export const FACILITY_DEFS: FacilityDef[] = [
  {
    id: 'stash',
    name: '屋上倉庫ラック拡張',
    icon: 'STN-01',
    maxLevel: 4,
    effectText: (lv) => `倉庫上限 ${computeMaxStash(lv)} 枠`,
    nextCost: (lv) => ({ yen: 3500 * lv, scrap: 8 * lv }),
  },
  {
    id: 'antenna',
    name: '電波塔スキャナー増設',
    icon: 'STN-02',
    maxLevel: 4,
    effectText: (lv) => `タクティカルライト射程 +${(lv - 1) * 8}%`,
    nextCost: (lv) => ({ yen: 4200 * lv, scrap: 10 * lv }),
  },
  {
    id: 'workbench',
    name: 'ガンスミス精密工作台',
    icon: 'STN-03',
    maxLevel: 4,
    effectText: (lv) => `リロード -${(lv - 1) * 5}%${lv >= 3 ? ' / サブ弾+1' : ''}`,
    nextCost: (lv) => ({ yen: 4800 * lv, scrap: 12 * lv }),
  },
  {
    id: 'fultonPort',
    name: 'フルトン回収ポート整備',
    icon: 'STN-04',
    maxLevel: 4,
    effectText: (lv) => `売却価格ボーナス +${(lv - 1) * 10}%`,
    nextCost: (lv) => ({ yen: 5200 * lv, scrap: 10 * lv }),
  },
];

export interface TaskDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  rewardYen: number;
  rewardScrap: number;
  getProgress: (profile: PlayerProfile) => number;
}

export const TASK_DEFS: TaskDef[] = [
  {
    id: 't_first_extract',
    title: '新宿生還プロトコル',
    desc: '歌舞伎町から1回生還（脱出成功）する',
    target: 1,
    rewardYen: 5500,
    rewardScrap: 10,
    getProgress: (p) => p.stats.extractions,
  },
  {
    id: 't_kills_15',
    title: '掃討任務 I',
    desc: 'ゾンビを累計15体撃破する',
    target: 15,
    rewardYen: 4200,
    rewardScrap: 8,
    getProgress: (p) => p.stats.totalKills,
  },
  {
    id: 't_crates_12',
    title: '物資回収班',
    desc: '物資箱を累計12個破壊する',
    target: 12,
    rewardYen: 4000,
    rewardScrap: 12,
    getProgress: (p) => p.stats.cratesBroken,
  },
  {
    id: 't_elite_1',
    title: '変異体討伐',
    desc: 'エリート変異体を1体撃破する',
    target: 1,
    rewardYen: 12000,
    rewardScrap: 18,
    getProgress: (p) => p.stats.eliteKills,
  },
  {
    id: 't_kills_50',
    title: '掃討任務 II',
    desc: 'ゾンビを累計50体撃破する',
    target: 50,
    rewardYen: 14500,
    rewardScrap: 20,
    getProgress: (p) => p.stats.totalKills,
  },
  {
    id: 't_extract_3',
    title: '常連の帰還者',
    desc: '累計3回脱出成功する',
    target: 3,
    rewardYen: 18000,
    rewardScrap: 25,
    getProgress: (p) => p.stats.extractions,
  },
];

export function countClaimableTasks(profile: PlayerProfile): number {
  return TASK_DEFS.filter(
    (t) => !profile.claimedTasks.includes(t.id) && t.getProgress(profile) >= t.target
  ).length;
}
