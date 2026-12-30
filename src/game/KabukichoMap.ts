import { ZOMBIE_STATS } from '../shared/constants';
import type { ItemTier, Rect, Vec2, ZombieType } from '../shared/types';

const CORE_SIZE = 4000;

export type ObstacleKind =
  | 'building'
  | 'wall'
  | 'car'
  | 'riot_van'
  | 'barricade'
  | 'gate_pillar'
  | 'water'
  | 'rail_viaduct'
  | 'red_brick'
  | 'cylinder_tower'
  | 'shrine'
  | 'counter'
  | 'pillar'
  | 'bus';

export type LandmarkKind =
  | 'statue'
  | 'clock_tower'
  | 'torii'
  | 'parasol'
  | 'queue_cones'
  | 'catenary_arch'
  | 'fountain'
  | 'godzilla';

export interface MapLandmark {
  x: number;
  y: number;
  radius: number;
  kind: LandmarkKind;
  label?: string;
  color?: number;
}

export interface MapObstacle extends Rect {
  id: string;
  kind: ObstacleKind;
  blocksLight: boolean;
  label?: string;
  /** Optional clockwise polygon vertices [x0, y0, x1, y1, ...]; x/y/w/h must hold tight AABB. */
  poly?: number[];
  /** Optional rail axis angle in radians (screen space) for angled rail_viaduct tracks. */
  trackAngle?: number;
  /** Multiplies 2.5D parallax height (e.g. 0.45 nagaya stall, 1.0 mid-rise, 1.5 flagship). */
  heightScale?: number;
  wallColor?: number;
  roofColor?: number;
  /** Accent neon/awning strip color on shopfront or bus livery stripe. */
  signColor?: number;
}

export interface MapZone {
  id: string;
  name: string;
  en: string;
  rect: Rect;
  tint: number;
}

