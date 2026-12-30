import { WORLD_HEIGHT, WORLD_WIDTH } from '../shared/constants';
import type { ItemTier, ZombieType } from '../shared/types';
import {
  buildKabukichoMap,
  type CrateSpawn,
  type KabukichoMapData,
  type MapObstacle,
  type MapZone,
  type ObstacleKind,
  type StreetLight,
  type ZombieSpawn,
} from './KabukichoMap';

function createBaseBuilder() {
  const obstacles: MapObstacle[] = [];
  let obsId = 1;

  const add = (
    x: number,
    y: number,
    w: number,
    h: number,
    kind: ObstacleKind,
    blocksLight = true,
    label?: string
  ) => {
    obstacles.push({ id: `obs_${obsId++}`, x, y, w, h, kind, blocksLight, label });
  };

  // Perimeter quarantine walls
  const t = 48;
  add(0, 0, WORLD_WIDTH, t, 'wall', true);
  add(0, WORLD_HEIGHT - t, WORLD_WIDTH, t, 'wall', true);
  add(0, 0, t, WORLD_HEIGHT, 'wall', true);
  add(WORLD_WIDTH - t, 0, t, WORLD_HEIGHT, 'wall', true);

  return { obstacles, add };
}

function addCrate(
  arr: CrateSpawn[],
  x: number,
  y: number,
  kind: 'wood' | 'military' | 'syringe',
  guaranteedMinTier?: ItemTier
) {
  arr.push({ x, y, kind, guaranteedMinTier });
}

function addZombie(arr: ZombieSpawn[], x: number, y: number, type: ZombieType) {
  arr.push({ x, y, type });
}

