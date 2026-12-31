import {
  computePolyBounds,
  ensureClockwisePoly,
  type InteriorZoneShape,
  type LineCrosswalkShape,
  type ObstacleKind,
  type PlazaShape,
  type SidewalkShape,
  type StorefrontSignShape,
} from '../../KabukichoMap';
import type { Rect } from '../../../shared/types';
import { makeRibbonPoly, type ObstacleStyle } from '../mapUtils';

// ============================================================================
// 吉祥寺コア 航空写真／WGS84実座標完全再現（1m = 14.0px）
// World: 10640 x 16800 px  (760.0m E-W × 1200.0m N-S)
// Anchor: (0m E, 0m N) = JR吉祥寺駅 南北自由通路 (35.703085°N, 139.579775°E)
//   X0 = 6230 (e ∈ [-445m, +315m])
//   Y0 = 7980 (n ∈ [-630m, +570m])
//   North: 武蔵野八幡宮 (e=+41.2, n=+525.4)
//   West : 吉祥寺通り〜自然文化園・弁天池・水生物園 (e=-430..-168)
//   East : ヨドバシ前〜末広通り〜ひょうたん橋 (e=+167..+281)
//   South: 井の頭恩賜公園・井の頭池全域 (n=-615)
// Player radius: 12px → 24px ≈ 1.71m (4.0m = 56px alleys are tight & playable)
// ============================================================================

export const KICHIJOJI_WIDTH = 10640;
export const KICHIJOJI_HEIGHT = 16800;
export const X0 = 6230;
export const Y0 = 7980;
export const M = 14.0;

export const ANCHOR_LAT = 35.703085;
export const ANCHOR_LON = 139.579775;
export const METERS_PER_DEG_LAT = 110952;
export const METERS_PER_DEG_LON = 90163;

export const wgsToEN = (lat: number, lon: number): [number, number] => [
  (lon - ANCHOR_LON) * METERS_PER_DEG_LON,
  (lat - ANCHOR_LAT) * METERS_PER_DEG_LAT,
];

