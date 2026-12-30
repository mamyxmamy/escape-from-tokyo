import type { Vec2 } from '../shared/types';
import type { MapObstacle } from './KabukichoMap';

interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function intersectRaySegment(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  seg: Segment,
  maxDist: number
): number {
  const sx = seg.bx - seg.ax;
  const sy = seg.by - seg.ay;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-7) return maxDist;

  const qpx = seg.ax - ox;
  const qpy = seg.ay - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t >= 0 && t < maxDist && u >= 0 && u <= 1) {
    return t;
  }
  return maxDist;
}

function collectLightSegments(
  ox: number,
  oy: number,
  range: number,
  obstacles: MapObstacle[]
): Segment[] {
  const minX = ox - range;
  const maxX = ox + range;
  const minY = oy - range;
  const maxY = oy + range;
  const segs: Segment[] = [];

  for (const o of obstacles) {
    if (!o.blocksLight) continue;
    if (o.x > maxX || o.x + o.w < minX || o.y > maxY || o.y + o.h < minY) continue;
    const poly = o.poly;
    if (poly && poly.length >= 6) {
      const n = poly.length;
      for (let i = 0; i < n; i += 2) {
        const ni = (i + 2) % n;
        segs.push({ ax: poly[i], ay: poly[i + 1], bx: poly[ni], by: poly[ni + 1] });
      }
      continue;
    }
    const x1 = o.x;
    const y1 = o.y;
    const x2 = o.x + o.w;
    const y2 = o.y + o.h;
    segs.push({ ax: x1, ay: y1, bx: x2, by: y1 });
    segs.push({ ax: x2, ay: y1, bx: x2, by: y2 });
    segs.push({ ax: x2, ay: y2, bx: x1, by: y2 });
    segs.push({ ax: x1, ay: y2, bx: x1, by: y1 });
  }
  return segs;
}

export function computeLightConePolygon(
  origin: Vec2,
  aimAngle: number,
  halfAngle: number,
  range: number,
  obstacles: MapObstacle[]
): Vec2[] {
  const segs = collectLightSegments(origin.x, origin.y, range + 20, obstacles);
  const relAngles: number[] = [];

  // Uniform fan steps for smooth outer arc
  const steps = 38;
  for (let i = 0; i <= steps; i++) {
    relAngles.push(-halfAngle + (halfAngle * 2 * i) / steps);
  }

  // Add corner angles inside the cone for razor-sharp shadow casting
  for (const o of obstacles) {
    if (!o.blocksLight) continue;
    if (
      o.x > origin.x + range ||
      o.x + o.w < origin.x - range ||
      o.y > origin.y + range ||
      o.y + o.h < origin.y - range
    ) {
      continue;
    }
    const poly = o.poly;
    if (poly && poly.length >= 6) {
      for (let i = 0; i < poly.length; i += 2) {
        const cx = poly[i];
        const cy = poly[i + 1];
        const d = Math.hypot(cx - origin.x, cy - origin.y);
        if (d > range + 20 || d < 1) continue;
        const rel = normalizeAngle(Math.atan2(cy - origin.y, cx - origin.x) - aimAngle);
        if (rel >= -halfAngle && rel <= halfAngle) {
          relAngles.push(rel - 0.0012, rel, rel + 0.0012);
        }
      }
      continue;
    }
    const corners: [number, number][] = [
      [o.x, o.y],
      [o.x + o.w, o.y],
      [o.x + o.w, o.y + o.h],
      [o.x, o.y + o.h],
    ];
    for (const [cx, cy] of corners) {
      const d = Math.hypot(cx - origin.x, cy - origin.y);
      if (d > range + 20 || d < 1) continue;
      const rel = normalizeAngle(Math.atan2(cy - origin.y, cx - origin.x) - aimAngle);
      if (rel >= -halfAngle && rel <= halfAngle) {
        relAngles.push(rel - 0.0012, rel, rel + 0.0012);
      }
    }
  }

  relAngles.sort((a, b) => a - b);

  const pts: Vec2[] = [{ x: origin.x, y: origin.y }];
  for (const rel of relAngles) {
    const a = aimAngle + rel;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = range;
    for (const seg of segs) {
      const t = intersectRaySegment(origin.x, origin.y, dx, dy, seg, best);
      if (t < best) best = t;
    }
    pts.push({ x: origin.x + dx * best, y: origin.y + dy * best });
  }
  return pts;
}

export function castSingleRay(
  origin: Vec2,
  dir: Vec2,
  maxDist: number,
  obstacles: MapObstacle[]
): { x: number; y: number; dist: number; hitObstacle: boolean } {
  const segs = collectLightSegments(origin.x, origin.y, maxDist + 20, obstacles);
  let best = maxDist;
  for (const seg of segs) {
    const t = intersectRaySegment(origin.x, origin.y, dir.x, dir.y, seg, best);
    if (t < best) best = t;
  }
  return {
    x: origin.x + dir.x * best,
    y: origin.y + dir.y * best,
    dist: best,
    hitObstacle: best < maxDist - 0.5,
  };
}

export function isPointInTacticalLight(
  target: Vec2,
  origin: Vec2,
  aimAngle: number,
  halfAngle: number,
  range: number,
  obstacles: MapObstacle[]
): boolean {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range || dist < 1) return false;
  const rel = normalizeAngle(Math.atan2(dy, dx) - aimAngle);
  if (Math.abs(rel) > halfAngle) return false;
  const hit = castSingleRay(origin, { x: dx / dist, y: dy / dist }, dist, obstacles);
  return hit.dist >= dist - 14;
}