// ============================================================================
// 1. 吉祥寺駅（Kichijoji Station — Sunroad / Harmonica Yokocho / Inokashira Park）
// ============================================================================
export function buildKichijojiMap(): KabukichoMapData {
  const { obstacles, add } = createBaseBuilder();

  // SOUTH: Inokashira Park approach & Station Rotary
  add(280, 3550, 128, 52, 'car', true);
  add(700, 3720, 174, 64, 'riot_van', true);
  add(1240, 3600, 122, 50, 'car', true);
  add(2680, 3620, 122, 50, 'car', true);
  add(3120, 3520, 174, 64, 'riot_van', true);
  add(3520, 3710, 126, 50, 'car', true);

  // Park entrance hedges / low barricades
  add(1490, 3420, 130, 22, 'barricade', false);
  add(2380, 3420, 130, 22, 'barricade', false);

  // Flanking Kichijoji South Exit commercial blocks (opening x=1800..2200)
  add(100, 3100, 680, 210, 'building', true, '井の頭通り西');
  add(980, 3120, 790, 190, 'building', true, '丸井跡');
  add(1780, 3260, 40, 52, 'gate_pillar', true);
  add(2180, 3260, 40, 52, 'gate_pillar', true);
  add(2230, 3120, 760, 190, 'building', true, 'パークロード東');
  add(3180, 3100, 710, 210, 'building', true, '井の頭公園口');

  // WEST: Harmonica Yokocho (tighter alleys, high-tier crates, fast zombies)
  add(120, 2400, 380, 260, 'building', true, 'ハモニカ西');
  add(700, 2400, 320, 220, 'building', true, '横丁北棟');
  add(120, 1850, 320, 340, 'building', true, 'ハモニカ中央');
  add(640, 1860, 280, 290, 'building', true);
  add(1120, 1940, 240, 250, 'building', true, '横丁東端');
  add(120, 1260, 460, 330, 'building', true, 'コピス跡');
  add(780, 1260, 420, 310, 'building', true, 'ダイヤ街西');

  // CENTER: Kichijoji Station North Rotary & Concourse Plaza
  add(1500, 2600, 260, 170, 'building', true, '駅西改札');
  add(2240, 2600, 260, 170, 'building', true, '駅東改札');
  add(1620, 2060, 160, 62, 'riot_van', true);
  add(2240, 2080, 130, 54, 'car', true);
  add(1940, 1820, 120, 24, 'barricade', false);

  // EAST: Sunroad Arcade (long straight corridor lined with shops & loot)
  add(2740, 2440, 340, 340, 'building', true, 'サンロード入口西');
  add(3360, 2440, 520, 340, 'building', true, 'サンロード東');
  add(2740, 1840, 340, 360, 'building', true, 'アーケード中区');
  add(3360, 1840, 520, 360, 'building', true, '商店街東街区');
  add(2740, 1240, 340, 360, 'building', true, '西友跡');
  add(3360, 1240, 520, 360, 'building', true, '月窓寺周辺');

  // NORTH: Itsukaichi-kaido outer defense line
  add(180, 420, 620, 260, 'building', true, '五日市北西');
  add(1080, 520, 440, 200, 'building', true, '北口住宅街');
  add(2460, 520, 440, 200, 'building', true, '東町商業棟');
  add(3180, 420, 680, 260, 'building', true, '吉祥寺北東');
  add(1900, 680, 180, 62, 'riot_van', true);
  add(1540, 880, 126, 22, 'barricade', false);
  add(2340, 880, 126, 22, 'barricade', false);

  const zones: MapZone[] = [
    { id: 'inokashira', name: '井の頭公園口', en: 'INOKASHIRA GATE', rect: { x: 48, y: 3320, w: 3904, h: 632 }, tint: 0x162b26 },
    { id: 'harmonica', name: 'ハモニカ横丁', en: 'HARMONICA ALLEY', rect: { x: 48, y: 1180, w: 1380, h: 1940 }, tint: 0x26211e },
    { id: 'rotary', name: '吉祥寺駅前ロータリー', en: 'KICHIJOJI ROTARY', rect: { x: 1428, y: 1180, w: 1220, h: 1940 }, tint: 0x202a36 },
    { id: 'sunroad', name: 'サンロード商店街', en: 'SUNROAD ARCADE', rect: { x: 2648, y: 1180, w: 1304, h: 1940 }, tint: 0x1d2b2e },
    { id: 'itsukaichi', name: '五日市街道・北口', en: 'ITSUKAICHI LINE', rect: { x: 48, y: 48, w: 3904, h: 1132 }, tint: 0x1c242e },
  ];

  const streetLights: StreetLight[] = [
    { x: 2000, y: 3480, radius: 220, color: 0x34d399 },
    { x: 2000, y: 2950, radius: 200, color: 0x6ee7b7 },
    { x: 2000, y: 2220, radius: 230, color: 0xfde68a },
    { x: 2000, y: 1500, radius: 200, color: 0x34d399 },
    { x: 3220, y: 2640, radius: 210, color: 0x6ee7b7 },
    { x: 3220, y: 1700, radius: 210, color: 0xfbbf24 },
    { x: 580, y: 2220, radius: 190, color: 0xfdba74 },
    { x: 1000, y: 1720, radius: 185, color: 0xf59e0b },
    { x: 2000, y: 540, radius: 230, color: 0x38bdf8 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  // Starter & road crates
  addCrate(crateSpawns, 1840, 3560, 'wood');
  addCrate(crateSpawns, 2180, 3560, 'wood');
  addCrate(crateSpawns, 2450, 3490, 'syringe');
  addCrate(crateSpawns, 1520, 2900, 'wood');
  addCrate(crateSpawns, 2480, 2900, 'wood');
  // Harmonica high-risk loot
  addCrate(crateSpawns, 560, 2320, 'military', 'green');
  addCrate(crateSpawns, 980, 2060, 'military', 'blue');
  addCrate(crateSpawns, 520, 1740, 'syringe');
  addCrate(crateSpawns, 680, 1460, 'military', 'purple');
  // Rotary & Station
  addCrate(crateSpawns, 1720, 2320, 'wood');
  addCrate(crateSpawns, 2280, 2320, 'wood');
  addCrate(crateSpawns, 1980, 1960, 'military', 'green');
  addCrate(crateSpawns, 2000, 1380, 'syringe');
  // Sunroad arcade loot line
  addCrate(crateSpawns, 3220, 2600, 'wood');
  addCrate(crateSpawns, 3220, 2020, 'military', 'green');
  addCrate(crateSpawns, 3220, 1420, 'military', 'blue');
  addCrate(crateSpawns, 3680, 1080, 'syringe');
  // North defense line
  addCrate(crateSpawns, 1280, 860, 'military', 'blue');
  addCrate(crateSpawns, 2680, 860, 'military', 'green');
  addCrate(crateSpawns, 2000, 360, 'military', 'purple');
  addCrate(crateSpawns, 340, 820, 'wood');
  addCrate(crateSpawns, 3660, 2940, 'wood');

  const zombieSpawns: ZombieSpawn[] = [];
  // South & Rotary
  addZombie(zombieSpawns, 1680, 3400, 'walker');
  addZombie(zombieSpawns, 2320, 3400, 'walker');
  addZombie(zombieSpawns, 1920, 2860, 'walker');
  addZombie(zombieSpawns, 2080, 2860, 'walker');
  addZombie(zombieSpawns, 1850, 2360, 'runner');
  addZombie(zombieSpawns, 2150, 2360, 'walker');
  addZombie(zombieSpawns, 2000, 1700, 'riot');
  // Harmonica Yokocho (runners + shrieker)
  addZombie(zombieSpawns, 580, 2680, 'runner');
  addZombie(zombieSpawns, 880, 2240, 'runner');
  addZombie(zombieSpawns, 560, 1800, 'shrieker');
  addZombie(zombieSpawns, 980, 1680, 'walker');
  addZombie(zombieSpawns, 660, 1340, 'riot');
  // Sunroad Arcade
  addZombie(zombieSpawns, 3220, 2820, 'walker');
  addZombie(zombieSpawns, 3220, 2300, 'walker');
  addZombie(zombieSpawns, 3220, 1820, 'runner');
  addZombie(zombieSpawns, 3220, 1320, 'riot');
  addZombie(zombieSpawns, 3580, 1120, 'shrieker');
  // North sector
  addZombie(zombieSpawns, 1720, 920, 'walker');
  addZombie(zombieSpawns, 2260, 920, 'runner');
  addZombie(zombieSpawns, 2000, 480, 'elite');
  addZombie(zombieSpawns, 920, 680, 'walker');
  addZombie(zombieSpawns, 3040, 680, 'walker');

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 2000, y: 3680 },
    neonArch: { x: 1820, y: 3254, w: 360, h: 28, label: '吉祥寺駅・サンロード口' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 2000, y: 320 },
      { x: 420, y: 920 },
      { x: 3560, y: 920 },
      { x: 3640, y: 3440 },
    ],
    visualTheme: {
      baseColor: 0x202832,
      archColor: 0x065f46,
      archGlowColor: 0x34d399,
      roads: [
        { rect: { x: 48, y: 3340, w: WORLD_WIDTH - 96, h: 610 }, color: 0x2b3640, dashedAxis: 'h', dashColor: 0xe2e8f0 },
        { rect: { x: 1760, y: 1100, w: 480, h: 2240 }, color: 0x2f3b48, dashedAxis: 'v', dashColor: 0x34d399 },
        { rect: { x: 3080, y: 1180, w: 280, h: 1920 }, color: 0x2c3c3c, dashedAxis: 'v', dashColor: 0x6ee7b7 },
        { rect: { x: 48, y: 820, w: WORLD_WIDTH - 96, h: 360 }, color: 0x2b3642, dashedAxis: 'h', dashColor: 0xfbbf24 },
      ],
      plazas: [
        { rect: { x: 1480, y: 1680, w: 1040, h: 820 }, color: 0x2d3f3d, gridColor: 0x6ee7b7, gridStep: 52 },
        { rect: { x: 1320, y: 180, w: 1360, h: 620 }, color: 0x233830, gridColor: 0x34d399, gridStep: 60 },
      ],
      crosswalks: [
        { x: 1810, y: 3330, count: 14 },
        { x: 1810, y: 1120, count: 14 },
      ],
      labels: [
        { text: '井の頭通り — INOKASHIRA AVE', x: 2000, y: 3860, color: 0x6ee7b7 },
        { text: 'ハモニカ横丁', x: 740, y: 2780, color: 0xfdba74 },
        { text: '吉祥寺駅前ロータリー', x: 2000, y: 2380, color: 0xfde68a },
        { text: 'サンロード商店街', x: 3220, y: 2360, color: 0x6ee7b7 },
        { text: '五日市街道 封鎖線', x: 2000, y: 600, color: 0x7dd3fc },
      ],
    },
  };
}

