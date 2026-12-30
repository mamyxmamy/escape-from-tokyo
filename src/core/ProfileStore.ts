import {
  DISMANTLE_SCRAP_BY_TIER,
  FACILITY_DEFS,
  TASK_DEFS,
  VEST_CATALOG,
  WEAPON_MOD_SLOTS,
  computeLoadoutStats,
  computeMaxStash,
  getShopTemplate,
  isWeaponModCategory,
} from '../shared/gunsmith';
import { LOOT_TEMPLATES } from '../shared/lootTables';
import {
  computeAffixValueMultiplier,
  getRerollScrapCost,
  rollPartAffixes,
} from '../shared/partAffixes';
import type {
  AppraisedItem,
  FacilityId,
  PlayerProfile,
  RaidResultSummary,
  VestId,
  WeaponComputedStats,
  WeaponModSlot,
} from '../shared/types';

const STORAGE_KEY = 'eft_profile_v1';

let itemSeq = 1;

function makeStarterItem(templateId: string): AppraisedItem | null {
  const tpl = LOOT_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return null;
  itemSeq += 1;
  const rolled = rollPartAffixes(tpl.category, tpl.tier);
  const valueMult =
    rolled.affixes.length > 0
      ? computeAffixValueMultiplier(rolled.rollQuality, rolled.valueBonusPct)
      : 1;
  return {
    uid: `starter_${templateId}_${itemSeq}`,
    tier: tpl.tier,
    name: tpl.name,
    category: tpl.category,
    valueYen: Math.round(tpl.valueYen * valueMult),
    description: tpl.description,
    savedViaFulton: false,
    affixes: rolled.affixes,
    rollQuality: rolled.rollQuality,
    rerollCount: 0,
  };
}

function createDefaultProfile(): PlayerProfile {
  const starterLight = makeStarterItem('w_light_1');
  const starterMuzzle = makeStarterItem('g_muzzle_1');
  return {
    version: 1,
    yen: 8500,
    scrap: 14,
    equippedVest: 'fulton_2',
    equippedMods: {
      muzzle: null,
      sight: null,
      magazine: null,
      light: null,
      subweapon: null,
    },
    stash: [starterLight, starterMuzzle].filter((x): x is AppraisedItem => Boolean(x)),
    facilities: {
      stash: 1,
      antenna: 1,
      workbench: 1,
      fultonPort: 1,
    },
    stats: {
      totalKills: 0,
      eliteKills: 0,
      cratesBroken: 0,
      extractions: 0,
      raidsPlayed: 0,
    },
    claimedTasks: [],
  };
}

export class ProfileStore {
  private profile: PlayerProfile;

  constructor() {
    this.profile = this.load();
  }

