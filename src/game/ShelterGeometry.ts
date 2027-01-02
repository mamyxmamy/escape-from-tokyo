import {
  computePolyBounds,
  ensureClockwisePoly,
  pointInPolygon,
  type KabukichoMapData,
  type OverheadTrackCanopyShape,
} from './KabukichoMap';
import type { Rect, Vec2 } from '../shared/types';

export type ShelterKind = 'arcade' | 'viaduct' | 'interior';

export interface ShelterRegion {
  id: string;
  groupId: string;
  kind: ShelterKind;
  aabb: Rect;
  poly: number[];
}

export interface LineSegment2D {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Shared grouping key for overhead railway canopies so segmented curved viaducts
 * (e.g. Keio Inokashira Line) fade and run trains as one continuous corridor
 * without requiring edits to OSM/PLATEAU map coordinate files.
 */
export function getCanopyGroupKey(oc: OverheadTrackCanopyShape, index: number): string {
  if (oc.trackCount === 4) return 'jr_viaduct';
  if (oc.trackCount === 2) return 'keio_viaduct';
  if (oc.label?.includes('JR')) return 'jr_viaduct';
  if (oc.label?.includes('京王')) return 'keio_viaduct';
  return `viaduct_${index}`;
}

function rectToCwPoly(r: Rect): number[] {
  return [r.x, r.y, r.x + r.w, r.y, r.x + r.w, r.y + r.h, r.x, r.y + r.h];
}

function segmentIntersectsRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: Rect
): boolean {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);
  return !(maxX < r.x || minX > r.x + r.w || maxY < r.y || minY > r.y + r.h);
}

/**
 * Finds parametric interval [tEnter, tExit] in [0, 1] where segment P0->P1 lies inside
 * a clockwise convex polygon (screen space: +x right, +y down, outward normal = (dy, -dx)).
 * Returns null if the segment does not intersect the polygon.
 */
function clipSegmentToConvexPoly(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  poly: number[]
): [number, number] | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  const n = poly.length;

  for (let i = 0; i < n; i += 2) {
    const ni = (i + 2) % n;
    const ax = poly[i];
    const ay = poly[i + 1];
    const ex = poly[ni] - ax;
    const ey = poly[ni + 1] - ay;
    // Outward normal for CW polygon in screen coords (+y down)
    const nx = ey;
    const ny = -ex;
    const num = (x0 - ax) * nx + (y0 - ay) * ny;
    const den = dx * nx + dy * ny;

    // Inside half-space means (p - a) . n <= 0
    if (Math.abs(den) < 1e-9) {
      if (num > 0) return null; // parallel & completely outside
    } else {
      const t = -num / den;
      if (den < 0) {
        // Entering polygon
        if (t > t0) t0 = t;
      } else {
        // Leaving polygon
        if (t < t1) t1 = t;
      }
      if (t0 > t1) return null;
    }
  }

  if (t1 <= t0 + 1e-5) return null;
  return [t0, t1];
}

/**
 * Pure (DOM/Pixi-free) geometry index for overhead shelters:
 * 1. Shopping arcades (`visualTheme.arcades` & `visualTheme.polyArcades`)
 * 2. Elevated railway viaduct canopies (`visualTheme.overheadTrackCanopies`)
 * 3. Enterable 1F building interiors (`visualTheme.interiors`)
 */
export class ShelterGeometry {
  readonly regions: ShelterRegion[] = [];
  readonly rainMaskRegions: ShelterRegion[] = [];
  readonly canopyRegions: ShelterRegion[] = [];