export const KICHIJOJI_WGS84_ANCHORS: Record<string, { lat: number; lon: number; e: number; n: number; label: string }> = {
  jr_station: { lat: 35.703085, lon: 139.579775, e: 0.0, n: 0.0, label: 'JR吉祥寺駅' },
  atre_east: { lat: 35.703065, lon: 139.580213, e: 39.5, n: -2.2, label: 'アトレ東館' },
  atre_west: { lat: 35.703264, lon: 139.578311, e: -132.0, n: 19.9, label: 'アトレ西口' },
  kirarina: { lat: 35.702798, lon: 139.579997, e: 20.0, n: -31.8, label: 'キラリナ京王' },
  hachimangu: { lat: 35.707821, lon: 139.580232, e: 41.2, n: 525.4, label: '武蔵野八幡宮' },
  anyoji: { lat: 35.707529, lon: 139.580442, e: 60.1, n: 493.0, label: '安養寺' },
  renjoji: { lat: 35.706559, lon: 139.5795, e: -24.8, n: 385.4, label: '蓮乗寺' },
  kosenji: { lat: 35.706448, lon: 139.579908, e: 12.0, n: 373.1, label: '光専寺' },
  gessoji: { lat: 35.706076, lon: 139.580422, e: 58.3, n: 331.8, label: '月窓寺' },
  sunroad_north: { lat: 35.706742, lon: 139.580548, e: 69.7, n: 405.7, label: 'サンロード北口' },
  seiyu: { lat: 35.705779, lon: 139.581258, e: 133.7, n: 298.9, label: '西友吉祥寺店' },
  yodobashi: { lat: 35.704763, lon: 139.58163, e: 167.3, n: 186.2, label: 'ヨドバシ吉祥寺' },
  coppice: { lat: 35.70495, lon: 139.579416, e: -32.4, n: 206.9, label: 'コピス吉祥寺' },
  loft_inariya: { lat: 35.705328, lon: 139.579051, e: -65.3, n: 248.9, label: 'いなりやビル' },
  cosmo_bldg: { lat: 35.704371, lon: 139.578956, e: -73.8, n: 142.7, label: '吉祥寺コスモ' },
  rengakan: { lat: 35.704409, lon: 139.578728, e: -94.4, n: 146.9, label: 'レンガ館モール' },
  satou: { lat: 35.703962, lon: 139.579042, e: -66.1, n: 97.3, label: 'さとう' },
  tokyu_dept: { lat: 35.704986, lon: 139.577855, e: -173.1, n: 210.9, label: '東急百貨店' },
  excel_hotel_tokyu: { lat: 35.706223, lon: 139.578509, e: -114.1, n: 348.2, label: 'エクセルホテル東急' },
  parco: { lat: 35.70359, lon: 139.577914, e: -167.8, n: 56.0, label: '吉祥寺PARCO' },
  uniqlo: { lat: 35.703726, lon: 139.577334, e: -220.1, n: 71.1, label: 'ユニクロ吉祥寺店' },
  nakamichi_entry: { lat: 35.703511, lon: 139.577326, e: -220.8, n: 47.3, label: '中道通り入口' },
  odeon: { lat: 35.702846, lon: 139.580938, e: 104.9, n: -26.5, label: '吉祥寺オデヲン' },
  labi_yamada: { lat: 35.702345, lon: 139.580891, e: 100.6, n: -82.1, label: 'LABI吉祥寺' },
  suehiro_entry: { lat: 35.702098, lon: 139.581087, e: 118.3, n: -109.5, label: '末広通り入口' },
  tokyu_rei: { lat: 35.701649, lon: 139.58032, e: 49.1, n: -159.3, label: '東急REIホテル' },
  musashino_kokaido: { lat: 35.701529, lon: 139.579825, e: 4.5, n: -172.6, label: '武蔵野公会堂' },
  marui: { lat: 35.701963, lon: 139.57923, e: -49.1, n: -124.5, label: '丸井吉祥寺店' },
  donki_south: { lat: 35.702378, lon: 139.578405, e: -123.5, n: -78.4, label: 'ドン・キホーテ' },
  iseya_honten: { lat: 35.702427, lon: 139.576724, e: -275.1, n: -73.0, label: 'いせや総本店' },
  iseya_park: { lat: 35.700621, lon: 139.578121, e: -149.1, n: -273.4, label: 'いせや公園店' },
  suiseibutsukan: { lat: 35.700398, lon: 139.575425, e: -392.2, n: -298.1, label: '水生物館' },
  boat_pier: { lat: 35.699516, lon: 139.577513, e: -203.9, n: -396.0, label: 'ボート場' },
  hyotan_east: { lat: 35.697545, lon: 139.582529, e: 248.3, n: -614.7, label: 'ひょうたん橋' },
};

export const mx = (e: number): number => X0 + e * M;
export const my = (n: number): number => Y0 - n * M;

export const rectM = (eMin: number, nMin: number, eMax: number, nMax: number): Rect => ({
  x: mx(eMin),
  y: my(nMax),
  w: (eMax - eMin) * M,
  h: (nMax - nMin) * M,
});

export const polyM = (pairs: [number, number][]): number[] => {
  const out: number[] = [];
  for (const [e, n] of pairs) out.push(mx(e), my(n));
  return out;
};

