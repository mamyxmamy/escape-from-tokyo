import { TIER_META, TIER_ORDER } from './constants';
import { computeAffixValueMultiplier, rollPartAffixes } from './partAffixes';
import type { AppraisedItem, ItemTier, LootTemplate, UnidentifiedLoot } from './types';

export const LOOT_TEMPLATES: LootTemplate[] = [
  // WHITE (Common)
  {
    id: 'w_muzzle_1',
    tier: 'white',
    name: '錆びたフラッシュハイダー',
    category: 'muzzle',
    valueYen: 950,
    description: 'マズル炎を僅かに抑える汎用品。',
  },
  {
    id: 'w_sight_1',
    tier: 'white',
    name: '簡易アイアンサイト',
    category: 'sight',
    valueYen: 850,
    description: '民生品から外した標準照準器。',
  },
  {
    id: 'w_mag_1',
    tier: 'white',
    name: '補強テープ巻き90連弾倉',
    category: 'magazine',
    valueYen: 1100,
    description: 'ガムテープで補強された予備マガジン。',
  },
  {
    id: 'w_light_1',
    tier: 'white',
    name: '警備用LEDフラッシュライト',
    category: 'light',
    valueYen: 1200,
    description: 'ビル警備室から回収された懐中電灯。',
  },
  {
    id: 'w_bp_1',
    tier: 'white',
    name: '破損した簡易包帯設計図',
    category: 'blueprint',
    valueYen: 1400,
    description: '拠点で基礎資材へ分解可能。',
  },

  // GREEN (Uncommon)
  {
    id: 'g_muzzle_1',
    tier: 'green',
    name: '民間制退コンペンセイター',
    category: 'muzzle',
    valueYen: 2800,
    description: '反動を逃がすガスポート加工マズル。',
  },
  {
    id: 'g_sight_1',
    tier: 'green',
    name: 'レッドドットサイト [Mk.I]',
    category: 'sight',
    valueYen: 3100,
    description: '暗所でも見やすい標準光学サイト。',
  },
  {
    id: 'g_mag_1',
    tier: 'green',
    name: 'タクティカル110連マガジン',
    category: 'magazine',
    valueYen: 3400,
    description: '給弾スプリングを調整した拡張弾倉。',
  },
  {
    id: 'g_light_1',
    tier: 'green',
    name: 'ワイド照射タクティカルライト',
    category: 'light',
    valueYen: 2950,
    description: '照射角がわずかに広い戦術ライト。',
  },
  {
    id: 'g_sub_1',
    tier: 'green',
    name: '40mm 破片グレネード梱包',
    category: 'subweapon',
    valueYen: 3600,
    description: 'サブウェポン弾薬の再生用パーツ。',
  },

  // BLUE (Rare)
  {
    id: 'b_muzzle_1',
    tier: 'blue',
    name: 'SAT制式サプレッサー',
    category: 'muzzle',
    valueYen: 7200,
    description: '銃声の到達距離を抑える減音装置。',
  },
  {
    id: 'b_sight_1',
    tier: 'blue',
    name: '高出力レーザーモジュール',
    category: 'sight',
    valueYen: 6900,
    description: '霧の中でも鮮明に伸びる赤色照射器。',
  },
  {
    id: 'b_mag_1',
    tier: 'blue',
    name: 'クイックリリース130連弾倉',
    category: 'magazine',
    valueYen: 7800,
    description: 'リロード時間を短縮する軽量弾倉。',
  },
  {
    id: 'b_light_1',
    tier: 'blue',
    name: '高輝度キセノンライト',
    category: 'light',
    valueYen: 6500,
    description: '暗闇の歌舞伎町を深部まで照らし出す。',
  },
  {
    id: 'b_sub_1',
    tier: 'blue',
    name: 'アンダーバレル散弾アタッチ',
    category: 'subweapon',
    valueYen: 8400,
    description: '近距離の集団制圧用サブウェポン枠。',
  },
  {
    id: 'b_bp_1',
    tier: 'blue',
    name: '設計図：簡易防刃ベスト',
    category: 'blueprint',
    valueYen: 9200,
    description: '拠点作業台で装備クラフトに使用予定。',
  },

  // PURPLE (Epic)
  {
    id: 'p_muzzle_1',
    tier: 'purple',
    name: '特務・徹甲マズルブレーキ',
    category: 'muzzle',
    valueYen: 16800,
    description: '盾越しにも衝撃を伝える軍用精密機構。',
  },
  {
    id: 'p_sight_1',
    tier: 'purple',
    name: '暗視補助サーマルハイブリッド',
    category: 'sight',
    valueYen: 18500,
    description: '封鎖部隊向けに少量配備された複合照準。',
  },
  {
    id: 'p_mag_1',
    tier: 'purple',
    name: 'カーボン150連ドラムマガジン',
    category: 'magazine',
    valueYen: 17400,
    description: '圧倒的継戦火力を生む高耐久弾倉。',
  },
  {
    id: 'p_sub_1',
    tier: 'purple',
    name: '焼夷40mmランチャーユニット',
    category: 'subweapon',
    valueYen: 21000,
    description: '広範囲を焼き払う切り札級サブウェポン。',
  },
  {
    id: 'p_bp_1',
    tier: 'purple',
    name: '設計図：フルトンベスト [3枠]',
    category: 'blueprint',
    valueYen: 24500,
    description: '安全ポケット3枠仕様の緊急射出ベスト図面。',
  },

  // GOLD (Legendary)
  {
    id: 'au_muzzle_1',
    tier: 'gold',
    name: '市ヶ谷試作・電磁加速マズル',
    category: 'muzzle',
    valueYen: 44000,
    description: '極秘開発された貫通・初速極限パーツ。',
  },
  {
    id: 'au_light_1',
    tier: 'gold',
    name: '試作・対変異体ストロボライト',
    category: 'light',
    valueYen: 39500,
    description: '広域照射と眩惑効果を両立した遺失物。',
  },
  {
    id: 'au_sub_1',
    tier: 'gold',
    name: '新宿封鎖記念・連装グレラン',
    category: 'subweapon',
    valueYen: 52000,
    description: 'エリート掃討用に残された特注ユニット。',
  },
  {
    id: 'au_bp_1',
    tier: 'gold',
    name: '設計図：軍用フルトン射出ポッド',
    category: 'blueprint',
    valueYen: 48000,
    description: '最高クラスの回収信頼性を誇る機密設計図。',
  },
];

