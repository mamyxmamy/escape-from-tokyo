import type { Vec2 } from '../shared/types';
import type { KabukichoMapData, OverheadTrackCanopyShape } from './KabukichoMap';
import { getCanopyGroupKey } from './ShelterGeometry';

export const TRAIN_CYCLE_BASE_SEC = 75;
export const TRAIN_CYCLE_JITTER_SEC = 15; // 60s..90s
export const TRAIN_PASS_DURATION_SEC = 4.5;
export const TRAIN_HEAR_RANGE_PX = 2520; // 180m * 14px
export const TRAIN_STEALTH_RANGE_PX = 840; // 60m * 14px
export const TRAIN_NOISE_MULT = 0.5; // 50% zombie hearing radius during roar

export interface TrainCorridor {
  id: string;
  label: string;
  waypoints: Vec2[];
  cumLengths: number[];
  totalLength: number;
  widthPx: number;
  headlightColor: number;
  beamColor: number;
}

export interface ActiveTrainPass {
  corridor: TrainCorridor;
  direction: 1 | -1;
  elapsedSec: number;
  durationSec: number;
  /** 0..1 linear progress along corridor in direction of travel */
  progress: number;
  /** 0..1 smooth roar envelope peaking in the middle of the pass */
  envelope: number;
}

export interface TrainSamplePoint {
  x: number;
  y: number;
  angle: number;
}

function nextTrainInterval(): number {
  return TRAIN_CYCLE_BASE_SEC + (Math.random() * 2 - 1) * TRAIN_CYCLE_JITTER_SEC;
}

function extractSegmentEndpoints(oc: OverheadTrackCanopyShape): {
  p0: Vec2;
  p1: Vec2;
  widthPx: number;
} {
  const pts = oc.points;
  let cx = 0;
  let cy = 0;
  const vc = pts.length / 2;
  for (let i = 0; i < pts.length; i += 2) {
    cx += pts[i];
    cy += pts[i + 1];
  }
  cx /= vc;
  cy /= vc;

  const ux = Math.cos(oc.trackAngle);
  const uy = Math.sin(oc.trackAngle);
  const nx = -uy;
  const ny = ux;
  let minP = Infinity;
  let maxP = -Infinity;
  let minN = Infinity;
  let maxN = -Infinity;

  for (let i = 0; i < pts.length; i += 2) {
    const dx = pts[i] - cx;
    const dy = pts[i + 1] - cy;
    const dp = dx * ux + dy * uy;
    const dn = dx * nx + dy * ny;
    if (dp < minP) minP = dp;
    if (dp > maxP) maxP = dp;
    if (dn < minN) minN = dn;
    if (dn > maxN) maxN = dn;
  }

  return {
    p0: { x: cx + ux * minP, y: cy + uy * minP },
    p1: { x: cx + ux * maxP, y: cy + uy * maxP },
    widthPx: Math.max(40, maxN - minN),
  };
}

function distPointToSegment(px: number, py: number, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / lenSq));
  return Math.hypot(px - (a.x + abx * t), py - (a.y + aby * t));
}