export interface StreetLight {
  x: number;
  y: number;
  radius: number;
  color: number;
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

export interface ExtractionCandidate extends Vec2 {
  name?: string;
}

export interface ActiveExtractionPoint extends Vec2 {
  id: string;
  code: string;
  name: string;
}

export interface SidewalkShape {
  rect?: Rect;
  points?: number[];
  color?: number;
}

export interface ParkShape {
  points: number[];
  color?: number;
  trees?: { x: number; y: number; r: number }[];
}

export interface PolyArcadeShape {
  points: number[];
  roofColor: number;
  ribColor: number;
  axisAngle: number;
  label?: string;
}

export interface InteriorZoneShape {
  id?: string;
  rect: Rect;
  points?: number[];
  angle?: number;
  floorColor: number;
  tileColor: number;
  tileStep?: number;
  accentColor?: number;
  label?: string;
  entrances?: Rect[];
  entrancePolys?: number[][];
  escalatorRect?: Rect;
  escalatorPoly?: number[];
}

export interface PlazaShape {
  rect: Rect;
  points?: number[];
  angle?: number;
  color: number;
  gridColor?: number;
  gridStep?: number;
}

export interface LineCrosswalkShape {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  tactile?: boolean;
}

export interface StorefrontSignShape {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth?: number;
  color: number;
  label?: string;
}

export interface OverheadTrackCanopyShape {
  points: number[];
  trackAngle: number;
  color?: number;
  railColor?: number;
  trackCount?: 2 | 4;
  label?: string;
}

export interface RoadMarkingShape {
  kind: 'stop_line' | 'dashed_line' | 'bus_box';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width?: number;
  color?: number;
  label?: string;
}

export interface LanternStringShape {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: number;
  count?: number;
}

export interface BikeRowShape {
  x: number;
  y: number;
  len: number;
  vertical?: boolean;
}

export interface StairFlightShape {
  rect: Rect;
  steps?: number;
  horizontal?: boolean;
  color?: number;
}

export interface SwanBoatShape {
  x: number;
  y: number;
  angle: number;
}

export interface MapRaidConfig {
  pixelsPerMeter?: number;
  explorationDurationSec?: number;
  extractionDurationSec?: number;
  extractionRadius?: number;
  minExtractionDist?: number;
  midExtractionMaxDist?: number;
  moveSpeedMultiplier?: number;
  zombieSpeedMultiplier?: number;
  lightRangeMultiplier?: number;
  personalHaloRadius?: number;
  bulletRangeMultiplier?: number;
  radarWindowWorld?: number;
}

export interface MapVisualTheme {
  baseColor: number;
  archColor: number;
  archGlowColor: number;
  coreCutoutRect?: Rect;
  sidewalks?: SidewalkShape[];
  parks?: ParkShape[];
  roads: { rect: Rect; color: number; dashedAxis?: 'h' | 'v'; dashColor?: number }[];
  polyRoads?: {
    points: number[];
    color: number;
    centerLine?: { x1: number; y1: number; x2: number; y2: number; color: number };
  }[];
  plazas: PlazaShape[];
  interiors?: InteriorZoneShape[];
  roadMarkings?: RoadMarkingShape[];
  crosswalks: { x: number; y: number; count: number; vertical?: boolean }[];
  lineCrosswalks?: LineCrosswalkShape[];
  storefrontSigns?: StorefrontSignShape[];
  overheadTrackCanopies?: OverheadTrackCanopyShape[];
  arcades?: { rect: Rect; roofColor: number; ribColor: number; label?: string }[];
  polyArcades?: PolyArcadeShape[];
  lanternStrings?: LanternStringShape[];
  streetTrees?: { x: number; y: number; r: number }[];
  bikeRows?: BikeRowShape[];
  stairs?: StairFlightShape[];
  swanBoats?: SwanBoatShape[];
  labels: { text: string; x: number; y: number; color: number; size?: number }[];
}

export interface GeoOverlayConfig {
  /** World X/Y pixel coordinate matching anchorLat/anchorLon. */
  anchorX: number;
  anchorY: number;
  anchorLat: number;
  anchorLon: number;
  pixelsPerMeter: number;
  /** Optional meters-per-degree overrides matching map projection. */
  metersPerDegLat?: number;
  metersPerDegLon?: number;
  /** GSI tile zoom level (default 18: ~0.48m/px around Tokyo). */
  zoom?: number;
  /** Opacity of aerial photo layer under vector map (default 0.42). */
  alpha?: number;
  /** Tactical color grade tint (default 0x7a8fa6). */
  tint?: number;
  /** Optional attribution label required by GSI Terms of Use. */
  attribution?: string;
}

export interface KabukichoMapData {
  width: number;
  height: number;
  playerSpawn: Vec2;
  neonArch: { x: number; y: number; w: number; h: number; label: string };
  zones: MapZone[];
  obstacles: MapObstacle[];
  streetLights: StreetLight[];
  crateSpawns: CrateSpawn[];
  zombieSpawns: ZombieSpawn[];
  extractionCandidates: ExtractionCandidate[];
  visualTheme?: MapVisualTheme;
  landmarks?: MapLandmark[];
  backdrop?: { url: string; rect: Rect; alpha?: number };
  geoOverlay?: GeoOverlayConfig;
  raidConfig?: MapRaidConfig;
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

  // Perimeter quarantine walls (removed cleanly when translated into 8000x8000 open world)
  const t = 48;
  add(0, 0, CORE_SIZE, t, 'wall', true);
  add(0, CORE_SIZE - t, CORE_SIZE, t, 'wall', true);
  add(0, 0, t, CORE_SIZE, 'wall', true);
  add(CORE_SIZE - t, 0, t, CORE_SIZE, 'wall', true);

  // =========================================================================
  // 1. SOUTH: Yasukuni-dori (y: 3260..3950) & Kabukicho Ichiban-gai Gate
  //    Wide 540px boulevard with spacious vehicle spacing (real scale r=12)
  // =========================================================================
  add(280, 3540, 124, 52, 'car', true);
  add(640, 3690, 122, 50, 'car', true);
  add(1020, 3520, 174, 64, 'riot_van', true);
  add(1420, 3760, 122, 50, 'car', true);
  add(2440, 3750, 122, 50, 'car', true);
  add(2800, 3530, 174, 64, 'riot_van', true);
  add(3240, 3690, 122, 50, 'car', true);
  add(3580, 3520, 124, 52, 'car', true);

  // Low quarantine barricades near Yasukuni sides (wide 340px+ center opening)
  add(1540, 3430, 120, 22, 'barricade', false);
  add(2340, 3430, 120, 22, 'barricade', false);