// Grid bearing constants (CCW radians in meter (e, n) space) — verified directly on GSI zoom-18 aerial photo!
export const THETA_JR = Math.atan2(0.016, 1); // +0.92° almost horizontal JR Chuo/Sobu tracks
export const THETA_GRID = Math.atan2(-0.377, 1); // -20.66° WNW->ESE grid perpendicular to NNE shopping avenues
export const THETA_ITSUKAICHI = Math.atan2(-0.195, 1); // WNW->ESE Itsukaichi-kaido
export const THETA_INOKASHIRA = Math.atan2(-0.24, 1); // WNW->ESE Inokashira-dori
export const THETA_SUEHIRO = Math.atan2(-0.33, 1); // WNW->ESE Suehiro-dori
export const THETA_OODORI = Math.atan2(1, 0.377) - Math.PI / 2; // -20.66° NNE Kichijoji Oodori
export const THETA_SUNROAD = Math.atan2(1, 0.377) - Math.PI / 2; // -20.66° NNE Sunroad (matches real white arcade roof!)
export const THETA_KOEN = Math.atan2(1, 0.377) - Math.PI / 2; // -20.66° NNE Koen-dori / Musashi-dori
export const THETA_NANAI = Math.atan2(-1, -0.377) + Math.PI / 2; // SSW Nanaibashi-dori

// Helper to interpolate piecewise polylines
function samplePolylineE(nodes: [number, number][], n: number): number {
  for (let i = 0; i < nodes.length - 1; i++) {
    const [e1, n1] = nodes[i];
    const [e2, n2] = nodes[i + 1];
    if (n <= n1 && n >= n2) {
      const t = (n1 - n) / Math.max(0.001, n1 - n2);
      return e1 + (e2 - e1) * t;
    }
  }
  return n > nodes[0][1] ? nodes[0][0] : nodes[nodes.length - 1][0];
}

function samplePolylineN(nodes: [number, number][], e: number): number {
  for (let i = 0; i < nodes.length - 1; i++) {
    const [e1, n1] = nodes[i];
    const [e2, n2] = nodes[i + 1];
    if (e >= e1 && e <= e2) {
      const t = (e - e1) / Math.max(0.001, e2 - e1);
      return n1 + (n2 - n1) * t;
    }
  }
  return e < nodes[0][0] ? nodes[0][1] : nodes[nodes.length - 1][1];
}

// Verified GSI zoom-18 aerial centerlines (meters relative to JR Kichijoji Station)
export const jrN = (e: number): number => 12.0 + 0.016 * e;
export const itsukaichiN = (e: number): number => 434.0 - 0.195 * e;
export const heiwaN = (e: number): number => 38.0 + 0.008 * e;
export const sunroadE = (n: number): number => 13.0 + 0.377 * (n - 82);
export const honchoShindoE = (n: number): number => 56.0 + 0.377 * (n - 100);
export const suehiroN = (e: number): number => -120.0 - 0.33 * (e - 62);

export const OODORI_NODES: [number, number][] = [
  [242, 515],
  [195, 388],
  [150, 268],
  [112, 168],
  [85, 92],
  [82, 42],
  [76, -32],
  [60, -108],
];
export const oodoriE = (n: number): number => samplePolylineE(OODORI_NODES, n);

export const KEIO_NODES: [number, number][] = [
  [40, -68],
  [82, -148],
  [118, -238],
  [148, -338],
  [182, -432],
  [222, -520],
  [264, -604],
];
export const keioE = (n: number): number => samplePolylineE(KEIO_NODES, n);

export const INOKASHIRA_NODES: [number, number][] = [
  [-445, -172],
  [-320, -110],
  [-268, -68],
  [-160, -76],
  [-60, -100],
  [60, -124],
  [180, -158],
  [315, -192],
];
export const inokashiraN = (e: number): number => samplePolylineN(INOKASHIRA_NODES, e);

export const KOEN_NODES: [number, number][] = [
  [-12, 558],
  [-50, 456],
  [-96, 336],
  [-132, 240],
  [-166, 152],
  [-195, 75],
  [-220, 10],
  [-268, -68],
];
export const koenE = (n: number): number => samplePolylineE(KOEN_NODES, n);

export const KICHIJOJI_DORI_NODES: [number, number][] = [
  [-82, 560],
  [-125, 430],
  [-170, 290],
  [-212, 160],
  [-250, 40],
  [-268, -68],
  [-330, -110],
  [-405, -240],
  [-430, -340],
  [-435, -620],
];
export const kichijojiDoriE = (n: number): number => samplePolylineE(KICHIJOJI_DORI_NODES, n);

