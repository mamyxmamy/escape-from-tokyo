import { WORLD_HEIGHT, WORLD_WIDTH } from '../shared/constants';
import type { ItemTier, Rect, Vec2, ZombieType } from '../shared/types';

export type ObstacleKind =
  | 'building'
  | 'wall'
  | 'car'
  | 'riot_van'
  | 'barricade'
  | 'gate_pillar';

export interface MapObstacle extends Rect {
  id: string;
  kind: ObstacleKind;
  blocksLight: boolean;
  label?: string;
}

export interface MapZone {
  id: string;
  name: string;
  en: string;
  rect: Rect;
  tint: number;
}

export interface CrateSpawn {
  x: number;
  y: number;
  kind: 'wood' | 'military' | 'syringe';
  guaranteedMinTier?: ItemTier;
}

export interface ZombieSpawn {
  x: number;
  y: number;
  type: ZombieType;
}

export interface KabukichoMapData {
  width: number;
  height: number;
  playerSpawn: Vec2;
  neonArch: { x: number; y: number; w: number; h: number; label: string };
  zones: MapZone[];
  obstacles: MapObstacle[];
  crateSpawns: CrateSpawn[];
  zombieSpawns: ZombieSpawn[];
  extractionCandidates: Vec2[];
}

export function buildKabukichoMap(): KabukichoMapData {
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
  const t = 44;
  add(0, 0, WORLD_WIDTH, t, 'wall', true);
  add(0, WORLD_HEIGHT - t, WORLD_WIDTH, t, 'wall', true);
  add(0, 0, t, WORLD_HEIGHT, 'wall', true);
  add(WORLD_WIDTH - t, 0, t, WORLD_HEIGHT, 'wall', true);

  // =========================================================================
  // 1. SOUTH: Yasukuni-dori (y: 2260..2740) & Kabukicho Ichiban-gai Gate
  // =========================================================================
  // Abandoned vehicle barricades across Yasukuni-dori (leaving clean center corridor)
  add(220, 2440, 128, 56, 'car', true);
  add(470, 2520, 124, 54, 'car', true);
  add(730, 2420, 140, 58, 'riot_van', true);
  add(980, 2575, 118, 48, 'car', true);
  add(1710, 2565, 128, 54, 'car', true);
  add(1970, 2440, 142, 58, 'riot_van', true);
  add(2260, 2530, 122, 52, 'car', true);
  add(2490, 2435, 120, 54, 'car', true);

  // Low quarantine barricades near Yasukuni sides
  add(1080, 2360, 100, 22, 'barricade', false);
  add(1620, 2360, 100, 22, 'barricade', false);

  // Front facade buildings flanking Ichiban-gai Neon Arch (arch opening: x=1280..1520)
  add(80, 2190, 540, 130, 'building', true, '商業ビル西');
  add(690, 2200, 560, 115, 'building', true, '雑居ビル');
  add(1250, 2265, 34, 48, 'gate_pillar', true);
  add(1516, 2265, 34, 48, 'gate_pillar', true);
  add(1550, 2200, 340, 115, 'building', true, '一番街東');
  add(2020, 2190, 680, 125, 'building', true, '靖国沿いビル');

  // =========================================================================
  // 2. CENTER: Central Road -> Cinecity Square (x: 820..1860, y: 1080..2160)
  // =========================================================================
  // West block buildings flanking Central Road
  add(80, 1790, 520, 290, 'building', true, '西街区');
  add(80, 1340, 540, 310, 'building', true, '旧劇場跡');
  add(700, 1820, 240, 230, 'building', true);
  add(720, 1420, 160, 250, 'building', true);

  // Central Road flanking storefronts leaving straight dramatic corridor (x=1220..1580)
  add(1030, 1900, 170, 185, 'building', true);
  add(1600, 1900, 200, 185, 'building', true);
  add(1030, 1680, 150, 110, 'building', true);
  add(1620, 1680, 170, 110, 'building', true);

  // Cinecity Square (open high-risk arena: x=940..1860, y=1090..1620)
  // Abandoned riot police vehicles & tactical cover inside the plaza
  add(1130, 1330, 148, 60, 'riot_van', true, '機動隊');
  add(1510, 1210, 60, 145, 'riot_van', true, '機動隊');
  add(1335, 1450, 130, 46, 'car', true);
  add(1010, 1180, 95, 22, 'barricade', false);
  add(1690, 1470, 95, 22, 'barricade', false);

  // Cinema complex north edge of plaza
  add(980, 940, 360, 120, 'building', true, 'TOHO跡地');
  add(1480, 940, 340, 120, 'building', true, '封鎖シネマ');

  // =========================================================================
  // 3. EAST: Golden Gai Micro-Alley Labyrinth (x: 1920..2680, y: 1120..2160)
  // =========================================================================
  // Dense narrow alley blocks with blind corners & many enhancement crates
  add(1920, 1950, 160, 110, 'building', true);
  add(2155, 1950, 155, 110, 'building', true);
  add(2385, 1950, 170, 110, 'building', true);

  add(1920, 1745, 130, 125, 'building', true);
  add(2125, 1745, 180, 120, 'building', true);
  add(2380, 1735, 140, 135, 'building', true);
  add(2590, 1750, 100, 130, 'building', true);

  add(1920, 1530, 185, 115, 'building', true);
  add(2180, 1540, 130, 120, 'building', true);
  add(2385, 1525, 185, 120, 'building', true);

  add(1920, 1320, 135, 120, 'building', true);
  add(2130, 1320, 195, 120, 'building', true);
  add(2400, 1310, 145, 130, 'building', true);
  add(2605, 1330, 85, 130, 'building', true);

  add(1950, 1125, 170, 110, 'building', true);
  add(2210, 1125, 165, 110, 'building', true);
  add(2460, 1125, 170, 110, 'building', true);

  // =========================================================================
  // 4. NORTH: Hotel District -> Okubo Park Lockdown (x: 180..2600, y: 120..920)
  // =========================================================================
  // West hotel blocks
  add(150, 940, 420, 160, 'building', true, 'ホテル西');
  add(150, 560, 290, 230, 'building', true, 'ホテル群');
  add(540, 620, 260, 170, 'building', true);
  add(220, 220, 310, 190, 'building', true, '北側ホテル');
  add(640, 260, 240, 160, 'building', true);

  // East hotel / lockdown zone
  add(1980, 610, 290, 200, 'building', true, '封鎖ホテル');
  add(2360, 560, 290, 230, 'building', true);
  add(2020, 220, 270, 170, 'building', true);
  add(2390, 250, 250, 180, 'building', true);

  // Okubo Park open quarantine courtyard (north-center: x=960..1860, y=180..800)
  add(1040, 510, 145, 58, 'riot_van', true);
  add(1620, 495, 136, 56, 'car', true);
  add(1335, 650, 120, 22, 'barricade', false);
  add(1335, 310, 120, 22, 'barricade', false);
  add(1010, 260, 90, 22, 'barricade', false);
  add(1710, 260, 90, 22, 'barricade', false);

  // =========================================================================
  // Crates (1-bullet breakable wooden, high-tier military, enhancement syringe)
  // =========================================================================
  const crateSpawns: CrateSpawn[] = [
    // Right near spawn (South Yasukuni-dori) for instant gratification & testing
    { x: 1320, y: 2430, kind: 'wood' },
    { x: 1495, y: 2425, kind: 'wood' },
    { x: 1200, y: 2510, kind: 'syringe' },
    { x: 1620, y: 2480, kind: 'military', guaranteedMinTier: 'green' },
    { x: 860, y: 2560, kind: 'wood' },
    { x: 620, y: 2460, kind: 'wood' },
    { x: 380, y: 2580, kind: 'military', guaranteedMinTier: 'green' },
    { x: 1860, y: 2500, kind: 'wood' },
    { x: 2150, y: 2570, kind: 'wood' },
    { x: 2410, y: 2490, kind: 'military', guaranteedMinTier: 'blue' },

    // Central Road approaches
    { x: 1245, y: 2110, kind: 'wood' },
    { x: 1555, y: 2090, kind: 'wood' },
    { x: 1230, y: 1810, kind: 'wood' },
    { x: 1560, y: 1790, kind: 'syringe' },
    { x: 645, y: 1960, kind: 'wood' },
    { x: 645, y: 1620, kind: 'military', guaranteedMinTier: 'green' },
    { x: 960, y: 1730, kind: 'wood' },

    // Cinecity Square (High risk, high-tier military crates)
    { x: 1205, y: 1425, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 1405, y: 1345, kind: 'military', guaranteedMinTier: 'purple' },
    { x: 1605, y: 1290, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 1080, y: 1240, kind: 'wood' },
    { x: 1710, y: 1170, kind: 'wood' },
    { x: 1390, y: 1150, kind: 'syringe' },
    { x: 1650, y: 1530, kind: 'wood' },

    // Golden Gai Micro-Alley Labyrinth (dense enhancement syringes & loot)
    { x: 2118, y: 2005, kind: 'syringe' },
    { x: 2348, y: 2010, kind: 'wood' },
    { x: 2595, y: 2010, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 2088, y: 1805, kind: 'wood' },
    { x: 2342, y: 1795, kind: 'syringe' },
    { x: 2555, y: 1810, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 2145, y: 1595, kind: 'wood' },
    { x: 2350, y: 1585, kind: 'syringe' },
    { x: 2610, y: 1590, kind: 'military', guaranteedMinTier: 'purple' },
    { x: 2092, y: 1375, kind: 'syringe' },
    { x: 2362, y: 1375, kind: 'wood' },
    { x: 2575, y: 1395, kind: 'wood' },
    { x: 2160, y: 1170, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 2415, y: 1180, kind: 'syringe' },

    // Hotel District -> Okubo Park Lockdown Zone
    { x: 485, y: 740, kind: 'wood' },
    { x: 860, y: 700, kind: 'military', guaranteedMinTier: 'green' },
    { x: 585, y: 390, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 960, y: 350, kind: 'wood' },
    { x: 1400, y: 455, kind: 'military', guaranteedMinTier: 'purple' },
    { x: 1400, y: 230, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 1840, y: 390, kind: 'syringe' },
    { x: 1930, y: 740, kind: 'wood' },
    { x: 2325, y: 690, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 2330, y: 340, kind: 'wood' },
  ];

  // =========================================================================
  // Zombies (5 distinct types placed across the 4 Kabukicho districts)
  // =========================================================================
  const zombieSpawns: ZombieSpawn[] = [
    // South / Gate edge (gentle warm-up)
    { x: 1340, y: 2180, type: 'walker' },
    { x: 1470, y: 2160, type: 'walker' },
    { x: 920, y: 2450, type: 'walker' },
    { x: 1880, y: 2430, type: 'walker' },
    { x: 560, y: 2420, type: 'runner' },
    { x: 2220, y: 2420, type: 'runner' },

    // Central Road
    { x: 1310, y: 1940, type: 'walker' },
    { x: 1500, y: 1880, type: 'walker' },
    { x: 1400, y: 1730, type: 'runner' },
    { x: 650, y: 1760, type: 'walker' },
    { x: 650, y: 1460, type: 'runner' },

    // Cinecity Square (Riot shield zombies + Elite Mutant guarding high-tier crates!)
    { x: 1400, y: 1300, type: 'elite' },
    { x: 1220, y: 1510, type: 'riot' },
    { x: 1570, y: 1420, type: 'riot' },
    { x: 1120, y: 1210, type: 'walker' },
    { x: 1690, y: 1260, type: 'walker' },
    { x: 1310, y: 1160, type: 'runner' },
    { x: 1490, y: 1170, type: 'walker' },

    // Golden Gai Micro-Alley (Shrieker ambush + tight runners/walkers)
    { x: 2110, y: 1885, type: 'walker' },
    { x: 2345, y: 1895, type: 'shrieker' },
    { x: 2560, y: 1900, type: 'runner' },
    { x: 2295, y: 1670, type: 'walker' },
    { x: 2115, y: 1465, type: 'shrieker' },
    { x: 2490, y: 1465, type: 'runner' },
    { x: 2340, y: 1250, type: 'walker' },
    { x: 2560, y: 1245, type: 'riot' },

    // North Hotel District -> Okubo Park Lockdown Zone
    { x: 1260, y: 740, type: 'walker' },
    { x: 1530, y: 730, type: 'riot' },
    { x: 1400, y: 540, type: 'walker' },
    { x: 1180, y: 400, type: 'shrieker' },
    { x: 1640, y: 380, type: 'runner' },
    { x: 1410, y: 310, type: 'elite' },
    { x: 640, y: 490, type: 'walker' },
    { x: 420, y: 430, type: 'runner' },
    { x: 2150, y: 470, type: 'riot' },
    { x: 2350, y: 450, type: 'walker' },
  ];

  // Extraction zone candidates spread across far corners of Kabukicho
  const extractionCandidates: Vec2[] = [
    { x: 1400, y: 390 }, // Okubo Park north
    { x: 370, y: 490 }, // West Hotel zone
    { x: 2460, y: 470 }, // East Lockdown edge
    { x: 2420, y: 2580 }, // East Yasukuni
    { x: 380, y: 2580 }, // West Yasukuni
    { x: 1400, y: 1290 }, // Cinecity Plaza
  ];

  const zones: MapZone[] = [
    {
      id: 'yasukuni',
      name: '靖国通り・一番街ゲート',
      en: 'YASUKUNI-DORI / ICHIBAN-GAI',
      rect: { x: 44, y: 2220, w: WORLD_WIDTH - 88, h: 536 },
      tint: 0x1b1516,
    },
    {
      id: 'cinecity',
      name: 'セントラルロード・シネシティ広場',
      en: 'CENTRAL RD / CINECITY PLAZA',
      rect: { x: 600, y: 1060, w: 1260, h: 1140 },
      tint: 0x141920,
    },
    {
      id: 'goldengai',
      name: 'ゴールデン街 迷宮路地',
      en: 'GOLDEN-GAI ALLEYWAYS',
      rect: { x: 1880, y: 1060, w: 876, h: 1140 },
      tint: 0x1a1712,
    },
    {
      id: 'okubo',
      name: 'ホテル街・大久保公園封鎖区',
      en: 'HOTEL DISTRICT / OKUBO PARK',
      rect: { x: 44, y: 44, w: WORLD_WIDTH - 88, h: 980 },
      tint: 0x121918,
    },
  ];

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: 1400, y: 2500 },
    neonArch: { x: 1284, y: 2274, w: 232, h: 24, label: '歌舞伎町一番街' },
    zones,
    obstacles,
    crateSpawns,
    zombieSpawns,
    extractionCandidates,
  };
}

export function resolveCircleRect(pos: Vec2, radius: number, r: Rect): void {
  const closestX = Math.max(r.x, Math.min(pos.x, r.x + r.w));
  const closestY = Math.max(r.y, Math.min(pos.y, r.y + r.h));
  const dx = pos.x - closestX;
  const dy = pos.y - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius) return;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    pos.x += (dx / dist) * push;
    pos.y += (dy / dist) * push;
  } else {
    // Center is inside rect — push out nearest side
    const left = pos.x - r.x;
    const right = r.x + r.w - pos.x;
    const top = pos.y - r.y;
    const bottom = r.y + r.h - pos.y;
    const m = Math.min(left, right, top, bottom);
    if (m === left) pos.x = r.x - radius;
    else if (m === right) pos.x = r.x + r.w + radius;
    else if (m === top) pos.y = r.y - radius;
    else pos.y = r.y + r.h + radius;
  }
}

export function pointInRect(p: Vec2, r: Rect): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: Rect
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - r.x, r.x + r.w - x1, y1 - r.y, r.y + r.h - y1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-8) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}