  // Front facade buildings flanking Ichiban-gai Neon Arch (opening: x=1830..2170 = 340px wide!)
  add(90, 3140, 620, 180, 'building', true, '商業ビル西');
  add(940, 3150, 845, 170, 'building', true, '靖国通り西街区');
  add(1790, 3272, 38, 52, 'gate_pillar', true);
  add(2172, 3272, 38, 52, 'gate_pillar', true);
  add(2215, 3150, 445, 170, 'building', true, 'ドンキ角・一番街東');
  add(2860, 3140, 1020, 180, 'building', true, '靖国沿いビル');

  // =========================================================================
  // 2. CENTER: Central Road (460px wide!) -> Cinecity Square (1350x900px!)
  // =========================================================================
  // West district blocks with wide 220px+ avenues
  add(90, 2550, 620, 370, 'building', true, '西街区');
  add(90, 1940, 640, 380, 'building', true, '旧劇場跡');
  add(940, 2580, 340, 340, 'building', true);
  add(940, 1980, 240, 360, 'building', true);

  // Central Road flanking storefronts (corridor x=1770..2230 = 460px wide!)
  add(1490, 2740, 280, 210, 'building', true, 'セントラル西');
  add(2230, 2740, 290, 210, 'building', true, 'セントラル東');
  add(1490, 2460, 260, 140, 'building', true);
  add(2250, 2460, 260, 140, 'building', true);

  // Cinecity Square (huge open arena: x=1320..2670, y=1550..2450)
  // Real-scale riot police vehicles & tactical cover spaced generously
  add(1620, 1980, 176, 66, 'riot_van', true, '機動隊');
  add(2240, 1760, 66, 176, 'riot_van', true, '機動隊');
  add(1930, 2160, 128, 52, 'car', true);
  add(1460, 1740, 110, 22, 'barricade', false);
  add(2460, 2180, 110, 22, 'barricade', false);

  // Cinema complex north edge of plaza (leaving 320px central avenue north to Okubo Park!)
  add(1300, 1300, 540, 160, 'building', true, '東宝ビル（ゴジラヘッド）');
  add(2160, 1300, 520, 160, 'building', true, '封鎖シネマ');

  // =========================================================================
  // 3. EAST: Golden Gai Micro-Alley District (ALL alleys 165–195px wide!)
  // =========================================================================
  // Row 4 (south)
  add(2830, 2790, 210, 140, 'building', true);
  add(3220, 2790, 220, 140, 'building', true);
  add(3620, 2790, 220, 140, 'building', true);
  // Row 3
  add(2830, 2460, 200, 150, 'building', true);
  add(3210, 2460, 230, 150, 'building', true);
  add(3620, 2460, 220, 150, 'building', true);
  // Row 2
  add(2830, 2130, 220, 150, 'building', true);
  add(3230, 2130, 200, 150, 'building', true);
  add(3610, 2130, 230, 150, 'building', true);
  // Row 1
  add(2830, 1800, 200, 150, 'building', true);
  add(3210, 1800, 230, 150, 'building', true);
  add(3620, 1800, 220, 150, 'building', true);
  // North border strip of Golden Gai
  add(2850, 1480, 220, 140, 'building', true);
  add(3250, 1480, 220, 140, 'building', true);
  add(3650, 1480, 210, 140, 'building', true);

  // =========================================================================
  // 4. NORTH & WEST: Hotel District -> Okubo Park Lockdown (1450x920px!)
  // =========================================================================
  add(120, 1300, 560, 230, 'building', true, 'ホテル西');
  add(120, 740, 420, 310, 'building', true, 'ホテル群');
  add(760, 820, 340, 240, 'building', true);
  add(180, 240, 430, 260, 'building', true, '北側ホテル');
  add(840, 280, 320, 220, 'building', true);

  add(2880, 820, 420, 260, 'building', true, '封鎖ホテル');
  add(3500, 760, 380, 300, 'building', true);
  add(2900, 250, 390, 230, 'building', true);
  add(3510, 290, 360, 250, 'building', true);

  // Okubo Park open quarantine courtyard (x=1280..2730, y=180..1100)
  add(1490, 680, 174, 64, 'riot_van', true, '機動隊');
  add(2330, 660, 128, 52, 'car', true);
  add(1920, 860, 140, 22, 'barricade', false);
  add(1920, 360, 140, 22, 'barricade', false);
  add(1440, 310, 110, 22, 'barricade', false);
  add(2460, 310, 110, 22, 'barricade', false);

