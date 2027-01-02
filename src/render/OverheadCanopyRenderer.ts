import { Container, Graphics, Text } from 'pixi.js';
import type { KabukichoMapData } from '../game/KabukichoMap';
import type { RaidWorld } from '../game/RaidWorld';
import { getCanopyGroupKey } from '../game/ShelterGeometry';

interface CanopyGroupNode {
  id: string;
  container: Container;
  currentAlpha: number;
}

const FADE_UNDER_RATIO = 0.35;
const FADE_SPEED = 1 / 0.22; // ~0.22s smooth easing

/**
 * Renders overhead covered arcades (Sunroad / Dia-gai) and elevated railway viaduct canopies
 * (JR Chuo / Keio Inokashira) ABOVE entities/buildings so the player feels under a real roof.
 * Smoothly fades the active canopy group down to 35% opacity when the player steps underneath,
 * and draws the fast-moving headlight beam strip during periodic train pass events.
 */
export class OverheadCanopyRenderer {
  readonly container = new Container();
  private readonly groups = new Map<string, CanopyGroupNode>();
  private readonly trainBeamLayer = new Graphics();
  private readonly activeGroupIds = new Set<string>();

  constructor(map: KabukichoMapData) {
    const theme = map.visualTheme;
    if (!theme) return;

    const getOrCreateGroup = (id: string): CanopyGroupNode => {
      const existing = this.groups.get(id);
      if (existing) return existing;
      const c = new Container();
      const node: CanopyGroupNode = { id, container: c, currentAlpha: 1.0 };
      this.groups.set(id, node);
      this.container.addChild(c);
      return node;
    };

    // 1. Continuous overhead elevated railway canopies (grouped per line)
    if (theme.overheadTrackCanopies) {
      theme.overheadTrackCanopies.forEach((oc, idx) => {
        if (oc.points.length < 6) return;
        const groupId = getCanopyGroupKey(oc, idx);
        const group = getOrCreateGroup(groupId);
        const ag = new Graphics();
        ag.poly(oc.points).fill({ color: oc.color ?? 0x1e2530, alpha: 0.34 });
        ag.poly(oc.points).stroke({ width: 2.6, color: 0x94a3b8, alpha: 0.62 });

        let cx = 0;
        let cy = 0;
        const vc = oc.points.length / 2;
        for (let i = 0; i < oc.points.length; i += 2) {
          cx += oc.points[i];
          cy += oc.points[i + 1];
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
        for (let i = 0; i < oc.points.length; i += 2) {
          const dx = oc.points[i] - cx;
          const dy = oc.points[i + 1] - cy;
          const dp = dx * ux + dy * uy;
          const dn = dx * nx + dy * ny;
          if (dp < minP) minP = dp;
          if (dp > maxP) maxP = dp;
          if (dn < minN) minN = dn;
          if (dn > maxN) maxN = dn;
        }
        const halfW = (maxN - minN) * 0.46;
        for (let d = minP + 16; d < maxP - 8; d += 22) {
          const rx = cx + ux * d;
          const ry = cy + uy * d;
          ag.moveTo(rx - nx * halfW, ry - ny * halfW)
            .lineTo(rx + nx * halfW, ry + ny * halfW)
            .stroke({ width: 2, color: 0x64748b, alpha: 0.30 });
        }
        const railCol = oc.railColor ?? 0xcbd5e1;
        const trackCount = oc.trackCount ?? 2;
        const laneCenters =
          trackCount === 4
            ? [-0.66 * halfW, -0.22 * halfW, 0.22 * halfW, 0.66 * halfW]
            : [-0.42 * halfW, 0.42 * halfW];
        const gaugeHalf = halfW >= 40 ? 7.5 : 4.5;
        for (const lc of laneCenters) {
          for (const gOff of [-gaugeHalf, gaugeHalf]) {
            const off = lc + gOff;
            ag.moveTo(cx + ux * minP + nx * off, cy + uy * minP + ny * off)
              .lineTo(cx + ux * maxP + nx * off, cy + uy * maxP + ny * off)
              .stroke({ width: 1.8, color: railCol, alpha: 0.54 });
          }
        }
        group.container.addChild(ag);
      });
    }

    // 2. Axis-aligned covered shopping arcades
    if (theme.arcades) {
      theme.arcades.forEach((ac, idx) => {
        const group = getOrCreateGroup(`arcade_${idx}`);
        const ag = new Graphics();
        const { x, y, w, h } = ac.rect;
        ag.rect(x, y, w, h).fill({ color: ac.roofColor, alpha: 0.22 });
        ag.rect(x, y, w, h).stroke({ width: 2.5, color: ac.ribColor, alpha: 0.56 });
        if (h >= w) {
          ag.moveTo(x + w / 2, y)
            .lineTo(x + w / 2, y + h)
            .stroke({ width: 2, color: ac.ribColor, alpha: 0.44 });
          for (let ry = y + 24; ry < y + h; ry += 52) {
            ag.moveTo(x, ry)
              .lineTo(x + w, ry)
              .stroke({ width: 1.5, color: ac.ribColor, alpha: 0.36 });
          }
        } else {
          ag.moveTo(x, y + h / 2)
            .lineTo(x + w, y + h / 2)
            .stroke({ width: 2, color: ac.ribColor, alpha: 0.44 });
          for (let rx = x + 24; rx < x + w; rx += 52) {
            ag.moveTo(rx, y)
              .lineTo(rx, y + h)
              .stroke({ width: 1.5, color: ac.ribColor, alpha: 0.36 });
          }
        }
        group.container.addChild(ag);

        if (ac.label) {
          const t = new Text({
            text: ac.label,
            style: {
              fontFamily: '"Chakra Petch", "Noto Sans JP", sans-serif',
              fontSize: 16,
              fontWeight: '700',
              fill: ac.ribColor,
              letterSpacing: 3,
            },
          });
          t.alpha = 0.62;
          t.anchor.set(0.5);
          t.position.set(x + w / 2, y + h / 2);
          if (h > w * 1.8) t.rotation = -Math.PI / 2;
          group.container.addChild(t);
        }
      });
    }

    // 3. Angled covered shopping arcades (Sunroad / Dia-gai)
    if (theme.polyArcades) {
      theme.polyArcades.forEach((ac, idx) => {
        if (ac.points.length < 6) return;
        const group = getOrCreateGroup(`poly_arcade_${idx}`);
        const ag = new Graphics();
        ag.poly(ac.points).fill({ color: ac.roofColor, alpha: 0.24 });
        ag.poly(ac.points).stroke({ width: 2.5, color: ac.ribColor, alpha: 0.62 });

        let cx = 0;
        let cy = 0;
        const vCount = ac.points.length / 2;
        for (let i = 0; i < ac.points.length; i += 2) {
          cx += ac.points[i];
          cy += ac.points[i + 1];
        }
        cx /= vCount;
        cy /= vCount;

        const ux = Math.cos(ac.axisAngle);
        const uy = Math.sin(ac.axisAngle);
        const nx = -uy;
        const ny = ux;
        let minP = Infinity;
        let maxP = -Infinity;
        let minN = Infinity;
        let maxN = -Infinity;
        for (let i = 0; i < ac.points.length; i += 2) {
          const dx = ac.points[i] - cx;
          const dy = ac.points[i + 1] - cy;
          const dp = dx * ux + dy * uy;
          const dn = dx * nx + dy * ny;
          if (dp < minP) minP = dp;
          if (dp > maxP) maxP = dp;
          if (dn < minN) minN = dn;
          if (dn > maxN) maxN = dn;
        }
        const halfW = Math.max(20, (maxN - minN) * 0.48);
        ag.moveTo(cx + ux * minP, cy + uy * minP)
          .lineTo(cx + ux * maxP, cy + uy * maxP)
          .stroke({ width: 2, color: ac.ribColor, alpha: 0.46 });
        for (let d = minP + 26; d < maxP - 18; d += 52) {
          const rx = cx + ux * d;
          const ry = cy + uy * d;
          ag.moveTo(rx - nx * halfW, ry - ny * halfW)
            .lineTo(rx + nx * halfW, ry + ny * halfW)
            .stroke({ width: 1.5, color: ac.ribColor, alpha: 0.36 });
        }
        group.container.addChild(ag);

        if (ac.label) {
          const t = new Text({
            text: ac.label,
            style: {
              fontFamily: '"Chakra Petch", "Noto Sans JP", sans-serif',
              fontSize: 15,
              fontWeight: '700',
              fill: ac.ribColor,
              letterSpacing: 2.5,
            },
          });
          t.alpha = 0.66;
          t.anchor.set(0.5);
          t.position.set(cx, cy);
          let rot = ac.axisAngle;
          if (rot > Math.PI / 2) rot -= Math.PI;
          if (rot < -Math.PI / 2) rot += Math.PI;
          t.rotation = rot;
          group.container.addChild(t);
        }
      });
    }

    // Train headlight beam strip sits above viaduct canopies
    this.container.addChild(this.trainBeamLayer);
  }

  update(world: RaidWorld, dt: number): void {
    const p = world.player.state.pos;
    world.shelter.getActiveCanopyGroupIds(p.x, p.y, this.activeGroupIds);

    const step = dt > 0 ? Math.min(1, dt * FADE_SPEED) : 1;
    for (const node of this.groups.values()) {
      const target = this.activeGroupIds.has(node.id) ? FADE_UNDER_RATIO : 1.0;
      node.currentAlpha += (target - node.currentAlpha) * step;
      node.container.alpha = node.currentAlpha;
    }

    // Draw fast-moving train headlight beam strip along the active elevated corridor
    const bg = this.trainBeamLayer;
    bg.clear();
    const ev = world.trains.activeEvent;
    if (!ev) return;

    const { corridor, direction, progress, envelope } = ev;
    const underThisCorridor = this.activeGroupIds.has(corridor.id);
    const visScale = (underThisCorridor ? 0.55 : 0.95) * (0.35 + 0.65 * envelope);
    const trackSpan = corridor.totalLength;
    const headS = progress * 1.24 - 0.12; // sweeps cleanly off-end to off-end
    const bodyLenS = Math.min(0.42, 2200 / Math.max(1, trackSpan));
    const leadGlowS = Math.min(0.10, 560 / Math.max(1, trackSpan));
    const halfW = corridor.widthPx * 0.44;
    const carCount = 8;

    // 1. Warm headlight cone projecting ahead of the train lead
    const pHead = world.trains.sampleCorridor(corridor, headS, direction);
    const pCone = world.trains.sampleCorridor(corridor, headS + leadGlowS, direction);
    const nxH = -Math.sin(pHead.angle);
    const nyH = Math.cos(pHead.angle);
    const nxC = -Math.sin(pCone.angle);
    const nyC = Math.cos(pCone.angle);
    bg.poly([
      pHead.x - nxH * (halfW * 0.65),
      pHead.y - nyH * (halfW * 0.65),
      pHead.x + nxH * (halfW * 0.65),
      pHead.y + nyH * (halfW * 0.65),
      pCone.x + nxC * (halfW * 1.35),
      pCone.y + nyC * (halfW * 1.35),
      pCone.x - nxC * (halfW * 1.35),
      pCone.y - nyC * (halfW * 1.35),
    ]).fill({ color: corridor.headlightColor, alpha: 0.24 * visScale });

    // 2. Trailing illuminated train-car light streak along the curved track
    const segStep = bodyLenS / carCount;
    for (let i = 0; i < carCount; i++) {
      const sA = headS - i * segStep;
      const sB = sA - segStep * 0.86;
      if (sA < 0 || sB > 1) continue;
      const a = world.trains.sampleCorridor(corridor, sA, direction);
      const b = world.trains.sampleCorridor(corridor, sB, direction);
      const nAx = -Math.sin(a.angle);
      const nAy = Math.cos(a.angle);
      const nBx = -Math.sin(b.angle);
      const nBy = Math.cos(b.angle);
      const carW = halfW * 0.72;
      const fade = 1 - (i / carCount) * 0.55;

      // Dark metallic carriage body silhouette
      bg.poly([
        a.x - nAx * carW,
        a.y - nAy * carW,
        a.x + nAx * carW,
        a.y + nAy * carW,
        b.x + nBx * carW,
        b.y + nBy * carW,
        b.x - nBx * carW,
        b.y - nBy * carW,
      ]).fill({ color: 0x0f172a, alpha: 0.58 * visScale * fade });

      // Luminous window / line-color stripe along both flanks
      const stripeW = carW * 0.86;
      bg.moveTo(a.x - nAx * stripeW, a.y - nAy * stripeW)
        .lineTo(b.x - nBx * stripeW, b.y - nBy * stripeW)
        .stroke({ width: 4.5, color: corridor.beamColor, alpha: 0.82 * visScale * fade });
      bg.moveTo(a.x + nAx * stripeW, a.y + nAy * stripeW)
        .lineTo(b.x + nBx * stripeW, b.y + nBy * stripeW)
        .stroke({ width: 4.5, color: corridor.beamColor, alpha: 0.82 * visScale * fade });

      // Interior cabin glow strip
      bg.moveTo(a.x, a.y)
        .lineTo(b.x, b.y)
        .stroke({ width: carW * 0.85, color: corridor.headlightColor, alpha: 0.16 * visScale * fade });
    }

    // Bright dual lead headlight points
    if (headS >= 0 && headS <= 1) {
      for (const side of [-0.42, 0.42]) {
        const lx = pHead.x + nxH * (halfW * side);
        const ly = pHead.y + nyH * (halfW * side);
        bg.circle(lx, ly, 16).fill({ color: corridor.headlightColor, alpha: 0.34 * visScale });
        bg.circle(lx, ly, 5).fill({ color: 0xffffff, alpha: 0.96 * visScale });
      }
    }
  }
}