let uidCounter = 1;

export function rollLootTier(minTier: ItemTier = 'white', highBias = false): ItemTier {
  const minRank = TIER_META[minTier].rank;
  const candidates = TIER_ORDER.filter((t) => TIER_META[t].rank >= minRank);
  const weights = candidates.map((t) => {
    let w = TIER_META[t].weight;
    if (highBias && TIER_META[t].rank >= 2) {
      w *= 2.4;
    }
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

export function createUnidentifiedLoot(tier: ItemTier): UnidentifiedLoot {
  const pool = LOOT_TEMPLATES.filter((t) => t.tier === tier);
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? LOOT_TEMPLATES[0];
  uidCounter += 1;
  return {
    uid: `loot_${Date.now().toString(36)}_${uidCounter}`,
    tier,
    appraisedTemplateId: picked.id,
    inSafetyPocket: false,
  };
}

export function appraiseLoot(loot: UnidentifiedLoot, savedViaFulton: boolean): AppraisedItem {
  const tpl =
    LOOT_TEMPLATES.find((t) => t.id === loot.appraisedTemplateId) ??
    LOOT_TEMPLATES.find((t) => t.tier === loot.tier) ??
    LOOT_TEMPLATES[0];
  const rolled = rollPartAffixes(tpl.category, tpl.tier);
  const valueMult =
    rolled.affixes.length > 0
      ? computeAffixValueMultiplier(rolled.rollQuality, rolled.valueBonusPct)
      : 1;
  return {
    uid: loot.uid,
    tier: tpl.tier,
    name: tpl.name,
    category: tpl.category,
    valueYen: Math.round(tpl.valueYen * valueMult),
    description: tpl.description,
    savedViaFulton,
    affixes: rolled.affixes,
    rollQuality: rolled.rollQuality,
    rerollCount: 0,
  };
}