  // Surviving Kabukicho streetlamps & neon ambient light pools
  const streetLights: StreetLight[] = [
    // Yasukuni-dori boulevard lamps
    { x: 520, y: 3620, radius: 290, color: 0xfde68a },
    { x: 1180, y: 3620, radius: 300, color: 0xfde68a },
    { x: 2000, y: 3660, radius: 340, color: 0xffe4b5 },
    { x: 2820, y: 3620, radius: 300, color: 0xfde68a },
    { x: 3480, y: 3620, radius: 290, color: 0xfde68a },
    // Ichiban-gai neon arch spill
    { x: 2000, y: 3290, radius: 360, color: 0xf87171 },
    // Central Road corridor lamps
    { x: 2000, y: 2920, radius: 300, color: 0xfed7aa },
    { x: 2000, y: 2540, radius: 300, color: 0xbae6fd },
    // Cinecity Square floodlights
    { x: 1580, y: 2150, radius: 360, color: 0xfef3c7 },
    { x: 2420, y: 2150, radius: 360, color: 0xfef3c7 },
    { x: 2000, y: 1750, radius: 380, color: 0x93c5fd },
    { x: 2000, y: 1480, radius: 310, color: 0xfde68a },
    // Golden Gai warm lantern-alley pools
    { x: 3130, y: 2700, radius: 270, color: 0xfdba74 },
    { x: 3520, y: 2700, radius: 270, color: 0xfdba74 },
    { x: 3130, y: 2370, radius: 270, color: 0xfde68a },
    { x: 3520, y: 2370, radius: 270, color: 0xfdba74 },
    { x: 3130, y: 2040, radius: 270, color: 0xfdba74 },
    { x: 3520, y: 2040, radius: 270, color: 0xfde68a },
    { x: 3130, y: 1710, radius: 270, color: 0xfdba74 },
    { x: 3520, y: 1710, radius: 270, color: 0xfdba74 },
    // West avenues
    { x: 820, y: 2340, radius: 280, color: 0xbae6fd },
    { x: 820, y: 1720, radius: 280, color: 0xfde68a },
    // Hotel district & Okubo Park lamps
    { x: 640, y: 600, radius: 300, color: 0xbae6fd },
    { x: 2000, y: 980, radius: 340, color: 0x6ee7b7 },
    { x: 2000, y: 540, radius: 380, color: 0xa7f3d0 },
    { x: 3380, y: 640, radius: 300, color: 0xbae6fd },
  ];