// ============================================================================
// 2. 調布駅（Chofu Station — Old Koshu-kaido / Trie / Tenjin-dori / Fuda Shrine）
// ============================================================================
export function buildChofuMap(): KabukichoMapData {
  const { obstacles, add } = createBaseBuilder();

  // SOUTH: Old Koshu-kaido wide road
  add(260, 3560, 124, 52, 'car', true);
  add(840, 3700, 174, 64, 'riot_van', true);
  add(1420, 3560, 122, 50, 'car', true);
  add(2520, 3680, 122, 50, 'car', true);
  add(3040, 3540, 174, 64, 'riot_van', true);
  add(3580, 3700, 122, 50, 'car', true);

  add(1520, 3420, 126, 22, 'barricade', false);
  add(2360, 3420, 126, 22, 'barricade', false);

  // Chofu Station South Deck Flanking Buildings (opening x=1800..2200)
  add(90, 3080, 720, 210, 'building', true, '南口ロータリー西');
  add(1010, 3120, 760, 180, 'building', true, 'トリエC館跡');
  add(1780, 3260, 40, 52, 'gate_pillar', true);
  add(2180, 3260, 40, 52, 'gate_pillar', true);
  add(2230, 3120, 740, 180, 'building', true, '調布駅東口');
  add(3160, 3080, 730, 210, 'building', true, '旧甲州沿い東');

  // WEST: Trie Keio Commercial Blocks (wide sightlines)
  add(120, 2400, 580, 380, 'building', true, 'トリエA館');
  add(920, 2400, 420, 380, 'building', true, 'トリエB館');
  add(120, 1680, 620, 440, 'building', true, 'シネマ棟跡');
  add(960, 1720, 380, 380, 'building', true, '西側駐車場');

  // CENTER: Chofu Station Square (wide open combat plaza)
  add(1660, 2200, 170, 62, 'riot_van', true);
  add(2180, 2220, 130, 52, 'car', true);
  add(1940, 1940, 120, 24, 'barricade', false);
  add(1540, 1680, 220, 160, 'building', true, '地下線換気塔');
  add(2240, 1680, 220, 160, 'building', true, '駅北口ビル');

  // EAST: Fuda Tenjin Shrine outer grounds & shopping blocks
  add(2720, 2420, 440, 340, 'building', true, '天神南街区');
  add(3360, 2420, 500, 340, 'building', true, '布田商業棟');
  add(2720, 1720, 420, 380, 'building', true, '布多参道西');
  add(3360, 1720, 500, 380, 'building', true, '布多天神社');

  // NORTH: Tenjin-dori & Koshu-kaido (R20)
  add(160, 460, 740, 300, 'building', true, '甲州街道北西');
  add(1180, 560, 420, 220, 'building', true, '天神通り西');
  add(2420, 560, 420, 220, 'building', true, '天神通り東');
  add(3120, 460, 740, 300, 'building', true, '甲州街道北東');
  add(1880, 760, 180, 62, 'riot_van', true);

  const zones: MapZone[] = [
    { id: 'old_koshu', name: '旧甲州街道・南口', en: 'OLD KOSHU-KAIDO', rect: { x: 48, y: 3320, w: 3904, h: 632 }, tint: 0x1b2535 },
    { id: 'trie', name: 'トリエ京王エリア', en: 'TRIE DISTRICT', rect: { x: 48, y: 1480, w: 1380, h: 1620 }, tint: 0x222036 },
    { id: 'square', name: '調布駅前広場', en: 'CHOFU STATION SQ', rect: { x: 1428, y: 1480, w: 1200, h: 1620 }, tint: 0x1c2c3d },
    { id: 'fuda', name: '布多天神社・東街区', en: 'FUDA SHRINE', rect: { x: 2628, y: 1480, w: 1324, h: 1620 }, tint: 0x24262e },
    { id: 'tenjin', name: '天神通り・甲州街道', en: 'TENJIN-DORI / R20', rect: { x: 48, y: 48, w: 3904, h: 1432 }, tint: 0x1e2230 },
  ];

  const streetLights: StreetLight[] = [
    { x: 2000, y: 3460, radius: 230, color: 0x38bdf8 },
    { x: 2000, y: 2600, radius: 240, color: 0x7dd3fc },
    { x: 2000, y: 1900, radius: 220, color: 0xa855f7 },
    { x: 2000, y: 1120, radius: 230, color: 0x38bdf8 },
    { x: 820, y: 2220, radius: 210, color: 0xc084fc },
    { x: 3250, y: 2220, radius: 210, color: 0xfbbf24 },
    { x: 1240, y: 1080, radius: 200, color: 0x38bdf8 },
    { x: 2780, y: 1080, radius: 200, color: 0xf59e0b },
    { x: 2000, y: 460, radius: 240, color: 0x34d399 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 1840, 3580, 'wood');
  addCrate(crateSpawns, 2180, 3580, 'wood');
  addCrate(crateSpawns, 1400, 2900, 'military', 'green');
  addCrate(crateSpawns, 2600, 2900, 'wood');
  addCrate(crateSpawns, 800, 2560, 'military', 'blue');
  addCrate(crateSpawns, 820, 1920, 'military', 'purple');
  addCrate(crateSpawns, 520, 1460, 'syringe');
  addCrate(crateSpawns, 1820, 2400, 'syringe');
  addCrate(crateSpawns, 2240, 2000, 'military', 'green');
  addCrate(crateSpawns, 2000, 1380, 'military', 'blue');
  addCrate(crateSpawns, 3240, 2580, 'wood');
  addCrate(crateSpawns, 3240, 1920, 'military', 'purple');
  addCrate(crateSpawns, 3560, 1400, 'syringe');
  addCrate(crateSpawns, 1080, 1060, 'military', 'blue');
  addCrate(crateSpawns, 2940, 1060, 'military', 'blue');
  addCrate(crateSpawns, 2000, 340, 'military', 'gold');
  addCrate(crateSpawns, 440, 3420, 'wood');
  addCrate(crateSpawns, 3600, 3420, 'syringe');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 1660, 3380, 'walker');
  addZombie(zombieSpawns, 2340, 3380, 'walker');
  addZombie(zombieSpawns, 1860, 2760, 'runner');
  addZombie(zombieSpawns, 2140, 2760, 'walker');
  addZombie(zombieSpawns, 2000, 2160, 'riot');
  addZombie(zombieSpawns, 1640, 1940, 'shrieker');
  addZombie(zombieSpawns, 2360, 1940, 'runner');
  addZombie(zombieSpawns, 820, 2680, 'walker');
  addZombie(zombieSpawns, 820, 2160, 'riot');
  addZombie(zombieSpawns, 820, 1600, 'runner');
  addZombie(zombieSpawns, 3240, 2700, 'walker');
  addZombie(zombieSpawns, 3240, 2160, 'shrieker');
  addZombie(zombieSpawns, 3240, 1600, 'riot');
  addZombie(zombieSpawns, 1620, 1140, 'runner');
  addZombie(zombieSpawns, 2380, 1140, 'walker');
  addZombie(zombieSpawns, 2000, 960, 'riot');
  addZombie(zombieSpawns, 2000, 500, 'elite');
  addZombie(zombieSpawns, 1140, 940, 'walker');
  addZombie(zombieSpawns, 2860, 940, 'elite');

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 2000, y: 3680 },
    neonArch: { x: 1820, y: 3254, w: 360, h: 28, label: '調布駅・天神通り口' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 2000, y: 320 },
      { x: 380, y: 1080 },
      { x: 3600, y: 1080 },
      { x: 3620, y: 3420 },
    ],
    visualTheme: {
      baseColor: 0x1e2531,
      archColor: 0x1e3a8a,
      archGlowColor: 0x38bdf8,
      roads: [
        { rect: { x: 48, y: 3340, w: WORLD_WIDTH - 96, h: 610 }, color: 0x2b3648, dashedAxis: 'h', dashColor: 0xe2e8f0 },
        { rect: { x: 1760, y: 840, w: 480, h: 2500 }, color: 0x2f3b52, dashedAxis: 'v', dashColor: 0x38bdf8 },
        { rect: { x: 48, y: 920, w: WORLD_WIDTH - 96, h: 420 }, color: 0x2a3347, dashedAxis: 'h', dashColor: 0xc084fc },
      ],
      plazas: [
        { rect: { x: 1420, y: 1960, w: 1160, h: 900 }, color: 0x2c3d54, gridColor: 0x7dd3fc, gridStep: 56 },
        { rect: { x: 1280, y: 160, w: 1440, h: 720 }, color: 0x242c40, gridColor: 0xa855f7, gridStep: 60 },
      ],
      crosswalks: [
        { x: 1810, y: 3330, count: 14 },
        { x: 1810, y: 1350, count: 14 },
      ],
      labels: [
        { text: '旧甲州街道 — CHOFU', x: 2000, y: 3860, color: 0x7dd3fc },
        { text: 'トリエ京王エリア', x: 760, y: 2300, color: 0xc084fc },
        { text: '調布駅前広場', x: 2000, y: 2480, color: 0xe0f2fe },
        { text: '布多天神社・参道', x: 3240, y: 2300, color: 0xfde68a },
        { text: '天神通り / R20 封鎖線', x: 2000, y: 660, color: 0x38bdf8 },
      ],
    },
  };
}