  constructor(map: KabukichoMapData) {
    const theme = map.visualTheme;
    if (!theme) return;

    if (theme.arcades) {
      theme.arcades.forEach((ac, idx) => {
        const poly = rectToCwPoly(ac.rect);
        const region: ShelterRegion = {
          id: `arcade_${idx}`,
          groupId: `arcade_${idx}`,
          kind: 'arcade',
          aabb: { ...ac.rect },
          poly,
        };
        this.regions.push(region);
        this.rainMaskRegions.push(region);
        this.canopyRegions.push(region);
      });
    }

    if (theme.polyArcades) {
      theme.polyArcades.forEach((ac, idx) => {
        if (ac.points.length < 6) return;
        const poly = ensureClockwisePoly(ac.points);
        const region: ShelterRegion = {
          id: `poly_arcade_${idx}`,
          groupId: `poly_arcade_${idx}`,
          kind: 'arcade',
          aabb: computePolyBounds(poly),
          poly,
        };
        this.regions.push(region);
        this.rainMaskRegions.push(region);
        this.canopyRegions.push(region);
      });
    }

    if (theme.overheadTrackCanopies) {
      theme.overheadTrackCanopies.forEach((oc, idx) => {
        if (oc.points.length < 6) return;
        const poly = ensureClockwisePoly(oc.points);
        const groupId = getCanopyGroupKey(oc, idx);
        const region: ShelterRegion = {
          id: `viaduct_${idx}`,
          groupId,
          kind: 'viaduct',
          aabb: computePolyBounds(poly),
          poly,
        };
        this.regions.push(region);
        this.rainMaskRegions.push(region);
        this.canopyRegions.push(region);
      });
    }

    if (theme.interiors) {
      theme.interiors.forEach((iz, idx) => {
        const poly =
          iz.points && iz.points.length >= 6
            ? ensureClockwisePoly(iz.points)
            : rectToCwPoly(iz.rect);
        const region: ShelterRegion = {
          id: iz.id ?? `interior_${idx}`,
          groupId: iz.id ?? `interior_${idx}`,
          kind: 'interior',
          aabb: computePolyBounds(poly),
          poly,
        };
        this.regions.push(region);
        this.rainMaskRegions.push(region);
      });
    }
  }

  hasShelters(): boolean {
    return this.regions.length > 0;
  }

  isPointSheltered(x: number, y: number, regions: ShelterRegion[] = this.rainMaskRegions): boolean {
    for (let i = 0; i < regions.length; i++) {
      const r = regions[i];
      if (
        x < r.aabb.x ||
        x > r.aabb.x + r.aabb.w ||
        y < r.aabb.y ||
        y > r.aabb.y + r.aabb.h
      ) {
        continue;
      }
      if (pointInPolygon(x, y, r.poly)) return true;
    }
    return false;
  }

  getActiveCanopyGroupIds(x: number, y: number, out: Set<string>): void {
    out.clear();
    for (let i = 0; i < this.canopyRegions.length; i++) {
      const r = this.canopyRegions[i];
      if (
        x < r.aabb.x ||
        x > r.aabb.x + r.aabb.w ||
        y < r.aabb.y ||
        y > r.aabb.y + r.aabb.h
      ) {
        continue;
      }
      if (pointInPolygon(x, y, r.poly)) {
        out.add(r.groupId);
      }
    }
  }

  getVisibleRainMaskRegions(
    camLeft: number,
    camTop: number,
    viewW: number,
    viewH: number,
    out: ShelterRegion[]
  ): void {
    out.length = 0;
    const camRight = camLeft + viewW;
    const camBottom = camTop + viewH;
    for (let i = 0; i < this.rainMaskRegions.length; i++) {
      const r = this.rainMaskRegions[i];
      if (
        r.aabb.x + r.aabb.w < camLeft - 40 ||
        r.aabb.x > camRight + 40 ||
        r.aabb.y + r.aabb.h < camTop - 40 ||
        r.aabb.y > camBottom + 40
      ) {
        continue;
      }
      out.push(r);
    }
  }

  /**
   * Returns sub-segments of (x0,y0)->(x1,y1) lying strictly OUTSIDE all given shelter polygons.
   * Uses a caller-provided scratch array to stay GC-friendly inside the rain render loop.
   */
  clipSegmentOutside(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    regions: ShelterRegion[],
    out: LineSegment2D[]
  ): void {
    out.length = 0;
    const blocked: [number, number][] = [];

    for (let i = 0; i < regions.length; i++) {
      const r = regions[i];
      if (!segmentIntersectsRect(x0, y0, x1, y1, r.aabb)) continue;
      const hit = clipSegmentToConvexPoly(x0, y0, x1, y1, r.poly);
      if (hit) blocked.push(hit);
    }

    if (blocked.length === 0) {
      out.push({ x0, y0, x1, y1 });
      return;
    }

    blocked.sort((a, b) => a[0] - b[0]);
    const dx = x1 - x0;
    const dy = y1 - y0;
    let cur = 0;

    for (let i = 0; i < blocked.length; i++) {
      const [b0, b1] = blocked[i];
      if (b0 > cur + 0.02) {
        out.push({
          x0: x0 + dx * cur,
          y0: y0 + dy * cur,
          x1: x0 + dx * b0,
          y1: y0 + dy * b0,
        });
      }
      if (b1 > cur) cur = b1;
      if (cur >= 0.98) return;
    }

    if (cur < 0.98) {
      out.push({
        x0: x0 + dx * cur,
        y0: y0 + dy * cur,
        x1,
        y1,
      });
    }
  }
}

export function pointToPolyBoundsCheck(p: Vec2, r: Rect): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