function buildCorridorsFromMap(map: KabukichoMapData): TrainCorridor[] {
  const canopies = map.visualTheme?.overheadTrackCanopies;
  if (!canopies || canopies.length === 0) return [];

  const groups = new Map<
    string,
    { label: string; segs: Array<{ p0: Vec2; p1: Vec2; widthPx: number }>; isJr: boolean }
  >();

  canopies.forEach((oc, idx) => {
    if (oc.points.length < 6) return;
    const key = getCanopyGroupKey(oc, idx);
    const isJr = key === 'jr_viaduct';
    const existing = groups.get(key);
    const seg = extractSegmentEndpoints(oc);
    if (existing) {
      if (oc.label && !existing.label) existing.label = oc.label;
      existing.segs.push(seg);
    } else {
      groups.set(key, {
        label: oc.label ?? (isJr ? 'JR中央・総武線高架' : '京王井の頭線高架'),
        segs: [seg],
        isJr,
      });
    }
  });

  const corridors: TrainCorridor[] = [];
  for (const [id, g] of groups) {
    if (g.segs.length === 0) continue;
    const waypoints: Vec2[] = [g.segs[0].p0, g.segs[0].p1];
    let widthSum = g.segs[0].widthPx;
    for (let i = 1; i < g.segs.length; i++) {
      const seg = g.segs[i];
      widthSum += seg.widthPx;
      const last = waypoints[waypoints.length - 1];
      const d0 = Math.hypot(seg.p0.x - last.x, seg.p0.y - last.y);
      const d1 = Math.hypot(seg.p1.x - last.x, seg.p1.y - last.y);
      if (d0 <= d1) {
        if (d0 > 8) waypoints.push(seg.p0);
        waypoints.push(seg.p1);
      } else {
        if (d1 > 8) waypoints.push(seg.p1);
        waypoints.push(seg.p0);
      }
    }

    const cumLengths: number[] = [0];
    let total = 0;
    for (let i = 1; i < waypoints.length; i++) {
      total += Math.hypot(waypoints[i].x - waypoints[i - 1].x, waypoints[i].y - waypoints[i - 1].y);
      cumLengths.push(total);
    }
    if (total < 100) continue;

    corridors.push({
      id,
      label: g.label,
      waypoints,
      cumLengths,
      totalLength: total,
      widthPx: widthSum / g.segs.length,
      headlightColor: g.isJr ? 0xfffbeb : 0xe0f2fe,
      beamColor: g.isJr ? 0xfb923c : 0x38bdf8,
    });
  }

  return corridors;
}

/**
 * Pure (DOM/Pixi-free) periodic elevated train pass simulation.
 * Fires every 75s (±15s) for 4.5s on maps with overheadTrackCanopies.
 * Provides distance-attenuated roar intensity, subtle viaduct camera rumble,
 * and 50% zombie hearing attenuation inside 60m (840px) of the passing line.
 */
export class TrainPassSystem {
  readonly corridors: TrainCorridor[];
  activeEvent: ActiveTrainPass | null = null;
  nextPassTimerSec: number;
  audioIntensity = 0;
  cameraShakePx = 0;
  distanceToActivePx = Infinity;
  isStealthActive = false;

  private lastCorridorIdx = -1;

  constructor(map: KabukichoMapData) {
    this.corridors = buildCorridorsFromMap(map);
    this.nextPassTimerSec = nextTrainInterval();
  }

  hasCorridors(): boolean {
    return this.corridors.length > 0;
  }

  getDistanceToCorridor(pos: Vec2, corridor: TrainCorridor): number {
    let best = Infinity;
    const wp = corridor.waypoints;
    for (let i = 0; i < wp.length - 1; i++) {
      const d = distPointToSegment(pos.x, pos.y, wp[i], wp[i + 1]);
      if (d < best) best = d;
    }
    return best;
  }