  private load(): PlayerProfile {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProfile();
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      if (parsed.version !== 1) return createDefaultProfile();
      const base = createDefaultProfile();
      const stash = Array.isArray(parsed.stash) ? parsed.stash : [];
      let migrated = false;
      for (const item of stash) {
        if (isWeaponModCategory(item.category) && !Array.isArray(item.affixes)) {
          const rolled = rollPartAffixes(item.category, item.tier);
          item.affixes = rolled.affixes;
          item.rollQuality = rolled.rollQuality;
          item.rerollCount = 0;
          migrated = true;
        }
      }
      const result: PlayerProfile = {
        ...base,
        ...parsed,
        equippedMods: { ...base.equippedMods, ...(parsed.equippedMods ?? {}) },
        facilities: { ...base.facilities, ...(parsed.facilities ?? {}) },
        stats: { ...base.stats, ...(parsed.stats ?? {}) },
        stash,
        claimedTasks: Array.isArray(parsed.claimedTasks) ? parsed.claimedTasks : [],
      };
      if (migrated) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
        } catch {
          // Ignore quota errors
        }
      }
      return result;
    } catch {
      return createDefaultProfile();
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  getProfile(): PlayerProfile {
    return this.profile;
  }

  getComputedStats(): WeaponComputedStats {
    return computeLoadoutStats(this.profile);
  }

  getMaxStash(): number {
    return computeMaxStash(this.profile.facilities.stash);
  }

  isEquipped(uid: string): boolean {
    return WEAPON_MOD_SLOTS.some((slot) => this.profile.equippedMods[slot] === uid);
  }

  getEquippedItem(slot: WeaponModSlot): AppraisedItem | null {
    const uid = this.profile.equippedMods[slot];
    if (!uid) return null;
    return this.profile.stash.find((i) => i.uid === uid) ?? null;
  }

  getSellPrice(item: AppraisedItem): number {
    const mult = this.getComputedStats().sellBonusMultiplier;
    return Math.round(item.valueYen * mult);
  }

  equipMod(uid: string): boolean {
    const item = this.profile.stash.find((i) => i.uid === uid);
    if (!item || !isWeaponModCategory(item.category)) return false;
    this.profile.equippedMods[item.category] = item.uid;
    this.save();
    return true;
  }

  unequipSlot(slot: WeaponModSlot): void {
    this.profile.equippedMods[slot] = null;
    this.save();
  }

  sellItem(uid: string): number {
    const idx = this.profile.stash.findIndex((i) => i.uid === uid);
    if (idx < 0) return 0;
    const item = this.profile.stash[idx];
    for (const slot of WEAPON_MOD_SLOTS) {
      if (this.profile.equippedMods[slot] === uid) {
        this.profile.equippedMods[slot] = null;
      }
    }
    const price = this.getSellPrice(item);
    this.profile.stash.splice(idx, 1);
    this.profile.yen += price;
    this.save();
    return price;
  }

  sellAllLowTier(): { count: number; totalYen: number } {
    let count = 0;
    let totalYen = 0;
    for (let i = this.profile.stash.length - 1; i >= 0; i--) {
      const item = this.profile.stash[i];
      if ((item.tier === 'white' || item.tier === 'green') && !this.isEquipped(item.uid)) {
        totalYen += this.getSellPrice(item);
        this.profile.stash.splice(i, 1);
        count += 1;
      }
    }
    if (count > 0) {
      this.profile.yen += totalYen;
      this.save();
    }
    return { count, totalYen };
  }

  dismantleItem(uid: string): number {
    const idx = this.profile.stash.findIndex((i) => i.uid === uid);
    if (idx < 0) return 0;
    const item = this.profile.stash[idx];
    for (const slot of WEAPON_MOD_SLOTS) {
      if (this.profile.equippedMods[slot] === uid) {
        this.profile.equippedMods[slot] = null;
      }
    }
    const scrap = DISMANTLE_SCRAP_BY_TIER[item.tier];
    this.profile.stash.splice(idx, 1);
    this.profile.scrap += scrap;
    this.save();
    return scrap;
  }

  buyVest(vestId: VestId): { ok: boolean; reason?: string } {
    const def = VEST_CATALOG[vestId];
    if (vestId === 'none') return { ok: false, reason: '購入対象外' };
    if (this.profile.equippedVest === vestId) return { ok: false, reason: '装着済みです' };
    if (this.profile.yen < def.priceYen) return { ok: false, reason: '所持金不足' };
    this.profile.yen -= def.priceYen;
    this.profile.equippedVest = vestId;
    this.save();
    return { ok: true };
  }

  buyShopTemplate(templateId: string, priceYen: number): { ok: boolean; reason?: string; item?: AppraisedItem } {
    const tpl = getShopTemplate(templateId);
    if (!tpl) return { ok: false, reason: '商品不明' };
    if (this.profile.stash.length >= this.getMaxStash()) {
      return { ok: false, reason: '倉庫が満杯です（売却・分解または設備拡張）' };
    }
    if (this.profile.yen < priceYen) {
      return { ok: false, reason: '所持金が不足しています' };
    }
    itemSeq += 1;
    const rolled = rollPartAffixes(tpl.category, tpl.tier);
    const valueMult =
      rolled.affixes.length > 0
        ? computeAffixValueMultiplier(rolled.rollQuality, rolled.valueBonusPct)
        : 1;
    const item: AppraisedItem = {
      uid: `shop_${Date.now().toString(36)}_${itemSeq}`,
      tier: tpl.tier,
      name: tpl.name,
      category: tpl.category,
      valueYen: Math.round(tpl.valueYen * valueMult),
      description: tpl.description,
      savedViaFulton: false,
      affixes: rolled.affixes,
      rollQuality: rolled.rollQuality,
      rerollCount: 0,
    };
    this.profile.yen -= priceYen;
    this.profile.stash.unshift(item);
    this.save();
    return { ok: true, item };
  }

  recalibrateMod(uid: string): { ok: boolean; reason?: string; item?: AppraisedItem; cost?: number } {
    const item = this.profile.stash.find((i) => i.uid === uid);
    if (!item || !isWeaponModCategory(item.category)) {
      return { ok: false, reason: '再調整できないアイテムです' };
    }
    const cost = getRerollScrapCost(item.tier, item.rerollCount ?? 0);
    if (this.profile.scrap < cost) {
      return { ok: false, reason: `SCRAP不足（必要: ${cost}）` };
    }
    const rolled = rollPartAffixes(item.category, item.tier);
    const baseTpl = LOOT_TEMPLATES.find((t) => t.name === item.name && t.tier === item.tier);
    const baseYen = baseTpl?.valueYen ?? item.valueYen;
    item.affixes = rolled.affixes;
    item.rollQuality = rolled.rollQuality;
    item.rerollCount = (item.rerollCount ?? 0) + 1;
    item.valueYen = Math.round(
      baseYen * computeAffixValueMultiplier(rolled.rollQuality, rolled.valueBonusPct)
    );
    this.profile.scrap -= cost;
    this.save();
    return { ok: true, item, cost };
  }

  upgradeFacility(id: FacilityId): { ok: boolean; reason?: string } {
    const def = FACILITY_DEFS.find((f) => f.id === id);
    if (!def) return { ok: false, reason: '設備不明' };
    const lv = this.profile.facilities[id];
    if (lv >= def.maxLevel) return { ok: false, reason: '最大Lv到達済み' };
    const cost = def.nextCost(lv);
    if (this.profile.yen < cost.yen || this.profile.scrap < cost.scrap) {
      return { ok: false, reason: '資金または素材が不足しています' };
    }
    this.profile.yen -= cost.yen;
    this.profile.scrap -= cost.scrap;
    this.profile.facilities[id] = lv + 1;
    this.save();
    return { ok: true };
  }

  claimTask(taskId: string): { ok: boolean; yen?: number; scrap?: number } {
    const def = TASK_DEFS.find((t) => t.id === taskId);
    if (!def) return { ok: false };
    if (this.profile.claimedTasks.includes(taskId)) return { ok: false };
    if (def.getProgress(this.profile) < def.target) return { ok: false };
    this.profile.claimedTasks.push(taskId);
    this.profile.yen += def.rewardYen;
    this.profile.scrap += def.rewardScrap;
    this.save();
    return { ok: true, yen: def.rewardYen, scrap: def.rewardScrap };
  }

  applyRaidResult(summary: RaidResultSummary): void {
    this.profile.stats.raidsPlayed += 1;
    this.profile.stats.totalKills += summary.totalKills;
    this.profile.stats.eliteKills += summary.killsByType.elite;
    this.profile.stats.cratesBroken += summary.cratesBroken;
    if (summary.outcome === 'extracted') {
      this.profile.stats.extractions += 1;
    }

    // If KIA, strip equipped Fulton vest & equipped weapon mods (free starter MG itself always stays!)
    if (summary.equipmentLost) {
      const lostUids = new Set<string>();
      for (const slot of WEAPON_MOD_SLOTS) {
        const uid = this.profile.equippedMods[slot];
        if (uid) {
          lostUids.add(uid);
          this.profile.equippedMods[slot] = null;
        }
      }
      if (lostUids.size > 0) {
        this.profile.stash = this.profile.stash.filter((i) => !lostUids.has(i.uid));
      }
      this.profile.equippedVest = 'none';
    }

    // Store recovered / Fulton-protected appraised items in stash
    if (summary.recoveredItems.length > 0) {
      this.profile.stash = [...summary.recoveredItems, ...this.profile.stash];
    }
    this.save();
  }
}

export const profileStore = new ProfileStore();