export const NANAIBASHI_NODES: [number, number][] = [
  [-62, -102],
  [-98, -184],
  [-142, -268],
  [-192, -326],
  [-256, -356],
];
export const nanaibashiE = (n: number): number => samplePolylineE(NANAIBASHI_NODES, n);

export interface KichijojiBuildCtx {
  add: (
    x: number,
    y: number,
    w: number,
    h: number,
    kind: ObstacleKind,
    blocksLight?: boolean,
    label?: string,
    style?: ObstacleStyle
  ) => void;
  addPoly: (
    points: number[],
    kind: ObstacleKind,
    blocksLight?: boolean,
    label?: string,
    trackAngle?: number,
    style?: ObstacleStyle
  ) => void;
  interiors: InteriorZoneShape[];
  storefrontSigns: StorefrontSignShape[];
}

// Local-to-world transform for an oriented box centered at (ce, cn) with CCW meter angle thetaRad
export function localToEN(
  ce: number,
  cn: number,
  lx: number,
  ly: number,
  thetaRad: number
): [number, number] {
  const c = Math.cos(thetaRad);
  const s = Math.sin(thetaRad);
  return [ce + lx * c - ly * s, cn + lx * s + ly * c];
}

/**
 * Returns 4 corners in meter [e, n] space ordered NW -> NE -> SE -> SW
 * (clockwise in screen coordinates for outward normal calculations).
 */
export function orientedQuadM(
  ce: number,
  cn: number,
  wM: number,
  dM: number,
  thetaRad: number
): [number, number][] {
  const hw = wM / 2;
  const hd = dM / 2;
  return [
    localToEN(ce, cn, -hw, hd, thetaRad), // NW
    localToEN(ce, cn, hw, hd, thetaRad), // NE
    localToEN(ce, cn, hw, -hd, thetaRad), // SE
    localToEN(ce, cn, -hw, -hd, thetaRad), // SW
  ];
}

export function orientedPolyPx(
  ce: number,
  cn: number,
  wM: number,
  dM: number,
  thetaRad: number
): number[] {
  return ensureClockwisePoly(polyM(orientedQuadM(ce, cn, wM, dM, thetaRad)));
}

export const addRectM = (
  ctx: KichijojiBuildCtx,
  eMin: number,
  nMin: number,
  eMax: number,
  nMax: number,
  kind: ObstacleKind,
  blocksLight = true,
  label?: string,
  style?: ObstacleStyle
): void => {
  const r = rectM(eMin, nMin, eMax, nMax);
  ctx.add(r.x, r.y, r.w, r.h, kind, blocksLight, label, style);
};

export const addOrientedRectM = (
  ctx: KichijojiBuildCtx,
  ce: number,
  cn: number,
  wM: number,
  dM: number,
  thetaRad: number,
  kind: ObstacleKind,
  blocksLight = true,
  label?: string,
  style?: ObstacleStyle
): void => {
  ctx.addPoly(orientedPolyPx(ce, cn, wM, dM, thetaRad), kind, blocksLight, label, undefined, style);
};

export const addOrientedChamferM = (
  ctx: KichijojiBuildCtx,
  ce: number,
  cn: number,
  wM: number,
  dM: number,
  thetaRad: number,
  chM: number,
  kind: 'building' | 'red_brick' | 'shrine',
  label?: string,
  style?: ObstacleStyle
): void => {
  const hw = wM / 2;
  const hd = dM / 2;
  const c = Math.min(chM, wM * 0.3, dM * 0.3);
  const localPts: [number, number][] = [
    [-hw + c, hd],
    [hw - c, hd],
    [hw, hd - c],
    [hw, -hd + c],
    [hw - c, -hd],
    [-hw + c, -hd],
    [-hw, -hd + c],
    [-hw, hd - c],
  ];
  const poly = polyM(localPts.map(([lx, ly]) => localToEN(ce, cn, lx, ly, thetaRad)));
  ctx.addPoly(poly, kind, true, label, undefined, style);
};

