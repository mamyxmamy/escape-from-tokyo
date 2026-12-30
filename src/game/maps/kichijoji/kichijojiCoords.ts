import type {
  InteriorZoneShape,
  ObstacleKind,
} from '../../KabukichoMap';
import type { Rect } from '../../../shared/types';
import { makeRibbonPoly, type ObstacleStyle } from '../mapUtils';

// ============================================================================
// 吉祥寺コア完全再現（Kichijoji Core 1m = 14.0px）
// World: 8800 x 13800 px  (628.6m E-W × 985.7m N-S)
// Anchor: (0m E, 0m N) = JR吉祥寺駅 南北自由通路 中央 (X0 = 4700, Y0 = 6800)
//   e = -335.7m .. +292.9m   (West: 東急前通り西面 〜 East: ヨドバシ前通り東面)
//   n = -500.0m .. +485.7m   (South: 井の頭池南岸遊歩道 〜 North: 武蔵野八幡宮)
// Player radius: 12px → 24px ≈ 1.71m stance (3.0m = 42px alleys are 1-person tight!)
// ============================================================================

export const KICHIJOJI_WIDTH = 8800;
export const KICHIJOJI_HEIGHT = 13800;
export const X0 = 4700;
export const Y0 = 6800;
export const M = 14.0;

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

// Real-world centerline equations (meters relative to JR Kichijoji Station passage)
export const jrN = (e: number): number => 0.049 * e;
export const itsukaichiN = (e: number): number => 396 + 0.144 * e;
export const inokashiraN = (e: number): number => -132 + 0.095 * e;
export const keioN = (e: number): number => -76 - 0.90 * (e - 122);
export const suehiroN = (e: number): number => -48 + 0.07 * (e - 185);
export const sunroadE = (n: number): number => 46 - 11 * ((n - 104) / 286);

// Piecewise linear centerline for Koen-dori / Kichijoji-dori (north -> south)
const KOEN_NODES: [number, number][] = [
  [-218, 482],
  [-192, 386],
  [-164, 102],
  [-162, -24],
  [-184, -144],
  [-308, -372],
  [-314, -496],
];

export function koenE(n: number): number {
  for (let i = 0; i < KOEN_NODES.length - 1; i++) {
    const [e1, n1] = KOEN_NODES[i];
    const [e2, n2] = KOEN_NODES[i + 1];
    if (n <= n1 && n >= n2) {
      const t = (n1 - n) / Math.max(0.001, n1 - n2);
      return e1 + (e2 - e1) * t;
    }
  }
  return n > KOEN_NODES[0][1] ? KOEN_NODES[0][0] : KOEN_NODES[KOEN_NODES.length - 1][0];
}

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