// ============================================================================
// 3. 八王子駅（Hachioji Station — North Deck / U-Road / Freight Yard / Celeo）
// ============================================================================
export function buildHachiojiMap(): KabukichoMapData {
  const { obstacles, add } = createBaseBuilder();

  // SOUTH: South Exit Bus Terminal & Southern Sky
  add(240, 3540, 174, 64, 'riot_van', true);
  add(720, 3700, 126, 52, 'car', true);
  add(1280, 3550, 174, 64, 'riot_van', true);
  add(2580, 3560, 174, 64, 'riot_van', true);
  add(3140, 3690, 126, 52, 'car', true);
  add(3580, 3520, 126, 52, 'car', true);

  add(1500, 3420, 130, 22, 'barricade', false);
  add(2370, 3420, 130, 22, 'barricade', false);

  // Station Complex flanking main deck entry (opening x=1780..2220)
  add(90, 3060, 740, 220, 'building', true, 'サザンスカイ西');
  add(1020, 3100, 730, 190, 'building', true, 'セレオ南館');
  add(1760, 3260, 42, 54, 'gate_pillar', true);
  add(2198, 3260, 42, 54, 'gate_pillar', true);
  add(2250, 3100, 720, 190, 'building', true, 'セレオ北館');
  add(3160, 3060, 730, 220, 'building', true, '東急スクエア跡');

  // WEST: Freight Rail Yard (shipping container cover & heavy military loot)
  add(160, 2480, 380, 120, 'building', true, '貨物コンテナA');
  add(700, 2480, 380, 120, 'building', true, '貨物コンテナB');
  add(160, 2060, 420, 120, 'building', true, '貨物コンテナC');
  add(760, 2060, 360, 120, 'building', true, '貨物コンテナD');
  add(160, 1620, 380, 120, 'building', true, '資材庫W1');
  add(720, 1620, 400, 120, 'building', true, '資材庫W2');
  add(280, 1180, 680, 200, 'building', true, '旧機関区倉庫');

  // CENTER: Massive Hachioji North Deck & West Radiation U-Road
  add(1480, 2460, 260, 200, 'building', true, '北口デッキ西');
  add(2260, 2460, 260, 200, 'building', true, '北口デッキ東');
  add(1660, 1940, 180, 64, 'riot_van', true);
  add(2160, 1740, 180, 64, 'riot_van', true);
  add(1920, 1540, 160, 24, 'barricade', false);

  // EAST: Entertainment district & Don Quijote side streets
  add(2780, 2440, 440, 340, 'building', true, '三崎町西');
  add(3420, 2440, 440, 340, 'building', true, '三崎町東');
  add(2780, 1760, 420, 360, 'building', true, '横山町商業棟');
  add(3420, 1760, 440, 360, 'building', true, '東町モール跡');
  add(2780, 1140, 1080, 300, 'building', true, '甲州街道南街区');

  // NORTH: U-Road Finale & R20 Quarantine Perimeter
  add(140, 380, 680, 280, 'building', true, '西放射線終端');
  add(1120, 460, 420, 220, 'building', true, '中町ビル');
  add(2460, 460, 420, 220, 'building', true, '横山北ビル');
  add(3160, 380, 700, 280, 'building', true, '八王子北東棟');
  add(1900, 660, 180, 64, 'riot_van', true);

  const zones: MapZone[] = [
    { id: 'south_terminal', name: '八王子南口ロータリー', en: 'SOUTH TERMINAL', rect: { x: 48, y: 3320, w: 3904, h: 632 }, tint: 0x26201f },
    { id: 'freight_yard', name: '旧貨物ヤード・線路跡', en: 'FREIGHT YARD', rect: { x: 48, y: 1120, w: 1320, h: 1940 }, tint: 0x2b241d },
    { id: 'u_road', name: '西放射線ユーロード', en: 'U-ROAD CORRIDOR', rect: { x: 1368, y: 1120, w: 1280, h: 1940 }, tint: 0x23262e },
    { id: 'misakicho', name: '三崎町・横山町繁華街', en: 'MISAKICHO', rect: { x: 2648, y: 1120, w: 1304, h: 1940 }, tint: 0x291f24 },
    { id: 'r20_line', name: '甲州街道・北口封鎖線', en: 'R20 QUARANTINE', rect: { x: 48, y: 48, w: 3904, h: 1072 }, tint: 0x1f2229 },
  ];

  const streetLights: StreetLight[] = [
    { x: 2000, y: 3480, radius: 240, color: 0xff541c },
    { x: 2000, y: 2640, radius: 240, color: 0xf59e0b },
    { x: 2000, y: 1840, radius: 230, color: 0xff7b3b },
    { x: 2000, y: 1040, radius: 230, color: 0xf59e0b },
    { x: 640, y: 2300, radius: 210, color: 0xfbbf24 },
    { x: 640, y: 1460, radius: 210, color: 0xff541c },
    { x: 3300, y: 2260, radius: 210, color: 0xf43f5e },
    { x: 3300, y: 1580, radius: 200, color: 0xfb923c },
    { x: 2000, y: 420, radius: 240, color: 0x34d399 },
  ];

  const crateSpawns: CrateSpawn[] = [];
  addCrate(crateSpawns, 1820, 3580, 'wood');
  addCrate(crateSpawns, 2200, 3580, 'wood');
  addCrate(crateSpawns, 1340, 2900, 'military', 'green');
  addCrate(crateSpawns, 2660, 2900, 'syringe');
  // Freight Yard heavy military loot!
  addCrate(crateSpawns, 620, 2540, 'military', 'blue');
  addCrate(crateSpawns, 640, 2120, 'military', 'blue');
  addCrate(crateSpawns, 620, 1680, 'military', 'purple');
  addCrate(crateSpawns, 360, 1460, 'military', 'gold');
  addCrate(crateSpawns, 1080, 1460, 'syringe');
  // U-Road center
  addCrate(crateSpawns, 2000, 2240, 'military', 'green');
  addCrate(crateSpawns, 2000, 1640, 'military', 'blue');
  addCrate(crateSpawns, 2000, 1200, 'syringe');
  // Misakicho
  addCrate(crateSpawns, 3300, 2600, 'wood');
  addCrate(crateSpawns, 3300, 1980, 'military', 'blue');
  addCrate(crateSpawns, 3300, 1520, 'syringe');
  addCrate(crateSpawns, 3640, 880, 'military', 'purple');
  // North R20
  addCrate(crateSpawns, 1320, 860, 'military', 'blue');
  addCrate(crateSpawns, 2680, 860, 'military', 'blue');
  addCrate(crateSpawns, 2000, 320, 'military', 'gold');

  const zombieSpawns: ZombieSpawn[] = [];
  addZombie(zombieSpawns, 1660, 3380, 'walker');
  addZombie(zombieSpawns, 2340, 3380, 'walker');
  addZombie(zombieSpawns, 1840, 2780, 'runner');
  addZombie(zombieSpawns, 2160, 2780, 'runner');
  addZombie(zombieSpawns, 2000, 2280, 'riot');
  addZombie(zombieSpawns, 2000, 1780, 'shrieker');
  // Freight Yard tough patrol
  addZombie(zombieSpawns, 620, 2740, 'walker');
  addZombie(zombieSpawns, 620, 2300, 'riot');
  addZombie(zombieSpawns, 620, 1860, 'riot');
  addZombie(zombieSpawns, 620, 1460, 'elite');
  addZombie(zombieSpawns, 1020, 2260, 'runner');
  // Misakicho
  addZombie(zombieSpawns, 3300, 2720, 'runner');
  addZombie(zombieSpawns, 3300, 2180, 'walker');
  addZombie(zombieSpawns, 3300, 1640, 'shrieker');
  addZombie(zombieSpawns, 3580, 1180, 'riot');
  // North finale
  addZombie(zombieSpawns, 1680, 1040, 'riot');
  addZombie(zombieSpawns, 2320, 1040, 'runner');
  addZombie(zombieSpawns, 1420, 840, 'elite');
  addZombie(zombieSpawns, 2000, 460, 'elite');
  addZombie(zombieSpawns, 2600, 840, 'walker');

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 2000, y: 3680 },
    neonArch: { x: 1800, y: 3254, w: 400, h: 28, label: '八王子駅・北口ユーロード' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates: [
      { x: 2000, y: 300 },
      { x: 360, y: 900 },
      { x: 3640, y: 900 },
      { x: 3640, y: 3440 },
    ],
    visualTheme: {
      baseColor: 0x222024,
      archColor: 0x7c2d12,
      archGlowColor: 0xff541c,
      roads: [
        { rect: { x: 48, y: 3340, w: WORLD_WIDTH - 96, h: 610 }, color: 0x332d2e, dashedAxis: 'h', dashColor: 0xfde68a },
        { rect: { x: 1740, y: 800, w: 520, h: 2540 }, color: 0x363236, dashedAxis: 'v', dashColor: 0xff541c },
        { rect: { x: 48, y: 780, w: WORLD_WIDTH - 96, h: 360 }, color: 0x312e33, dashedAxis: 'h', dashColor: 0xf59e0b },
      ],
      plazas: [
        { rect: { x: 130, y: 1420, w: 1120, h: 1440 }, color: 0x2c2620, gridColor: 0xf59e0b, gridStep: 68 },
        { rect: { x: 1460, y: 1620, w: 1080, h: 780 }, color: 0x38343c, gridColor: 0xff7b3b, gridStep: 52 },
        { rect: { x: 1320, y: 140, w: 1360, h: 620 }, color: 0x28292e, gridColor: 0xf59e0b, gridStep: 60 },
      ],
      crosswalks: [
        { x: 1800, y: 3330, count: 15 },
        { x: 1800, y: 1140, count: 15 },
      ],
      labels: [
        { text: '八王子駅 南口ロータリー', x: 2000, y: 3860, color: 0xfdba74 },
        { text: '旧貨物ヤード（軍用物資密集）', x: 640, y: 2780, color: 0xff7b3b },
        { text: '西放射線ユーロード', x: 2000, y: 2140, color: 0xfde68a },
        { text: '三崎町・横山町', x: 3300, y: 2300, color: 0xfda4af },
        { text: 'R20 甲州街道 封鎖線', x: 2000, y: 540, color: 0xff541c },
      ],
    },
  };
}

export function buildMapForArea(areaId: string): KabukichoMapData {
  switch (areaId) {
    case 'kichijoji':
      return buildKichijojiMap();
    case 'chofu':
      return buildChofuMap();
    case 'hachioji':
      return buildHachiojiMap();
    case 'shinjuku':
    default:
      return buildKabukichoMap();
  }
}