export const addPolyObsM = (
  ctx: KichijojiBuildCtx,
  pairs: [number, number][],
  kind: ObstacleKind,
  blocksLight = true,
  label?: string,
  style?: ObstacleStyle
): void => {
  ctx.addPoly(polyM(pairs), kind, blocksLight, label, undefined, style);
};

export const addWaterPolyM = (
  ctx: KichijojiBuildCtx,
  pairs: [number, number][],
  label?: string
): void => {
  ctx.addPoly(polyM(pairs), 'water', false, label);
};

export const addRailSegM = (
  ctx: KichijojiBuildCtx,
  e1: number,
  n1: number,
  e2: number,
  n2: number,
  widthM: number,
  label?: string,
  style?: ObstacleStyle
): void => {
  const x1 = mx(e1);
  const y1 = my(n1);
  const x2 = mx(e2);
  const y2 = my(n2);
  const trackAngle = Math.atan2(y2 - y1, x2 - x1);
  ctx.addPoly(makeRibbonPoly(x1, y1, x2, y2, widthM * M), 'rail_viaduct', true, label, trackAngle, style);
};

export const addPillarM = (ctx: KichijojiBuildCtx, e: number, n: number, sizeM = 1.6): void => {
  const hs = sizeM / 2;
  addRectM(ctx, e - hs, n - hs, e + hs, n + hs, 'pillar', true);
};

export const addBusM = (
  ctx: KichijojiBuildCtx,
  ce: number,
  cn: number,
  lenM: number,
  widM: number,
  thetaRad: number,
  livery: 'kanto' | 'odakyu' = 'kanto',
  label?: string
): void => {
  addOrientedRectM(ctx, ce, cn, lenM, widM, thetaRad, 'bus', true, label, {
    wallColor: livery === 'kanto' ? 0xd9dfd7 : 0xdfe4ea,
    signColor: livery === 'kanto' ? 0x059669 : 0x2563eb,
  });
};

/**
 * Attaches a 1F street-facing storefront canopy/awning flush against an oriented building facade.
 * t0, t1 ∈ [0, 1] along the CW facade edge; outward normal automatically points into the street.
 */
export function addStorefrontSignEdgeM(
  ctx: KichijojiBuildCtx,
  ce: number,
  cn: number,
  wM: number,
  dM: number,
  thetaRad: number,
  side: 'N' | 'E' | 'S' | 'W',
  t0: number,
  t1: number,
  color: number,
  label?: string,
  depth = 12
): void {
  const [nw, ne, se, sw] = orientedQuadM(ce, cn, wM, dM, thetaRad);
  const [pA, pB] =
    side === 'N' ? [nw, ne] : side === 'E' ? [ne, se] : side === 'S' ? [se, sw] : [sw, nw];
  const e1 = pA[0] + (pB[0] - pA[0]) * t0;
  const n1 = pA[1] + (pB[1] - pA[1]) * t0;
  const e2 = pA[0] + (pB[0] - pA[0]) * t1;
  const n2 = pA[1] + (pB[1] - pA[1]) * t1;
  ctx.storefrontSigns.push({
    x1: mx(e1),
    y1: my(n1),
    x2: mx(e2),
    y2: my(n2),
    depth,
    color,
    label,
  });
}

export function makeCrosswalkM(
  e1: number,
  n1: number,
  e2: number,
  n2: number,
  widthM = 4.2,
  tactile = true
): LineCrosswalkShape {
  return {
    x1: mx(e1),
    y1: my(n1),
    x2: mx(e2),
    y2: my(n2),
    width: widthM * M,
    tactile,
  };
}

