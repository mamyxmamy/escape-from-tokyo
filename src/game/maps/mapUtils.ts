import { WORLD_HEIGHT, WORLD_WIDTH, ZOMBIE_STATS } from '../../shared/constants';
import type { ItemTier, Vec2, ZombieType } from '../../shared/types';
import {
  computePolyBounds,
  ensureClockwisePoly,
  resolveCircleObstacle,
  type CrateSpawn,
  type KabukichoMapData,
  type MapObstacle,
  type ObstacleKind,
  type ZombieSpawn,
} from '../KabukichoMap';

export const CORE_MAP_WIDTH = 4000;
export const CORE_MAP_HEIGHT = 4000;
export const CORE_OFFSET = 2000;

export function makeAngledRectPoly(
  cx: number,
  cy: number,
  w: number,
  h: number,
  angleRad: number
): number[] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const hw = w / 2;
  const hh = h / 2;
  const corners: [number, number][] = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
  const pts: number[] = [];
  for (const [lx, ly] of corners) {
    pts.push(cx + lx * cos - ly * sin, cy + lx * sin + ly * cos);
  }
  return ensureClockwisePoly(pts);
}

export function makeRibbonPoly(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number
): number[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);
  return ensureClockwisePoly([
    x1 - nx,
    y1 - ny,
    x2 - nx,
    y2 - ny,
    x2 + nx,
    y2 + ny,
    x1 + nx,
    y1 + ny,
  ]);
}

export type ObstacleStyle = Partial<
  Pick<MapObstacle, 'heightScale' | 'wallColor' | 'roofColor' | 'signColor'>
>;

export function createMapBuilder(width = CORE_MAP_WIDTH, height = CORE_MAP_HEIGHT) {
  const obstacles: MapObstacle[] = [];
  let obsId = 1;

  const add = (
    x: number,
    y: number,
    w: number,
    h: number,
    kind: ObstacleKind,
    blocksLight = true,
    label?: string,
    style?: ObstacleStyle
  ) => {
    obstacles.push({ id: `obs_${obsId++}`, x, y, w, h, kind, blocksLight, label, ...style });
  };

  const addPoly = (
    points: number[],
    kind: ObstacleKind,
    blocksLight = true,
    label?: string,
    trackAngle?: number,
    style?: ObstacleStyle
  ) => {
    const poly = ensureClockwisePoly(points);
    const bounds = computePolyBounds(poly);
    obstacles.push({
      id: `obs_${obsId++}`,
      x: bounds.x,
      y: bounds.y,
      w: bounds.w,
      h: bounds.h,
      kind,
      blocksLight,
      label,
      poly,
      trackAngle,
      ...style,
    });
  };

  // Perimeter quarantine walls
  const t = 48;
  add(0, 0, width, t, 'wall', true);
  add(0, height - t, width, t, 'wall', true);
  add(0, 0, t, height, 'wall', true);
  add(width - t, 0, t, height, 'wall', true);

  return { obstacles, add, addPoly };
}

export function createOuterAdder(map: KabukichoMapData, prefix: string) {
  let obsIdx = 1;
  return (
    x: number,
    y: number,
    w: number,
    h: number,
    kind: ObstacleKind,
    blocksLight = true,
    label?: string
  ) => {
    map.obstacles.push({
      id: `${prefix}_obs_${obsIdx++}`,
      x,
      y,
      w,
      h,
      kind,
      blocksLight,
      label,
    });
  };
}

export function addCrate(
  arr: CrateSpawn[],
  x: number,
  y: number,
  kind: 'wood' | 'military' | 'syringe',
  guaranteedMinTier?: ItemTier
): void {
  arr.push({ x, y, kind, guaranteedMinTier });
}

export function addZombie(
  arr: ZombieSpawn[],
  x: number,
  y: number,
  type: ZombieType
): void {
  arr.push({ x, y, type });
}

/**
 * Helper to create a thick diagonal road polygon along a centerline segment (x1,y1)->(x2,y2).
 */