  // =========================================================================
  // Crates (~60 crates across all 4 zones, 1-bullet breakable)
  // =========================================================================
  const crateSpawns: CrateSpawn[] = [
    // South Yasukuni-dori (easy starter loot + syringe right near spawn!)
    { x: 1900, y: 3560, kind: 'wood' },
    { x: 2110, y: 3555, kind: 'wood' },
    { x: 1750, y: 3680, kind: 'syringe' },
    { x: 2260, y: 3660, kind: 'military', guaranteedMinTier: 'green' },
    { x: 1260, y: 3660, kind: 'wood' },
    { x: 880, y: 3580, kind: 'wood' },
    { x: 520, y: 3480, kind: 'military', guaranteedMinTier: 'green' },
    { x: 240, y: 3740, kind: 'wood' },
    { x: 2640, y: 3640, kind: 'wood' },
    { x: 3080, y: 3590, kind: 'wood' },
    { x: 3460, y: 3470, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 3740, y: 3740, kind: 'wood' },

    // Central Road & West side streets
    { x: 1850, y: 3050, kind: 'wood' },
    { x: 2150, y: 3020, kind: 'wood' },
    { x: 1840, y: 2680, kind: 'wood' },
    { x: 2160, y: 2650, kind: 'syringe' },
    { x: 820, y: 2740, kind: 'wood' },
    { x: 820, y: 2220, kind: 'military', guaranteedMinTier: 'green' },
    { x: 1360, y: 2560, kind: 'wood' },
    { x: 420, y: 2380, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 820, y: 1760, kind: 'wood' },

    // Cinecity Square (High risk, high-tier military crates)
    { x: 1740, y: 2160, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 2000, y: 1960, kind: 'military', guaranteedMinTier: 'purple' },
    { x: 2420, y: 1840, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 1520, y: 1820, kind: 'wood' },
    { x: 2540, y: 1680, kind: 'wood' },
    { x: 2000, y: 1640, kind: 'syringe' },
    { x: 2490, y: 2300, kind: 'wood' },
    { x: 1460, y: 2260, kind: 'syringe' },

    // Golden Gai Wide-Alley District (dense enhancement syringes & loot!)
    { x: 3120, y: 2860, kind: 'syringe' },
    { x: 3520, y: 2860, kind: 'wood' },
    { x: 3890, y: 2860, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 3120, y: 2530, kind: 'wood' },
    { x: 3520, y: 2530, kind: 'syringe' },
    { x: 3890, y: 2530, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 3120, y: 2200, kind: 'wood' },
    { x: 3520, y: 2200, kind: 'syringe' },
    { x: 3890, y: 2200, kind: 'military', guaranteedMinTier: 'purple' },
    { x: 3120, y: 1870, kind: 'syringe' },
    { x: 3520, y: 1870, kind: 'wood' },
    { x: 3890, y: 1870, kind: 'wood' },
    { x: 3140, y: 1550, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 3540, y: 1550, kind: 'syringe' },
    { x: 2740, y: 2370, kind: 'wood' },
    { x: 2740, y: 1710, kind: 'syringe' },

    // North Hotel District -> Okubo Park Lockdown Zone
    { x: 640, y: 1080, kind: 'wood' },
    { x: 1180, y: 1020, kind: 'military', guaranteedMinTier: 'green' },
    { x: 690, y: 420, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 1320, y: 490, kind: 'wood' },
    { x: 2000, y: 620, kind: 'military', guaranteedMinTier: 'purple' },
    { x: 2000, y: 240, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 2660, y: 540, kind: 'syringe' },
    { x: 2800, y: 1040, kind: 'wood' },
    { x: 3390, y: 920, kind: 'military', guaranteedMinTier: 'blue' },
    { x: 3390, y: 390, kind: 'wood' },
    { x: 320, y: 620, kind: 'syringe' },
    { x: 3740, y: 620, kind: 'wood' },
  ];

  // =========================================================================
  // Zombies (5 distinct types distributed cleanly across 4000x4000)
  // =========================================================================
  const zombieSpawns: ZombieSpawn[] = [
    // South / Gate edge
    { x: 1920, y: 3160, type: 'walker' },
    { x: 2090, y: 3140, type: 'walker' },
    { x: 1320, y: 3560, type: 'walker' },
    { x: 2680, y: 3560, type: 'walker' },
    { x: 760, y: 3500, type: 'runner' },
    { x: 3200, y: 3480, type: 'runner' },
    { x: 1560, y: 3370, type: 'walker' },

    // Central Road & West
    { x: 1870, y: 2860, type: 'walker' },
    { x: 2130, y: 2790, type: 'walker' },
    { x: 2000, y: 2560, type: 'runner' },
    { x: 820, y: 2520, type: 'walker' },
    { x: 820, y: 2060, type: 'runner' },
    { x: 520, y: 2380, type: 'walker' },

    // Cinecity Square (Riot shields + Elite Mutant!)
    { x: 2000, y: 1860, type: 'elite' },
    { x: 1740, y: 2220, type: 'riot' },
    { x: 2280, y: 2060, type: 'riot' },
    { x: 1540, y: 1680, type: 'walker' },
    { x: 2480, y: 1720, type: 'walker' },
    { x: 1840, y: 1620, type: 'runner' },
    { x: 2160, y: 1620, type: 'walker' },
    { x: 1460, y: 2080, type: 'runner' },

    // Golden Gai Wide-Alley District (Shrieker ambushes)
    { x: 3120, y: 2680, type: 'walker' },
    { x: 3520, y: 2680, type: 'shrieker' },
    { x: 3860, y: 2680, type: 'runner' },
    { x: 3120, y: 2360, type: 'walker' },
    { x: 3520, y: 2360, type: 'walker' },
    { x: 3120, y: 2040, type: 'shrieker' },
    { x: 3520, y: 2040, type: 'runner' },
    { x: 3860, y: 2040, type: 'walker' },
    { x: 3120, y: 1700, type: 'walker' },
    { x: 3520, y: 1700, type: 'riot' },
    { x: 2740, y: 2040, type: 'walker' },

    // North Hotel District -> Okubo Park Lockdown Zone
    { x: 1820, y: 1040, type: 'walker' },
    { x: 2200, y: 1040, type: 'riot' },
    { x: 2000, y: 780, type: 'walker' },
    { x: 1680, y: 540, type: 'shrieker' },
    { x: 2360, y: 520, type: 'runner' },
    { x: 2000, y: 420, type: 'elite' },
    { x: 880, y: 660, type: 'walker' },
    { x: 640, y: 560, type: 'runner' },
    { x: 3140, y: 640, type: 'riot' },
    { x: 3440, y: 620, type: 'walker' },
    { x: 2680, y: 840, type: 'walker' },
    { x: 1320, y: 840, type: 'runner' },
  ];