export function makeRoadM(
  e1: number,
  n1: number,
  e2: number,
  n2: number,
  widthM: number,
  color: number,
  centerLineColor?: number
): {
  points: number[];
  color: number;
  centerLine?: { x1: number; y1: number; x2: number; y2: number; color: number };
} {
  return {
    points: makeRibbonPoly(mx(e1), my(n1), mx(e2), my(n2), widthM * M),
    color,
    centerLine: centerLineColor
      ? { x1: mx(e1), y1: my(n1), x2: mx(e2), y2: my(n2), color: centerLineColor }
      : undefined,
  };
}

export function makeAngledPlazaM(
  e1: number,
  n1: number,
  e2: number,
  n2: number,
  widthM: number,
  color: number,
  gridColor?: number,
  gridStep = 24
): PlazaShape {
  const x1 = mx(e1);
  const y1 = my(n1);
  const x2 = mx(e2);
  const y2 = my(n2);
  const points = makeRibbonPoly(x1, y1, x2, y2, widthM * M);
  return {
    rect: computePolyBounds(points),
    points,
    angle: Math.atan2(y2 - y1, x2 - x1),
    color,
    gridColor,
    gridStep,
  };
}

export function makeOrientedPlazaBoxM(
  ce: number,
  cn: number,
  wM: number,
  dM: number,
  thetaRad: number,
  color: number,
  gridColor?: number,
  gridStep = 36
): PlazaShape {
  const points = orientedPolyPx(ce, cn, wM, dM, thetaRad);
  return {
    rect: computePolyBounds(points),
    points,
    angle: -thetaRad,
    color,
    gridColor,
    gridStep,
  };
}

export function makeSidewalkRibbonM(
  e1: number,
  n1: number,
  e2: number,
  n2: number,
  widthM: number,
  color = 0x333e4b
): SidewalkShape {
  return {
    points: makeRibbonPoly(mx(e1), my(n1), mx(e2), my(n2), widthM * M),
    color,
  };
}

export const PARCEL_WALLS = [0x1f2a38, 0x252d3a, 0x292630, 0x1e2c2e, 0x2b2926, 0x222938];
export const PARCEL_ROOFS = [0x1c2532, 0x232d3b, 0x29232a, 0x1b2b2b, 0x2f2a24, 0x202736];
export const PARCEL_SIGNS = [0x38bdf8, 0xfbbf24, 0x34d399, 0xf43f5e, 0xfdba74, 0xa78bfa, 0x64748b];

export interface ParcelDef {
  w?: number;
  h?: number;
  label?: string;
  gapAfter?: number;
  heightScale?: number;
  wallColor?: number;
  roofColor?: number;
  signColor?: number;
  kind?: 'building' | 'red_brick' | 'shrine';
  chamfer?: number;
}

export function subdivideOrientedColsM(
  ctx: KichijojiBuildCtx,
  ce: number,
  cn: number,
  totalWM: number,
  dM: number,
  thetaRad: number,
  parcels: ParcelDef[],
  seed = 1
): void {
  const gapSum = parcels.reduce((s, p) => s + (p.gapAfter ?? 0), 0);
  const fixedSum = parcels.reduce((s, p) => s + (p.w ?? 0), 0);
  const flexCount = parcels.filter((p) => !p.w).length;
  const flexW = flexCount > 0 ? Math.max(2, (totalWM - gapSum - fixedSum) / flexCount) : 0;

  let cur = -totalWM / 2;
  parcels.forEach((p, idx) => {
    const pw = p.w ?? flexW;
    const hVal = (seed * 7 + idx * 13) % PARCEL_WALLS.length;
    const sVal = (seed * 11 + idx * 5) % PARCEL_SIGNS.length;
    const style: ObstacleStyle = {
      heightScale: p.heightScale ?? (0.76 + (((seed + idx * 3) % 5) * 0.14)),
      wallColor: p.wallColor ?? PARCEL_WALLS[hVal],
      roofColor: p.roofColor ?? PARCEL_ROOFS[hVal],
      signColor: p.signColor ?? PARCEL_SIGNS[sVal],
    };
    const [pe, pn] = localToEN(ce, cn, cur + pw / 2, 0, thetaRad);
    if (p.chamfer) {
      addOrientedChamferM(ctx, pe, pn, pw, dM, thetaRad, p.chamfer, p.kind ?? 'building', p.label, style);
    } else {
      addOrientedRectM(ctx, pe, pn, pw, dM, thetaRad, p.kind ?? 'building', true, p.label, style);
    }
    cur += pw + (p.gapAfter ?? 0);
  });
}

