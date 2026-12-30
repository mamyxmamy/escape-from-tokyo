import { WORLD_HEIGHT, WORLD_WIDTH, ZOMBIE_STATS } from '../../shared/constants';
import type { ItemTier, Vec2, ZombieType } from '../../shared/types';
import {
  resolveCircleRect,
  type CrateSpawn,
  type KabukichoMapData,
  type MapObstacle,
  type ObstacleKind,
  type ZombieSpawn,
} from '../KabukichoMap';

export function createMapBuilder() {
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
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);
  return {
    points: [
      x1 - nx,
      y1 - ny,
      x1 + nx,
      y1 + ny,
      x2 + nx,
      y2 + ny,
      x2 - nx,
      y2 - ny,
    ],
    color,
    centerLine: centerLineColor
      ? { x1, y1, x2, y2, color: centerLineColor }
      : undefined,
  };
}

function clampWorld(pos: Vec2, pad: number): void {
  pos.x = Math.max(48 + pad, Math.min(WORLD_WIDTH - 48 - pad, pos.x));
  pos.y = Math.max(48 + pad, Math.min(WORLD_HEIGHT - 48 - pad, pos.y));
}

function pushClearOfObstacles(
  pos: Vec2,
  radius: number,
  obstacles: MapObstacle[]
): void {
  for (let pass = 0; pass < 3; pass++) {
    for (const o of obstacles) {
      resolveCircleRect(pos, radius, o);
    }
    clampWorld(pos, radius);
  }
}

/**
 * Pushes player spawn, crates, zombies, and extraction points cleanly out of
 * every obstacle rectangle (buildings, water, viaducts, shrines, towers, vehicles).
 */
export function sanitizeMapSpawns(map: KabukichoMapData): KabukichoMapData {
  pushClearOfObstacles(map.playerSpawn, 28, map.obstacles);

  for (const c of map.crateSpawns) {
    const pos = { x: c.x, y: c.y };
    const r = Math.max(18, c.kind === 'military' ? 20 : 18);
    pushClearOfObstacles(pos, r, map.obstacles);
    c.x = pos.x;
    c.y = pos.y;
  }

  for (const z of map.zombieSpawns) {
    const pos = { x: z.x, y: z.y };
    const r = Math.max(24, ZOMBIE_STATS[z.type].radius + 6);
    pushClearOfObstacles(pos, r, map.obstacles);
    z.x = pos.x;
    z.y = pos.y;
  }

  for (const ex of map.extractionCandidates) {
    pushClearOfObstacles(ex, 36, map.obstacles);
  }

  return map;
}