export function makeDiagonalRoad(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: number,
  centerLineColor?: number
): {
  points: number[];
  color: number;
  centerLine?: { x1: number; y1: number; x2: number; y2: number; color: number };
} {
  return {
    points: makeRibbonPoly(x1, y1, x2, y2, width),
    color,
    centerLine: centerLineColor
      ? { x1, y1, x2, y2, color: centerLineColor }
      : undefined,
  };
}

/**
 * Translates a 4000x4000 core station map into the center (2000..6000, 2000..6000)
 * of the 8000x8000 open-world map, stripping the old core perimeter walls and installing
 * new 8000x8000 outer quarantine walls.
 */
export function translateCoreMapToOpenWorld(core: KabukichoMapData): KabukichoMapData {
  const off = CORE_OFFSET;

  const obstacles: MapObstacle[] = core.obstacles
    .filter(
      (o) =>
        !(
          o.kind === 'wall' &&
          (o.w >= CORE_MAP_WIDTH - 4 || o.h >= CORE_MAP_HEIGHT - 4)
        )
    )
    .map((o) => ({
      ...o,
      x: o.x + off,
      y: o.y + off,
      poly: o.poly ? o.poly.map((v) => v + off) : undefined,
    }));

  const t = 48;
  obstacles.unshift(
    { id: 'ow_wall_n', x: 0, y: 0, w: WORLD_WIDTH, h: t, kind: 'wall', blocksLight: true },
    { id: 'ow_wall_s', x: 0, y: WORLD_HEIGHT - t, w: WORLD_WIDTH, h: t, kind: 'wall', blocksLight: true },
    { id: 'ow_wall_w', x: 0, y: 0, w: t, h: WORLD_HEIGHT, kind: 'wall', blocksLight: true },
    { id: 'ow_wall_e', x: WORLD_WIDTH - t, y: 0, w: t, h: WORLD_HEIGHT, kind: 'wall', blocksLight: true }
  );

  const visualTheme = core.visualTheme
    ? {
        ...core.visualTheme,
        coreCutoutRect: core.visualTheme.coreCutoutRect
          ? {
              x: core.visualTheme.coreCutoutRect.x + off,
              y: core.visualTheme.coreCutoutRect.y + off,
              w: core.visualTheme.coreCutoutRect.w,
              h: core.visualTheme.coreCutoutRect.h,
            }
          : undefined,
        sidewalks: core.visualTheme.sidewalks?.map((sw) => ({
          ...sw,
          rect: sw.rect ? { ...sw.rect, x: sw.rect.x + off, y: sw.rect.y + off } : undefined,
          points: sw.points?.map((v) => v + off),
        })),
        parks: core.visualTheme.parks?.map((pk) => ({
          ...pk,
          points: pk.points.map((v) => v + off),
          trees: pk.trees?.map((tr) => ({ x: tr.x + off, y: tr.y + off, r: tr.r })),
        })),
        roads: core.visualTheme.roads.map((r) => ({
          ...r,
          rect: { ...r.rect, x: r.rect.x + off, y: r.rect.y + off },
        })),
        polyRoads: core.visualTheme.polyRoads?.map((pr) => ({
          ...pr,
          points: pr.points.map((v) => v + off),
          centerLine: pr.centerLine
            ? {
                ...pr.centerLine,
                x1: pr.centerLine.x1 + off,
                y1: pr.centerLine.y1 + off,
                x2: pr.centerLine.x2 + off,
                y2: pr.centerLine.y2 + off,
              }
            : undefined,
        })),
        plazas: core.visualTheme.plazas.map((p) => ({
          ...p,
          rect: { ...p.rect, x: p.rect.x + off, y: p.rect.y + off },
        })),
        crosswalks: core.visualTheme.crosswalks.map((cw) => ({
          ...cw,
          x: cw.x + off,
          y: cw.y + off,
        })),
        lineCrosswalks: core.visualTheme.lineCrosswalks?.map((lc) => ({
          ...lc,
          x1: lc.x1 + off,
          y1: lc.y1 + off,
          x2: lc.x2 + off,
          y2: lc.y2 + off,
        })),
        arcades: core.visualTheme.arcades?.map((ac) => ({
          ...ac,
          rect: { ...ac.rect, x: ac.rect.x + off, y: ac.rect.y + off },
        })),
        polyArcades: core.visualTheme.polyArcades?.map((ac) => ({
          ...ac,
          points: ac.points.map((v) => v + off),
        })),
        labels: core.visualTheme.labels.map((lb) => ({
          ...lb,
          x: lb.x + off,
          y: lb.y + off,
        })),
      }
    : undefined;

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    playerSpawn: { x: core.playerSpawn.x + off, y: core.playerSpawn.y + off },
    neonArch: {
      ...core.neonArch,
      x: core.neonArch.x + off,
      y: core.neonArch.y + off,
    },
    zones: core.zones.map((z) => ({
      ...z,
      rect: { ...z.rect, x: z.rect.x + off, y: z.rect.y + off },
    })),
    obstacles,
    streetLights: core.streetLights.map((sl) => ({
      ...sl,
      x: sl.x + off,
      y: sl.y + off,
    })),
    crateSpawns: core.crateSpawns.map((c) => ({
      ...c,
      x: c.x + off,
      y: c.y + off,
    })),
    zombieSpawns: core.zombieSpawns.map((z) => ({
      ...z,
      x: z.x + off,
      y: z.y + off,
    })),
    extractionCandidates: core.extractionCandidates.map((ex) => ({
      ...ex,
      x: ex.x + off,
      y: ex.y + off,
    })),
    visualTheme,
    landmarks: core.landmarks?.map((lm) => ({
      ...lm,
      x: lm.x + off,
      y: lm.y + off,
    })),
    backdrop: core.backdrop
      ? {
          ...core.backdrop,
          rect: {
            ...core.backdrop.rect,
            x: core.backdrop.rect.x + off,
            y: core.backdrop.rect.y + off,
          },
        }
      : undefined,
  };
}