  // Safety pass: push any crate or zombie cleanly out of obstacle rectangles
  for (const c of crateSpawns) {
    const pos = { x: c.x, y: c.y };
    for (const o of obstacles) {
      resolveCircleRect(pos, c.kind === 'military' ? 20 : 18, o);
    }
    c.x = pos.x;
    c.y = pos.y;
  }
  for (const z of zombieSpawns) {
    const pos = { x: z.x, y: z.y };
    const r = ZOMBIE_STATS[z.type].radius + 4;
    for (const o of obstacles) {
      resolveCircleRect(pos, r, o);
    }
    z.x = pos.x;
    z.y = pos.y;
  }

  const extractionCandidates: Vec2[] = [
    { x: 2000, y: 520 }, // Okubo Park north center
    { x: 620, y: 640 }, // West Hotel avenue
    { x: 3380, y: 640 }, // East Lockdown edge
    { x: 3560, y: 3740 }, // East Yasukuni
    { x: 460, y: 3740 }, // West Yasukuni
    { x: 2000, y: 1860 }, // Cinecity Plaza
  ];

  const zones: MapZone[] = [
    {
      id: 'yasukuni',
      name: '靖国通り・一番街ゲート',
      en: 'YASUKUNI-DORI / ICHIBAN-GAI',
      rect: { x: 48, y: 3220, w: CORE_SIZE - 96, h: 732 },
      tint: 0x2a2427,
    },
    {
      id: 'cinecity',
      name: 'セントラルロード・シネシティ広場',
      en: 'CENTRAL RD / CINECITY PLAZA',
      rect: { x: 760, y: 1480, w: 2020, h: 1740 },
      tint: 0x222b36,
    },
    {
      id: 'goldengai',
      name: 'ゴールデン街 路地街',
      en: 'GOLDEN-GAI ALLEYWAYS',
      rect: { x: 2780, y: 1440, w: 1172, h: 1780 },
      tint: 0x2d2721,
    },
    {
      id: 'okubo',
      name: 'ホテル街・大久保公園封鎖区',
      en: 'HOTEL DISTRICT / OKUBO PARK',
      rect: { x: 48, y: 48, w: CORE_SIZE - 96, h: 1400 },
      tint: 0x1f2d29,
    },
  ];

  const landmarks: MapLandmark[] = [
    { x: 1570, y: 1450, radius: 34, kind: 'godzilla', label: 'GODZILLA HEAD', color: 0x38bdf8 },
    { x: 2435, y: 3110, radius: 14, kind: 'queue_cones', label: 'ドンキ前', color: 0xfbbf24 },
  ];

