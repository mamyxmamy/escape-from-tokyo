import { TIER_META } from './constants';
import type {
  AffixRollGrade,
  AffixStatKey,
  ItemAffix,
  ItemTier,
  LootCategory,
  QualityRank,
  WeaponModSlot,
} from './types';

interface AffixDef {
  stat: AffixStatKey;
  label: string;
  unit: '%' | '発' | '';
  isReduction?: boolean;
  /** [min, max] integer range per tier rank (index 0 = white .. 4 = gold) */
  ranges: [number, number][];
  /** Slots where this stat is preferred (higher weight) */
  primarySlots: WeaponModSlot[];
  /** Minimum tier rank (0=white..4=gold) required to roll this affix */
  minRank?: number;
  /** Weight multiplier */
  baseWeight: number;
}

const AFFIX_CATALOG: AffixDef[] = [
  {
    stat: 'damagePct',
    label: '威力',
    unit: '%',
    ranges: [
      [2, 5],
      [3, 8],
      [5, 11],
      [7, 15],
      [10, 20],
    ],
    primarySlots: ['muzzle', 'subweapon'],
    baseWeight: 1.4,
  },
  {
    stat: 'bulletSpeedPct',
    label: '弾速',
    unit: '%',
    ranges: [
      [3, 7],
      [5, 11],
      [7, 15],
      [10, 20],
      [13, 25],
    ],
    primarySlots: ['muzzle', 'sight'],
    baseWeight: 1.15,
  },
  {
    stat: 'bulletRangePct',
    label: '射程',
    unit: '%',
    ranges: [
      [3, 6],
      [4, 9],
      [6, 13],
      [8, 17],
      [11, 22],
    ],
    primarySlots: ['sight', 'light'],
    baseWeight: 1.15,
  },
  {
    stat: 'rofPct',
    label: '連射速度',
    unit: '%',
    ranges: [
      [1, 3],
      [2, 5],
      [3, 7],
      [4, 10],
      [6, 13],
    ],
    primarySlots: ['sight', 'magazine'],
    baseWeight: 1.1,
  },
  {
    stat: 'magBonus',
    label: '装弾数',
    unit: '発',
    ranges: [
      [4, 10],
      [8, 18],
      [12, 26],
      [18, 36],
      [24, 48],
    ],
    primarySlots: ['magazine'],
    baseWeight: 1.25,
  },
  {
    stat: 'reloadReductionPct',
    label: 'リロード',
    unit: '%',
    isReduction: true,
    ranges: [
      [2, 5],
      [3, 7],
      [5, 10],
      [7, 13],
      [9, 17],
    ],
    primarySlots: ['magazine', 'muzzle'],
    baseWeight: 1.2,
  },
  {
    stat: 'lightRangePct',
    label: '照射距離',
    unit: '%',
    ranges: [
      [4, 9],
      [6, 13],
      [8, 18],
      [12, 24],
      [15, 30],
    ],
    primarySlots: ['light'],
    baseWeight: 1.1,
  },
  {
    stat: 'lightAnglePct',
    label: '照射角',
    unit: '%',
    ranges: [
      [3, 7],
      [4, 10],
      [6, 14],
      [8, 18],
      [10, 22],
    ],
    primarySlots: ['light', 'sight'],
    baseWeight: 1.0,
  },
  {
    stat: 'grenadeDamagePct',
    label: 'グレ威力',
    unit: '%',
    ranges: [
      [3, 7],
      [5, 12],
      [8, 17],
      [11, 23],
      [15, 30],
    ],
    primarySlots: ['subweapon'],
    baseWeight: 1.15,
  },
  {
    stat: 'grenadeRadiusPct',
    label: '爆風範囲',
    unit: '%',
    ranges: [
      [3, 6],
      [4, 9],
      [6, 13],
      [8, 17],
      [10, 22],
    ],
    primarySlots: ['subweapon'],
    baseWeight: 1.05,
  },
  {
    stat: 'subAmmoBonus',
    label: 'グレ携行',
    unit: '発',
    ranges: [
      [1, 1],
      [1, 1],
      [1, 1],
      [1, 2],
      [1, 2],
    ],
    primarySlots: ['subweapon'],
    minRank: 2, // blue+
    baseWeight: 0.42,
  },
  {
    stat: 'pierceBonus',
    label: '貫通数',
    unit: '',
    ranges: [
      [1, 1],
      [1, 1],
      [1, 1],
      [1, 1],
      [1, 2],
    ],
    primarySlots: ['muzzle'],
    minRank: 3, // purple+
    baseWeight: 0.38,
  },
  {
    stat: 'valueBonusPct',
    label: '換金価値',
    unit: '%',
    ranges: [
      [8, 18],
      [10, 24],
      [14, 30],
      [18, 38],
      [22, 48],
    ],
    primarySlots: [],
    baseWeight: 0.55,
  },
];