export interface OrientedEnterable1FSpec {
  id: string;
  label: string;
  ce: number;
  cn: number;
  wM: number;
  dM: number;
  thetaRad: number;
  wallThickM?: number;
  heightScale?: number;
  wallColor?: number;
  roofColor?: number;
  floorColor?: number;
  tileColor?: number;
  accentColor?: number;
  kind?: 'building' | 'red_brick';
  /** Door [localOffsetM, widthM] pairs relative to wall center */
  doorsN?: [number, number][];
  doorsS?: [number, number][];
  doorsW?: [number, number][];
  doorsE?: [number, number][];
  escalatorLocal?: { lx: number; ly: number; wM: number; dM: number };
  countersLocal?: [number, number, number, number, string?][]; // [lx, ly, wM, dM, label?]
  pillarsLocal?: [number, number][];
}

function buildWallSegments(
  start: number,
  end: number,
  doors: [number, number][] | undefined
): [number, number][] {
  if (!doors || doors.length === 0) return [[start, end]];
  const sorted = [...doors]
    .map(([c, w]) => [Math.max(start, c - w / 2), Math.min(end, c + w / 2)] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const segs: [number, number][] = [];
  let cur = start;
  for (const [d0, d1] of sorted) {
    if (d0 > cur + 1.0) segs.push([cur, d0]);
    cur = Math.max(cur, d1);
  }
  if (end > cur + 1.0) segs.push([cur, end]);
  return segs;
}

/**
 * Builds an oriented street-aligned enterable 1F flagship building:
 * - strictly convex oriented perimeter walls with automatic-door gaps
 * - rotated tiled InteriorZoneShape floor + glowing entrance polygons
 * - waist-high counters (blocksLight: false), structural pillars & optional escalator core
 */
export function buildOrientedEnterable1FM(
  ctx: KichijojiBuildCtx,
  spec: OrientedEnterable1FSpec
): void {
  const hw = spec.wM / 2;
  const hd = spec.dM / 2;
  const t = spec.wallThickM ?? 3.2;
  const kind = spec.kind ?? 'building';
  const accent = spec.accentColor ?? 0x38bdf8;
  const style: ObstacleStyle = {
    heightScale: spec.heightScale ?? 1.4,
    wallColor: spec.wallColor ?? 0x1e2a3a,
    roofColor: spec.roofColor ?? 0x1a2433,
    signColor: accent,
  };

  const addLocalBox = (
    lx: number,
    ly: number,
    bw: number,
    bd: number,
    obsKind: ObstacleKind,
    blocksLight: boolean,
    label?: string,
    obsStyle?: ObstacleStyle
  ) => {
    const [pe, pn] = localToEN(spec.ce, spec.cn, lx, ly, spec.thetaRad);
    addOrientedRectM(ctx, pe, pn, bw, bd, spec.thetaRad, obsKind, blocksLight, label, obsStyle);
  };

  const localPoly = (lx: number, ly: number, bw: number, bd: number): number[] => {
    const [pe, pn] = localToEN(spec.ce, spec.cn, lx, ly, spec.thetaRad);
    return orientedPolyPx(pe, pn, bw, bd, spec.thetaRad);
  };

  const entrancePolys: number[][] = [];

  // North wall (ly = +hd - t/2)
  for (const [a, b] of buildWallSegments(-hw, hw, spec.doorsN)) {
    addLocalBox((a + b) / 2, hd - t / 2, b - a, t, kind, true, undefined, style);
  }
  for (const [c, w] of spec.doorsN ?? []) {
    entrancePolys.push(localPoly(c, hd - t / 2, w, t + 1.2));
  }

  // South wall (ly = -hd + t/2)
  for (const [a, b] of buildWallSegments(-hw, hw, spec.doorsS)) {
    addLocalBox((a + b) / 2, -hd + t / 2, b - a, t, kind, true, undefined, style);
  }
  for (const [c, w] of spec.doorsS ?? []) {
    entrancePolys.push(localPoly(c, -hd + t / 2, w, t + 1.2));
  }

  // West wall (clamped between interior N/S edges)
  for (const [a, b] of buildWallSegments(-hd + t, hd - t, spec.doorsW)) {
    addLocalBox(-hw + t / 2, (a + b) / 2, t, b - a, kind, true, undefined, style);
  }
  for (const [c, w] of spec.doorsW ?? []) {
    entrancePolys.push(localPoly(-hw + t / 2, c, t + 1.2, w));
  }

  // East wall
  for (const [a, b] of buildWallSegments(-hd + t, hd - t, spec.doorsE)) {
    addLocalBox(hw - t / 2, (a + b) / 2, t, b - a, kind, true, undefined, style);
  }
  for (const [c, w] of spec.doorsE ?? []) {
    entrancePolys.push(localPoly(hw - t / 2, c, t + 1.2, w));
  }

  for (const [lx, ly, cw, cd, clbl] of spec.countersLocal ?? []) {
    addLocalBox(lx, ly, cw, cd, 'counter', false, clbl, {
      wallColor: 0x243244,
      roofColor: accent,
      signColor: accent,
    });
  }

  for (const [px, py] of spec.pillarsLocal ?? []) {
    addLocalBox(px, py, 1.5, 1.5, 'pillar', true);
  }

  let escalatorPoly: number[] | undefined;
  let escalatorRect: Rect | undefined;
  if (spec.escalatorLocal) {
    const es = spec.escalatorLocal;
    escalatorPoly = localPoly(es.lx, es.ly, es.wM, es.dM);
    escalatorRect = computePolyBounds(escalatorPoly);
    addLocalBox(es.lx, es.ly, es.wM, es.dM, 'counter', false, 'EV/ESC', {
      wallColor: 0x243244,
      roofColor: 0x94a3b8,
      signColor: 0x94a3b8,
    });
  }

  const floorPoly = localPoly(0, 0, Math.max(4, spec.wM - t * 0.8), Math.max(4, spec.dM - t * 0.8));
  ctx.interiors.push({
    id: spec.id,
    rect: computePolyBounds(floorPoly),
    points: floorPoly,
    angle: -spec.thetaRad,
    floorColor: spec.floorColor ?? 0x222c38,
    tileColor: spec.tileColor ?? 0x94a3b8,
    tileStep: 42,
    accentColor: accent,
    label: `${spec.label} 1F`,
    entrances: entrancePolys.map((p) => computePolyBounds(p)),
    entrancePolys,
    escalatorRect,
    escalatorPoly,
  });
}

// Deterministic tree scatter helper
export function scatterTrees(
  seed: number,
  eMin: number,
  nMin: number,
  eMax: number,
  nMax: number,
  count: number,
  minR: number,
  maxR: number,
  skip?: (e: number, n: number) => boolean
): { x: number; y: number; r: number }[] {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const trees: { x: number; y: number; r: number }[] = [];
  let tries = 0;
  while (trees.length < count && tries < count * 8) {
    tries += 1;
    const e = eMin + rnd() * (eMax - eMin);
    const n = nMin + rnd() * (nMax - nMin);
    if (skip && skip(e, n)) continue;
    trees.push({ x: mx(e), y: my(n), r: minR + rnd() * (maxR - minR) });
  }
  return trees;
}