export const addChamferM = (
  ctx: KichijojiBuildCtx,
  eMin: number,
  nMin: number,
  eMax: number,
  nMax: number,
  ch: number,
  kind: 'building' | 'red_brick' | 'shrine',
  label?: string,
  style?: ObstacleStyle
): void => {
  const c = Math.min(ch, (eMax - eMin) * 0.32, (nMax - nMin) * 0.32);
  ctx.addPoly(
    polyM([
      [eMin + c, nMax],
      [eMax - c, nMax],
      [eMax, nMax - c],
      [eMax, nMin + c],
      [eMax - c, nMin],
      [eMin + c, nMin],
      [eMin, nMin + c],
      [eMin, nMax - c],
    ]),
    kind,
    true,
    label,
    undefined,
    style
  );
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

export const addWaterPolyM = (
  ctx: KichijojiBuildCtx,
  pairs: [number, number][],
  label?: string
): void => {
  ctx.addPoly(polyM(pairs), 'water', false, label);
};

export const addPillarM = (ctx: KichijojiBuildCtx, e: number, n: number, sizeM = 1.6): void => {
  const hs = sizeM / 2;
  addRectM(ctx, e - hs, n - hs, e + hs, n + hs, 'pillar', true);
};

export const addCounterM = (
  ctx: KichijojiBuildCtx,
  eMin: number,
  nMin: number,
  eMax: number,
  nMax: number,
  label?: string,
  accentColor = 0x38bdf8
): void => {
  addRectM(ctx, eMin, nMin, eMax, nMax, 'counter', false, label, {
    wallColor: 0x243244,
    roofColor: accentColor,
    signColor: accentColor,
  });
};

export const addBusM = (
  ctx: KichijojiBuildCtx,
  eMin: number,
  nMin: number,
  eMax: number,
  nMax: number,
  livery: 'kanto' | 'odakyu' = 'kanto',
  label?: string
): void => {
  addRectM(ctx, eMin, nMin, eMax, nMax, 'bus', true, label, {
    wallColor: livery === 'kanto' ? 0xd9dfd7 : 0xdfe4ea,
    signColor: livery === 'kanto' ? 0x059669 : 0x2563eb,
  });
};

// Palette presets for organic Tokyo urban diversity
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

/**
 * Subdivides a horizontal street frontage [eMin..eMax] into individual parcel buildings
 * with optional narrow walkable service slits (`gapAfter` in meters) and varied heights/colors.
 */
export function subdivideBlockColsM(
  ctx: KichijojiBuildCtx,
  eMin: number,
  eMax: number,
  nMin: number,
  nMax: number,
  parcels: ParcelDef[],
  seed = 1
): void {
  const gapSum = parcels.reduce((s, p) => s + (p.gapAfter ?? 0), 0);
  const fixedSum = parcels.reduce((s, p) => s + (p.w ?? 0), 0);
  const flexCount = parcels.filter((p) => !p.w).length;
  const flexW = flexCount > 0 ? Math.max(2, (eMax - eMin - gapSum - fixedSum) / flexCount) : 0;

  let cur = eMin;
  parcels.forEach((p, idx) => {
    const pw = p.w ?? flexW;
    const hVal = (seed * 7 + idx * 13) % PARCEL_WALLS.length;
    const sVal = (seed * 11 + idx * 5) % PARCEL_SIGNS.length;
    const style: ObstacleStyle = {
      heightScale: p.heightScale ?? (0.72 + (((seed + idx * 3) % 5) * 0.14)),
      wallColor: p.wallColor ?? PARCEL_WALLS[hVal],
      roofColor: p.roofColor ?? PARCEL_ROOFS[hVal],
      signColor: p.signColor ?? PARCEL_SIGNS[sVal],
    };
    if (p.chamfer) {
      addChamferM(ctx, cur, nMin, cur + pw, nMax, p.chamfer, p.kind ?? 'building', p.label, style);
    } else {
      addRectM(ctx, cur, nMin, cur + pw, nMax, p.kind ?? 'building', true, p.label, style);
    }
    cur += pw + (p.gapAfter ?? 0);
  });
}

/**
 * Subdivides a vertical street frontage [nMin..nMax] into individual parcel buildings
 * (top-to-bottom or bottom-to-top) with optional walkable E-W back-alley gaps (`gapAfter`).
 */
export function subdivideBlockRowsM(
  ctx: KichijojiBuildCtx,
  eMin: number,
  eMax: number,
  nMin: number,
  nMax: number,
  parcels: ParcelDef[],
  seed = 1
): void {
  const gapSum = parcels.reduce((s, p) => s + (p.gapAfter ?? 0), 0);
  const fixedSum = parcels.reduce((s, p) => s + (p.h ?? 0), 0);
  const flexCount = parcels.filter((p) => !p.h).length;
  const flexH = flexCount > 0 ? Math.max(2, (nMax - nMin - gapSum - fixedSum) / flexCount) : 0;

  let cur = nMin;
  parcels.forEach((p, idx) => {
    const ph = p.h ?? flexH;
    const hVal = (seed * 5 + idx * 17) % PARCEL_WALLS.length;
    const sVal = (seed * 3 + idx * 11) % PARCEL_SIGNS.length;
    const style: ObstacleStyle = {
      heightScale: p.heightScale ?? (0.74 + (((seed + idx * 2) % 5) * 0.14)),
      wallColor: p.wallColor ?? PARCEL_WALLS[hVal],
      roofColor: p.roofColor ?? PARCEL_ROOFS[hVal],
      signColor: p.signColor ?? PARCEL_SIGNS[sVal],
    };
    if (p.chamfer) {
      addChamferM(ctx, eMin, cur, eMax, cur + ph, p.chamfer, p.kind ?? 'building', p.label, style);
    } else {
      addRectM(ctx, eMin, cur, eMax, cur + ph, p.kind ?? 'building', true, p.label, style);
    }
    cur += ph + (p.gapAfter ?? 0);
  });
}

export interface Enterable1FSpec {
  id: string;
  label: string;
  eMin: number;
  nMin: number;
  eMax: number;
  nMax: number;
  wallThickM?: number;
  heightScale?: number;
  wallColor?: number;
  roofColor?: number;
  floorColor?: number;
  tileColor?: number;
  accentColor?: number;
  /** Center/width pairs [centerM, widthM] of automatic-door openings per side */
  doorsN?: [number, number][];
  doorsS?: [number, number][];
  doorsW?: [number, number][];
  doorsE?: [number, number][];
  escalatorM?: { eMin: number; nMin: number; eMax: number; nMax: number };
  counters?: [number, number, number, number, string?][];
  pillars?: [number, number][];
  kind?: 'building' | 'red_brick';
}

function buildWallSegmentsWithDoors(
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
 * Builds an enterable 1F flagship department store / station concourse:
 * - strictly convex perimeter facade walls with wide automatic-door openings (4.5m–8m)
 * - tiled InteriorZoneShape floor, glowing door mats, optional escalator shaft
 * - waist-high display/register counters (blocksLight: false) & structural pillars
 */
export function buildEnterable1FM(ctx: KichijojiBuildCtx, spec: Enterable1FSpec): void {
  const t = spec.wallThickM ?? 3.6;
  const kind = spec.kind ?? 'building';
  const accent = spec.accentColor ?? 0x38bdf8;
  const style: ObstacleStyle = {
    heightScale: spec.heightScale ?? 1.4,
    wallColor: spec.wallColor ?? 0x1e2a3a,
    roofColor: spec.roofColor ?? 0x1a2433,
    signColor: accent,
  };

  const entrances: Rect[] = [];

  // North wall
  const nSegs = buildWallSegmentsWithDoors(spec.eMin, spec.eMax, spec.doorsN);
  nSegs.forEach(([a, b]) => {
    addRectM(ctx, a, spec.nMax - t, b, spec.nMax, kind, true, undefined, style);
  });
  for (const [c, w] of spec.doorsN ?? []) {
    entrances.push(rectM(c - w / 2, spec.nMax - t - 0.6, c + w / 2, spec.nMax + 0.6));
  }

  // South wall
  const sSegs = buildWallSegmentsWithDoors(spec.eMin, spec.eMax, spec.doorsS);
  sSegs.forEach(([a, b]) => {
    addRectM(ctx, a, spec.nMin, b, spec.nMin + t, kind, true, undefined, style);
  });
  for (const [c, w] of spec.doorsS ?? []) {
    entrances.push(rectM(c - w / 2, spec.nMin - 0.6, c + w / 2, spec.nMin + t + 0.6));
  }

  // West wall (clamped vertically between interior edges to prevent corner overlap)
  const wSegs = buildWallSegmentsWithDoors(spec.nMin + t, spec.nMax - t, spec.doorsW);
  wSegs.forEach(([a, b]) => {
    addRectM(ctx, spec.eMin, a, spec.eMin + t, b, kind, true, undefined, style);
  });
  for (const [c, w] of spec.doorsW ?? []) {
    entrances.push(rectM(spec.eMin - 0.6, c - w / 2, spec.eMin + t + 0.6, c + w / 2));
  }

  // East wall
  const eSegs = buildWallSegmentsWithDoors(spec.nMin + t, spec.nMax - t, spec.doorsE);
  eSegs.forEach(([a, b]) => {
    addRectM(ctx, spec.eMax - t, a, spec.eMax, b, kind, true, undefined, style);
  });
  for (const [c, w] of spec.doorsE ?? []) {
    entrances.push(rectM(spec.eMax - t - 0.6, c - w / 2, spec.eMax + 0.6, c + w / 2));
  }

  // Counters (waist-high cover, lights & sight sweep across 1F floor)
  for (const [c0, r0, c1, r1, lbl] of spec.counters ?? []) {
    addCounterM(ctx, c0, r0, c1, r1, lbl, accent);
  }

  // Structural columns
  for (const [pe, pn] of spec.pillars ?? []) {
    addPillarM(ctx, pe, pn, 1.5);
  }

  // Escalator solid core (blocks movement, sight slightly?)
  let escalatorRect: Rect | undefined;
  if (spec.escalatorM) {
    const es = spec.escalatorM;
    escalatorRect = rectM(es.eMin, es.nMin, es.eMax, es.nMax);
    addCounterM(ctx, es.eMin, es.nMin, es.eMax, es.nMax, 'EV/ESC', 0x94a3b8);
  }

  ctx.interiors.push({
    id: spec.id,
    rect: rectM(spec.eMin + t * 0.4, spec.nMin + t * 0.4, spec.eMax - t * 0.4, spec.nMax - t * 0.4),
    floorColor: spec.floorColor ?? 0x222c38,
    tileColor: spec.tileColor ?? 0x94a3b8,
    tileStep: 42,
    accentColor: accent,
    label: `${spec.label} 1F`,
    entrances,
    escalatorRect,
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