  return {
    width: CORE_SIZE,
    height: CORE_SIZE,
    playerSpawn: { x: 2000, y: 3680 },
    neonArch: { x: 1830, y: 3290, w: 340, h: 26, label: '歌舞伎町一番街' },
    zones,
    obstacles,
    streetLights,
    crateSpawns,
    zombieSpawns,
    extractionCandidates,
    landmarks,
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

/**
 * In screen coordinates (+x right, +y down), shoelace sum > 0 means clockwise winding.
 * Normalizing polygons clockwise ensures edge outward normal is (dy/len, -dx/len).
 */
export function ensureClockwisePoly(pts: number[]): number[] {
  const n = pts.length;
  if (n < 6) return pts.slice();
  let sum = 0;
  for (let i = 0; i < n; i += 2) {
    const ni = (i + 2) % n;
    sum += pts[i] * pts[ni + 1] - pts[ni] * pts[i + 1];
  }
  if (sum >= 0) return pts.slice();
  const rev: number[] = [];
  for (let i = n - 2; i >= 0; i -= 2) {
    rev.push(pts[i], pts[i + 1]);
  }
  return rev;
}

export function computePolyBounds(pts: number[]): Rect {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i];
    const y = pts[i + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

export function pointInPolygon(px: number, py: number, poly: number[]): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const xi = poly[i];
    const yi = poly[i + 1];
    const xj = poly[j];
    const yj = poly[j + 1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInObstacle(p: Vec2, o: MapObstacle): boolean {
  if (p.x < o.x || p.x > o.x + o.w || p.y < o.y || p.y > o.y + o.h) return false;
  if (o.poly && o.poly.length >= 6) {
    return pointInPolygon(p.x, p.y, o.poly);
  }
  return true;
}

export function closestObstacleNormal(p: Vec2, o: MapObstacle): Vec2 {
  const poly = o.poly;
  if (!poly || poly.length < 6) {
    const dl = Math.abs(p.x - o.x);
    const dr = Math.abs(o.x + o.w - p.x);
    const dt = Math.abs(p.y - o.y);
    const db = Math.abs(o.y + o.h - p.y);
    const m = Math.min(dl, dr, dt, db);
    if (m === dl) return { x: -1, y: 0 };
    if (m === dr) return { x: 1, y: 0 };
    if (m === dt) return { x: 0, y: -1 };
    return { x: 0, y: 1 };
  }
  let bestDistSq = Infinity;
  let bestNx = 0;
  let bestNy = -1;
  const n = poly.length;
  for (let i = 0; i < n; i += 2) {
    const ni = (i + 2) % n;
    const ax = poly[i];
    const ay = poly[i + 1];
    const bx = poly[ni];
    const by = poly[ni + 1];
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq < 1e-8) continue;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * abx + (p.y - ay) * aby) / abLenSq));
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      const len = Math.sqrt(abLenSq);
      bestNx = aby / len;
      bestNy = -abx / len;
    }
  }
  return { x: bestNx, y: bestNy };
}

export function resolveCircleObstacle(pos: Vec2, radius: number, o: MapObstacle): void {
  if (
    pos.x + radius <= o.x ||
    pos.x - radius >= o.x + o.w ||
    pos.y + radius <= o.y ||
    pos.y - radius >= o.y + o.h
  ) {
    return;
  }
  const poly = o.poly;
  if (!poly || poly.length < 6) {
    resolveCircleRect(pos, radius, o);
    return;
  }

  let bestDistSq = Infinity;
  let bestCx = pos.x;
  let bestCy = pos.y;
  let bestNx = 0;
  let bestNy = -1;
  const n = poly.length;

  for (let i = 0; i < n; i += 2) {
    const ni = (i + 2) % n;
    const ax = poly[i];
    const ay = poly[i + 1];
    const bx = poly[ni];
    const by = poly[ni + 1];
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq < 1e-8) continue;
    const t = Math.max(0, Math.min(1, ((pos.x - ax) * abx + (pos.y - ay) * aby) / abLenSq));
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const dx = pos.x - cx;
    const dy = pos.y - cy;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestCx = cx;
      bestCy = cy;
      const len = Math.sqrt(abLenSq);
      bestNx = aby / len;
      bestNy = -abx / len;
    }
  }

  const inside = pointInPolygon(pos.x, pos.y, poly);
  if (!inside && bestDistSq >= radius * radius) return;

  if (inside) {
    pos.x = bestCx + bestNx * radius;
    pos.y = bestCy + bestNy * radius;
  } else if (bestDistSq > 1e-6) {
    const dist = Math.sqrt(bestDistSq);
    const push = radius - dist;
    pos.x += ((pos.x - bestCx) / dist) * push;
    pos.y += ((pos.y - bestCy) / dist) * push;
  } else {
    pos.x = bestCx + bestNx * radius;
    pos.y = bestCy + bestNy * radius;
  }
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