  triggerNearest(playerPos: Vec2): ActiveTrainPass | null {
    if (this.corridors.length === 0) return null;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.corridors.length; i++) {
      const d = this.getDistanceToCorridor(playerPos, this.corridors[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return this.startCorridorPass(bestIdx, playerPos);
  }

  private startCorridorPass(idx: number, playerPos: Vec2): ActiveTrainPass {
    this.lastCorridorIdx = idx;
    const corridor = this.corridors[idx];
    const direction: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    this.activeEvent = {
      corridor,
      direction,
      elapsedSec: 0,
      durationSec: TRAIN_PASS_DURATION_SEC,
      progress: 0,
      envelope: 0,
    };
    this.nextPassTimerSec = nextTrainInterval();
    this.updateDerivedState(playerPos);
    return this.activeEvent;
  }

  update(dt: number, playerPos: Vec2): void {
    if (this.corridors.length === 0) return;

    if (this.activeEvent) {
      this.activeEvent.elapsedSec += dt;
      if (this.activeEvent.elapsedSec >= this.activeEvent.durationSec) {
        this.activeEvent = null;
        this.audioIntensity = 0;
        this.cameraShakePx = 0;
        this.distanceToActivePx = Infinity;
        this.isStealthActive = false;
        return;
      }
      this.updateDerivedState(playerPos);
    } else {
      this.nextPassTimerSec -= dt;
      if (this.nextPassTimerSec <= 0) {
        const nextIdx =
          this.corridors.length === 1
            ? 0
            : (this.lastCorridorIdx + 1 + (Math.random() < 0.25 ? 0 : 0)) % this.corridors.length;
        this.startCorridorPass(nextIdx, playerPos);
      }
    }
  }

  private updateDerivedState(playerPos: Vec2): void {
    const ev = this.activeEvent;
    if (!ev) {
      this.audioIntensity = 0;
      this.cameraShakePx = 0;
      this.distanceToActivePx = Infinity;
      this.isStealthActive = false;
      return;
    }

    const p = Math.max(0, Math.min(1, ev.elapsedSec / ev.durationSec));
    ev.progress = p;

    // Smooth fade-in (18%), full roar plateau (64%), fade-out (18%)
    let env = 1;
    if (p < 0.18) {
      env = p / 0.18;
    } else if (p > 0.82) {
      env = (1 - p) / 0.18;
    }
    ev.envelope = Math.max(0, Math.min(1, env * env * (3 - 2 * env)));

    const dist = this.getDistanceToCorridor(playerPos, ev.corridor);
    this.distanceToActivePx = dist;

    if (dist <= TRAIN_HEAR_RANGE_PX) {
      const distFactor = Math.pow(1 - dist / TRAIN_HEAR_RANGE_PX, 1.35);
      this.audioIntensity = ev.envelope * distFactor;
    } else {
      this.audioIntensity = 0;
    }

    // Light camera rumble (1.5..2.5px) peaking directly under the elevated tracks
    if (dist <= TRAIN_STEALTH_RANGE_PX) {
      const nearFactor = 1 - dist / TRAIN_STEALTH_RANGE_PX;
      this.cameraShakePx = ev.envelope * (1.5 + nearFactor * 1.0);
    } else {
      this.cameraShakePx = 0;
    }

    this.isStealthActive = dist <= TRAIN_STEALTH_RANGE_PX;
  }

  getNoiseMultiplier(pos: Vec2): number {
    if (!this.activeEvent) return 1.0;
    return this.getDistanceToCorridor(pos, this.activeEvent.corridor) <= TRAIN_STEALTH_RANGE_PX
      ? TRAIN_NOISE_MULT
      : 1.0;
  }

  /**
   * Samples world position and travel tangent at normalized distance s in [0, 1].
   */
  sampleCorridor(corridor: TrainCorridor, s: number, direction: 1 | -1): TrainSamplePoint {
    const clamped = Math.max(0, Math.min(1, s));
    const targetDist =
      direction === 1
        ? clamped * corridor.totalLength
        : (1 - clamped) * corridor.totalLength;
    const wp = corridor.waypoints;
    const cum = corridor.cumLengths;

    for (let i = 0; i < wp.length - 1; i++) {
      if (targetDist <= cum[i + 1] || i === wp.length - 2) {
        const segLen = Math.max(1e-4, cum[i + 1] - cum[i]);
        const t = Math.max(0, Math.min(1, (targetDist - cum[i]) / segLen));
        const a = wp[i];
        const b = wp[i + 1];
        const angle =
          direction === 1
            ? Math.atan2(b.y - a.y, b.x - a.x)
            : Math.atan2(a.y - b.y, a.x - b.x);
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          angle,
        };
      }
    }

    return { x: wp[0].x, y: wp[0].y, angle: 0 };
  }
}