function isModSlot(category: LootCategory): category is WeaponModSlot {
  return (
    category === 'muzzle' ||
    category === 'sight' ||
    category === 'magazine' ||
    category === 'light' ||
    category === 'subweapon'
  );
}

function getRollCount(tier: ItemTier): number {
  switch (tier) {
    case 'white':
      return 1;
    case 'green':
      return Math.random() < 0.6 ? 2 : 1;
    case 'blue':
      return 2;
    case 'purple':
      return Math.random() < 0.65 ? 3 : 2;
    case 'gold':
      return 3;
  }
}

export function getExpectedAffixRangeText(tier: ItemTier): string {
  switch (tier) {
    case 'white':
      return 'ランダム特性 1枠';
    case 'green':
      return 'ランダム特性 1-2枠';
    case 'blue':
      return 'ランダム特性 2枠';
    case 'purple':
      return 'ランダム特性 2-3枠';
    case 'gold':
      return 'ランダム特性 3枠';
  }
}

function pickWeightedDef(pool: AffixDef[], slot: WeaponModSlot): AffixDef {
  const weights = pool.map((d) => {
    const slotMult = d.primarySlots.includes(slot) ? 2.6 : 0.75;
    return d.baseWeight * slotMult;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function gradeRoll(norm: number): AffixRollGrade {
  if (norm >= 0.999) return 'max';
  if (norm >= 0.72) return 'high';
  if (norm >= 0.38) return 'mid';
  return 'low';
}

export function rollPartAffixes(
  category: LootCategory,
  tier: ItemTier
): { affixes: ItemAffix[]; rollQuality: number; valueBonusPct: number } {
  if (!isModSlot(category)) {
    return { affixes: [], rollQuality: 0, valueBonusPct: 0 };
  }

  const rank = TIER_META[tier].rank;
  const count = getRollCount(tier);
  const available = AFFIX_CATALOG.filter((d) => (d.minRank ?? 0) <= rank);
  const picked: ItemAffix[] = [];
  let normSum = 0;
  let valueBonusPct = 0;

  for (let i = 0; i < count && available.length > 0; i++) {
    const def = pickWeightedDef(available, category);
    const removeIdx = available.findIndex((d) => d.stat === def.stat);
    if (removeIdx >= 0) available.splice(removeIdx, 1);

    const [minVal, maxVal] = def.ranges[rank] ?? def.ranges[0];
    const span = Math.max(0, maxVal - minVal);
    // Slight curve so max rolls feel rare and exciting
    const u = span === 0 ? 1 : Math.pow(Math.random(), 1.15);
    const value = minVal + Math.round(u * span);
    const norm = span === 0 ? 1 : (value - minVal) / span;
    normSum += norm;

    if (def.stat === 'valueBonusPct') {
      valueBonusPct += value;
    }

    picked.push({
      stat: def.stat,
      label: def.label,
      value,
      unit: def.unit,
      isReduction: def.isReduction,
      grade: gradeRoll(norm),
      minVal,
      maxVal,
    });
  }

  const rollQuality = picked.length > 0 ? Math.round((normSum / picked.length) * 100) : 0;
  return { affixes: picked, rollQuality, valueBonusPct };
}

export function formatAffix(affix: ItemAffix): string {
  const sign = affix.isReduction ? '-' : '+';
  return `${affix.label}${sign}${affix.value}${affix.unit}`;
}

export function getQualityRank(quality?: number): QualityRank {
  const q = quality ?? 0;
  if (q >= 90) return 'S';
  if (q >= 72) return 'A';
  if (q >= 40) return 'B';
  return 'C';
}

export function getQualityLabel(quality?: number): string {
  const rank = getQualityRank(quality);
  switch (rank) {
    case 'S':
      return '神個体';
    case 'A':
      return '良個体';
    case 'B':
      return '標準';
    case 'C':
      return '粗悪';
  }
}

export function getQualityColor(quality?: number): string {
  const rank = getQualityRank(quality);
  switch (rank) {
    case 'S':
      return '#ff7b3b';
    case 'A':
      return '#2ec4b6';
    case 'B':
      return '#d8d2c6';
    case 'C':
      return '#7b8089';
  }
}

export function getRerollScrapCost(tier: ItemTier, rerollCount = 0): number {
  const baseByTier: Record<ItemTier, number> = {
    white: 2,
    green: 4,
    blue: 7,
    purple: 12,
    gold: 20,
  };
  const base = baseByTier[tier] ?? 4;
  return base + Math.min(rerollCount, 6) * Math.max(1, Math.round(base * 0.35));
}

export function computeAffixValueMultiplier(rollQuality: number, valueBonusPct = 0): number {
  return 1 + (rollQuality / 100) * 0.2 + valueBonusPct / 100;
}
