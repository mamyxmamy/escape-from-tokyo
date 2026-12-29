import type { BuffDefinition, BuffId, ItemTier, LootCategory, ZombieType } from './types';

export const WORLD_WIDTH = 2800;
export const WORLD_HEIGHT = 2800;

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const EXPLORATION_DURATION_SEC = 180;
export const EXTRACTION_DURATION_SEC = 90;
export const EXTRACTION_RADIUS = 138;
export const DOWNED_BLEEDOUT_SEC = 10;
export const FULTON_LAUNCH_DURATION_SEC = 2.6;

export const PLAYER_RADIUS = 17;
export const PLAYER_MAX_HP = 100;
export const PLAYER_BASE_SPEED = 245;

// Starter Guaranteed Full-Auto Machine Gun (0 spread, infinite reserve)
export const MAGAZINE_SIZE = 35;
export const RELOAD_TIME_SEC = 1.5;
export const FIRE_INTERVAL_SEC = 0.105;
export const BULLET_SPEED = 1150;
export const BULLET_DAMAGE = 26;
export const BULLET_RANGE = 760;

// Starter Sub-weapon (Underbarrel Grenade Launcher)
export const INITIAL_SUB_AMMO = 3;
export const GRENADE_SPEED = 680;
export const GRENADE_BLAST_RADIUS = 150;
export const GRENADE_DAMAGE = 200;
export const GRENADE_COOLDOWN_SEC = 0.6;
export const GRENADE_FUSE_SEC = 1.05;

// Tactical Light & Sight
export const BASE_LIGHT_RANGE = 520;
export const BASE_LIGHT_HALF_ANGLE = 0.56;
export const PERSONAL_HALO_RADIUS = 96;

// Inventory & Fulton Safety Pocket
export const BAG_CAPACITY = 20;
export const SAFETY_POCKET_CAPACITY = 2;
export const AUTO_PICKUP_RADIUS = 68;
export const MAGNET_PULL_RADIUS = 115;
export const MEDKIT_HEAL_AMOUNT = 38;

export interface TierVisualMeta {
  label: string;
  shortLabel: string;
  hex: number;
  css: string;
  glowCss: string;
  weight: number;
  rank: number;
}

export const TIER_ORDER: ItemTier[] = ['white', 'green', 'blue', 'purple', 'gold'];

export const TIER_META: Record<ItemTier, TierVisualMeta> = {
  white: {
    label: 'コモン',
    shortLabel: '白',
    hex: 0xe5e7eb,
    css: '#e5e7eb',
    glowCss: 'rgba(229, 231, 235, 0.55)',
    weight: 42,
    rank: 0,
  },
  green: {
    label: 'アンコモン',
    shortLabel: '緑',
    hex: 0x22c55e,
    css: '#22c55e',
    glowCss: 'rgba(34, 197, 94, 0.6)',
    weight: 28,
    rank: 1,
  },
  blue: {
    label: 'レア',
    shortLabel: '青',
    hex: 0x3b82f6,
    css: '#3b82f6',
    glowCss: 'rgba(59, 130, 246, 0.65)',
    weight: 17,
    rank: 2,
  },
  purple: {
    label: 'エピック',
    shortLabel: '紫',
    hex: 0xa855f7,
    css: '#a855f7',
    glowCss: 'rgba(168, 85, 247, 0.72)',
    weight: 9.5,
    rank: 3,
  },
  gold: {
    label: 'レジェンダリー',
    shortLabel: '金',
    hex: 0xf59e0b,
    css: '#f59e0b',
    glowCss: 'rgba(245, 158, 11, 0.8)',
    weight: 3.5,
    rank: 4,
  },
};

export const CATEGORY_LABELS: Record<LootCategory, string> = {
  muzzle: 'マズル',
  sight: 'サイト',
  magazine: 'マガジン',
  light: 'タクティカルライト',
  subweapon: 'サブウェポン',
  blueprint: '設計図',
};

export interface ZombieStats {
  name: string;
  hp: number;
  speed: number;
  radius: number;
  damage: number;
  attackCooldown: number;
  color: number;
  accentColor: number;
}

export const ZOMBIE_STATS: Record<ZombieType, ZombieStats> = {
  walker: {
    name: 'ウォーカー',
    hp: 75,
    speed: 98,
    radius: 16,
    damage: 13,
    attackCooldown: 0.95,
    color: 0x5c685e,
    accentColor: 0x8ca08c,
  },
  runner: {
    name: 'ランナー',
    hp: 52,
    speed: 205,
    radius: 14,
    damage: 11,
    attackCooldown: 0.65,
    color: 0x7c4642,
    accentColor: 0xd96b62,
  },
  riot: {
    name: 'ライオット',
    hp: 155,
    speed: 78,
    radius: 20,
    damage: 20,
    attackCooldown: 1.2,
    color: 0x2c3645,
    accentColor: 0x93c5fd,
  },
  shrieker: {
    name: 'シュリーカー',
    hp: 88,
    speed: 88,
    radius: 16,
    damage: 10,
    attackCooldown: 1.1,
    color: 0x6b5b47,
    accentColor: 0xfacc15,
  },
  elite: {
    name: 'エリート変異体',
    hp: 460,
    speed: 112,
    radius: 27,
    damage: 32,
    attackCooldown: 1.15,
    color: 0x452222,
    accentColor: 0xf59e0b,
  },
};

export const BUFF_DEFINITIONS: Record<BuffId, BuffDefinition> = {
  bullet_speed: {
    id: 'bullet_speed',
    name: '弾速強化',
    shortDesc: '弾速+35% / 連射レート+14%',
    rarity: 'common',
    badge: 'FIRE',
  },
  twin_barrel: {
    id: 'twin_barrel',
    name: 'ツインバレル',
    shortDesc: '平行2連射で火力倍増（無ブレ）',
    rarity: 'common',
    badge: 'TWIN',
  },
  piercing: {
    id: 'piercing',
    name: '貫通弾',
    shortDesc: '銃弾が敵を+1体貫通',
    rarity: 'common',
    badge: 'PIERCE',
  },
  move_speed: {
    id: 'move_speed',
    name: '移動速度UP',
    shortDesc: '移動速度+15%',
    rarity: 'common',
    badge: 'AGIL',
  },
  sub_ammo: {
    id: 'sub_ammo',
    name: 'サブウェポン弾+1',
    shortDesc: 'グレネード弾薬を1発補充',
    rarity: 'common',
    badge: 'SUB+1',
  },
  high_tier_detector: {
    id: 'high_tier_detector',
    name: '高ティアパーツ探知機',
    shortDesc: '未破壊の高ティア箱1個をミニマップ表示',
    rarity: 'rare',
    badge: 'RARE',
  },
  shockwave_revive: {
    id: 'shockwave_revive',
    name: '衝撃波付き1回自動復帰',
    shortDesc: 'ダウン時に周囲を吹飛ばし1回復帰',
    rarity: 'rare',
    badge: 'RARE',
  },
};

export const RADIO_PING_META = {
  rally: { label: '集合', color: '#38bdf8', hex: 0x38bdf8, text: '無線「ここへ集合しろ」' },
  help: { label: 'ヘルプ', color: '#ef4444', hex: 0xef4444, text: '無線「援護を頼む！接触中！」' },
  retreat: { label: '退却', color: '#f59e0b', hex: 0xf59e0b, text: '無線「下がれ、撤退するぞ！」' },
} as const;