function clampWorld(pos: Vec2, pad: number, width: number, height: number): void {
  pos.x = Math.max(48 + pad, Math.min(width - 48 - pad, pos.x));
  pos.y = Math.max(48 + pad, Math.min(height - 48 - pad, pos.y));
}

function pushClearOfObstacles(
  pos: Vec2,
  radius: number,
  obstacles: MapObstacle[],
  width: number,
  height: number
): void {
  for (let pass = 0; pass < 4; pass++) {
    for (const o of obstacles) {
      if (
        pos.x + radius < o.x ||
        pos.x - radius > o.x + o.w ||
        pos.y + radius < o.y ||
        pos.y - radius > o.y + o.h
      ) {
        continue;
      }
      resolveCircleObstacle(pos, radius, o);
    }
    clampWorld(pos, radius, width, height);
  }
}

/**
 * Pushes player spawn, crates, zombies, and extraction points cleanly out of
 * every obstacle rectangle or polygon (buildings, water, viaducts, shrines, towers, vehicles).
 */
export function sanitizeMapSpawns(map: KabukichoMapData): KabukichoMapData {
  const w = map.width;
  const h = map.height;
  pushClearOfObstacles(map.playerSpawn, 28, map.obstacles, w, h);

  for (const c of map.crateSpawns) {
    const pos = { x: c.x, y: c.y };
    const r = Math.max(18, c.kind === 'military' ? 20 : 18);
    pushClearOfObstacles(pos, r, map.obstacles, w, h);
    c.x = pos.x;
    c.y = pos.y;
  }

  for (const z of map.zombieSpawns) {
    const pos = { x: z.x, y: z.y };
    const r = Math.max(24, ZOMBIE_STATS[z.type].radius + 6);
    pushClearOfObstacles(pos, r, map.obstacles, w, h);
    z.x = pos.x;
    z.y = pos.y;
  }

  for (const ex of map.extractionCandidates) {
    pushClearOfObstacles(ex, 36, map.obstacles, w, h);
  }

  return map;
}
