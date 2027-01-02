import { Container, Graphics, Text } from 'pixi.js';
import type { KabukichoMapData, MapObstacle } from '../game/KabukichoMap';

function hashCoord(x: number, y: number, seed = 1): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 43.123) * 43758.5453;
  return n - Math.floor(n);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function isTallBuilding(o: MapObstacle): boolean {
  return (
    o.kind === 'building' ||
    o.kind === 'red_brick' ||
    o.kind === 'cylinder_tower' ||
    o.kind === 'shrine'
  );
}

/**
 * Renders visible tall urban structures with camera-relative 2.5D parallax extrusion,
 * illuminated facade windows, vertical neon strips, detailed rooftops, rotating HVAC fans,
 * and blinking aviation obstruction lights.
 */
export class Building25DRenderer {
  readonly container = new Container();
  private wallLayer = new Graphics();
  private roofLayer = new Graphics();
  private detailLayer = new Graphics();
  private labelPool: Text[] = [];
  private tallObstacles: MapObstacle[];
  private aerialRoofBlendEnabled: boolean;
  private aerialTilesReady = false;

  constructor(map: KabukichoMapData) {
    this.tallObstacles = map.obstacles.filter(isTallBuilding);
    this.aerialRoofBlendEnabled = Boolean(map.geoOverlay);
    this.container.addChild(this.wallLayer);
    this.container.addChild(this.roofLayer);
    this.container.addChild(this.detailLayer);
  }

  setAerialRoofBlend(enabled: boolean): void {
    this.aerialRoofBlendEnabled = enabled;
  }

  setAerialTilesReady(ready: boolean): void {
    this.aerialTilesReady = ready;
  }

  update(camLeft: number, camTop: number, viewW: number, viewH: number, time: number): void {
    const wg = this.wallLayer;
    const rg = this.roofLayer;
    const dg = this.detailLayer;
    wg.clear();
    rg.clear();
    dg.clear();

    const camRight = camLeft + viewW;
    const camBottom = camTop + viewH;
    const camCx = camLeft + viewW / 2;
    const camCy = camTop + viewH / 2;
    const margin = 200;

    let labelIdx = 0;

    for (const o of this.tallObstacles) {
      if (
        o.x + o.w < camLeft - margin ||
        o.x > camRight + margin ||
        o.y + o.h < camTop - margin ||
        o.y > camBottom + margin
      ) {
        continue;
      }

      const seed = hashCoord(o.x, o.y);
      const hasPoly = Boolean(o.poly && o.poly.length >= 6);
      let bCx = o.x + o.w / 2;
      let bCy = o.y + o.h / 2;
      if (hasPoly && o.poly) {
        let sx = 0;
        let sy = 0;
        const vCount = o.poly.length / 2;
        for (let i = 0; i < o.poly.length; i += 2) {
          sx += o.poly[i];
          sy += o.poly[i + 1];
        }
        bCx = sx / vCount;
        bCy = sy / vCount;
      }

      const hs = o.heightScale ?? 1;
      const baseH =
        o.kind === 'shrine'
          ? 0.04
          : o.kind === 'cylinder_tower'
            ? 0.088
            : 0.048 + seed * 0.04;
      const hFactor = baseH * hs;
      const maxOff = 42 * Math.min(1.6, Math.max(0.45, hs));

      const ox = clamp((bCx - camCx) * hFactor, -maxOff, maxOff);
      const oy = clamp((bCy - camCy) * hFactor, -maxOff, maxOff);

      const rx = o.x + ox;
      const ry = o.y + oy;

      if (o.kind === 'cylinder_tower') {
        this.drawCylinder25D(wg, rg, dg, o, ox, oy, time);
      } else if (hasPoly && o.poly) {
        this.drawPolyBuilding25D(wg, rg, dg, o, o.poly, bCx, bCy, ox, oy, seed, time);
      } else {
        this.drawRectBuilding25D(wg, rg, dg, o, rx, ry, ox, oy, seed, time);
      }

      if (o.label && labelIdx < 44) {
        const isCompact = Math.min(o.w, o.h) < 120;
        this.assignLabel(labelIdx++, o.label, bCx + ox, bCy + oy, o.kind, isCompact);
      }
    }

    for (let i = labelIdx; i < this.labelPool.length; i++) {
      this.labelPool[i].visible = false;
    }
  }

  private drawPolyBuilding25D(
    wg: Graphics,
    rg: Graphics,
    dg: Graphics,
    o: MapObstacle,
    poly: number[],
    cx: number,
    cy: number,
    ox: number,
    oy: number,
    seed: number,
    time: number
  ): void {
    const isBrick = o.kind === 'red_brick';
    const isShrine = o.kind === 'shrine';

    const wallColA = o.wallColor ?? (isBrick ? 0x5c2320 : isShrine ? 0x3b1919 : 0x1e2836);
    const wallColB = o.wallColor ? (o.wallColor & 0xfefefe) >> 1 : isBrick ? 0x451a19 : isShrine ? 0x2d1313 : 0x161f2b;
    const wallRim = o.signColor ?? (isBrick ? 0xd97706 : isShrine ? 0xef4444 : 0x475569);

    // 1. Extrude CW polygon edges whose outward normal faces opposite the roof shift
    const n = poly.length;
    for (let i = 0; i < n; i += 2) {
      const ni = (i + 2) % n;
      const ax = poly[i];
      const ay = poly[i + 1];
      const bx = poly[ni];
      const by = poly[ni + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      // CW outward normal is (dy / len, -dx / len); visible side when dot(n, shift) < 0
      const dotShift = (dy * ox - dx * oy) / len;
      if (dotShift < -0.5) {
        const isVert = Math.abs(dy) > Math.abs(dx);
        const col = isVert ? wallColA : wallColB;
        wg.poly([ax, ay, bx, by, bx + ox, by + oy, ax + ox, ay + oy]).fill({ color: col });
        wg.poly([ax, ay, bx, by, bx + ox, by + oy, ax + ox, ay + oy]).stroke({
          width: 1.2,
          color: wallRim,
          alpha: 0.65,
        });
        this.drawFacadeWindows(
          dg,
          ax,
          ay,
          ax + ox,
          ay + oy,
          bx,
          by,
          bx + ox,
          by + oy,
          len,
          seed + i * 0.07,
          isVert,
          o.kind
        );
      }
    }

    // 2. Shifted rooftop polygon & inward-inset parapet deck
    const shifted: number[] = [];
    const innerDeck: number[] = [];
    const rcx = cx + ox;
    const rcy = cy + oy;
    const inset = 0.82;
    for (let i = 0; i < n; i += 2) {
      const sx = poly[i] + ox;
      const sy = poly[i + 1] + oy;
      shifted.push(sx, sy);
      innerDeck.push(rcx + (sx - rcx) * inset, rcy + (sy - rcy) * inset);
    }

    const roofBase = o.roofColor ?? (isBrick ? 0x4c1d1f : isShrine ? 0x2a1414 : 0x1a222f);
    const roofInner = isBrick ? 0x2c3645 : isShrine ? 0x471d1d : 0x232f40;
    const roofRim = o.signColor ?? (isBrick ? 0xd97706 : isShrine ? 0xef4444 : 0x64748b);

    rg.poly(shifted).fill({ color: roofBase });
    rg.poly(shifted).stroke({ width: isBrick || isShrine || o.signColor ? 3.0 : 2.5, color: roofRim });

    if (o.w > 54 && o.h > 54) {
      rg.poly(innerDeck).fill({ color: roofInner });
      rg.poly(innerDeck).stroke({
        width: 1.2,
        color: isBrick ? 0xfde68a : isShrine ? 0xfbbf24 : 0x475569,
        alpha: 0.55,
      });
    }

    if (isShrine) {
      rg.moveTo(rcx - Math.min(o.w, o.h) * 0.34, rcy)
        .lineTo(rcx + Math.min(o.w, o.h) * 0.34, rcy)
        .stroke({ width: 4.5, color: 0xfbbf24, alpha: 0.92 });
    } else if (o.w >= 130 && o.h >= 110) {
      const fx = rcx + Math.min(o.w, 120) * 0.22;
      const fy = rcy - Math.min(o.h, 120) * 0.2;
      dg.rect(fx - 12, fy - 12, 24, 24).fill({ color: 0x334155 });
      dg.rect(fx - 12, fy - 12, 24, 24).stroke({ width: 1.1, color: 0x64748b });
      dg.circle(fx, fy, 8.5).fill({ color: 0x0b1017 });
      const fanA = time * (2.6 + seed * 1.4) + seed * 6;
      for (let b = 0; b < 3; b++) {
        const a = fanA + (b * Math.PI * 2) / 3;
        dg.moveTo(fx, fy)
          .lineTo(fx + Math.cos(a) * 7.2, fy + Math.sin(a) * 7.2)
          .stroke({ width: 2, color: 0x94a3b8 });
      }
    }

    if (o.w * o.h > 100000 && !isShrine) {
      const blink = Math.sin(time * 3.2 + seed * 20) > 0.35;
      dg.circle(rcx, rcy + 14, blink ? 7.5 : 3).fill({
        color: 0xef4444,
        alpha: blink ? 0.36 : 0.25,
      });
      dg.circle(rcx, rcy + 14, 2.8).fill({ color: blink ? 0xff4d4d : 0x7f1d1d });
    }
  }

  private drawRectBuilding25D(
    wg: Graphics,
    rg: Graphics,
    dg: Graphics,
    o: MapObstacle,
    rx: number,
    ry: number,
    ox: number,
    oy: number,
    seed: number,
    time: number
  ): void {
    const isBrick = o.kind === 'red_brick';
    const isShrine = o.kind === 'shrine';

    const wallColSide = o.wallColor ?? (isBrick ? 0x5c2320 : isShrine ? 0x3b1919 : 0x1e2836);
    const wallColVert = o.wallColor ? (o.wallColor & 0xfefefe) >> 1 : isBrick ? 0x451a19 : isShrine ? 0x2d1313 : 0x161f2b;
    const wallRim = o.signColor ?? (isBrick ? 0xd97706 : isShrine ? 0xef4444 : 0x475569);

    const x1 = o.x;
    const y1 = o.y;
    const x2 = o.x + o.w;
    const y2 = o.y + o.h;
    const rx1 = rx;
    const ry1 = ry;
    const rx2 = rx + o.w;
    const ry2 = ry + o.h;

    // 1. Extruded visible side walls connecting ground footprint to shifted roof
    if (ox > 0.5) {
      // Camera is to the right -> wait: roof shifts +ox (right), so WEST wall faces camera!
      wg.poly([x1, y1, rx1, ry1, rx1, ry2, x1, y2]).fill({ color: wallColSide });
      wg.poly([x1, y1, rx1, ry1, rx1, ry2, x1, y2]).stroke({ width: 1.2, color: wallRim, alpha: 0.65 });
      this.drawFacadeWindows(dg, x1, y1, rx1, ry1, x1, y2, rx1, ry2, o.h, seed + 0.11, true, o.kind);
    } else if (ox < -0.5) {
      // Roof shifts left -> EAST wall faces camera
      wg.poly([x2, y1, rx2, ry1, rx2, ry2, x2, y2]).fill({ color: wallColSide });
      wg.poly([x2, y1, rx2, ry1, rx2, ry2, x2, y2]).stroke({ width: 1.2, color: wallRim, alpha: 0.65 });
      this.drawFacadeWindows(dg, x2, y1, rx2, ry1, x2, y2, rx2, ry2, o.h, seed + 0.23, true, o.kind);
    }

    if (oy > 0.5) {
      // Roof shifts down -> NORTH wall faces camera
      wg.poly([x1, y1, x2, y1, rx2, ry1, rx1, ry1]).fill({ color: wallColVert });
      wg.poly([x1, y1, x2, y1, rx2, ry1, rx1, ry1]).stroke({ width: 1.2, color: wallRim, alpha: 0.65 });
      this.drawFacadeWindows(dg, x1, y1, rx1, ry1, x2, y1, rx2, ry1, o.w, seed + 0.37, false, o.kind);
    } else if (oy < -0.5) {
      // Roof shifts up -> SOUTH wall faces camera
      wg.poly([x1, y2, x2, y2, rx2, ry2, rx1, ry2]).fill({ color: wallColVert });
      wg.poly([x1, y2, x2, y2, rx2, ry2, rx1, ry2]).stroke({ width: 1.2, color: wallRim, alpha: 0.65 });
      this.drawFacadeWindows(dg, x1, y2, rx1, ry2, x2, y2, rx2, ry2, o.w, seed + 0.51, false, o.kind);
    }

    // 2. Rooftop Deck & Parapet
    const roofBase = o.roofColor ?? (isBrick ? 0x4c1d1f : isShrine ? 0x2a1414 : 0x1a222f);
    const roofInner = isBrick ? 0x2c3645 : isShrine ? 0x471d1d : 0x232f40;
    const roofRim = o.signColor ?? (isBrick ? 0xd97706 : isShrine ? 0xef4444 : 0x64748b);
    const blendAerial = this.aerialRoofBlendEnabled && this.aerialTilesReady;
    const roofFillAlpha = blendAerial ? 0.5 : 1.0;
    const roofInnerAlpha = blendAerial ? 0.24 : 1.0;

    rg.rect(rx, ry, o.w, o.h).fill({ color: roofBase, alpha: roofFillAlpha });
    rg.rect(rx, ry, o.w, o.h).stroke({ width: isBrick || isShrine || o.signColor ? 3.0 : 2.6, color: roofRim });

    if ((o.heightScale ?? 1) <= 0.62 && o.w >= 30 && o.h >= 30) {
      // Corrugated tin / tiled roof ribs for Harmonica Yokocho & low nagaya stalls
      for (let ty = ry + 10; ty < ry + o.h - 6; ty += 12) {
        rg.moveTo(rx + 4, ty)
          .lineTo(rx + o.w - 4, ty)
          .stroke({ width: 1.1, color: 0x0b0f16, alpha: 0.48 });
      }
    } else if (o.w > 54 && o.h > 54) {
      rg.rect(rx + 12, ry + 12, o.w - 24, o.h - 24).fill({ color: roofInner, alpha: roofInnerAlpha });
      rg.rect(rx + 12, ry + 12, o.w - 24, o.h - 24).stroke({
        width: 1.2,
        color: isBrick ? 0xfde68a : isShrine ? 0xfbbf24 : 0x475569,
        alpha: 0.55,
      });
    }

    // Architectural specialties
    if (isBrick && o.w > 70 && o.h > 70) {
      const domeR = Math.min(o.w, o.h) * 0.28;
      rg.circle(rx + o.w / 2, ry + o.h / 2, domeR).fill({ color: 0x3b4d5c, alpha: 0.55 });
      rg.circle(rx + o.w / 2, ry + o.h / 2, domeR).stroke({
        width: 2.2,
        color: 0xd97706,
        alpha: 0.85,
      });
      rg.circle(rx + o.w / 2, ry + o.h / 2, domeR * 0.52).stroke({
        width: 1.4,
        color: 0xfde68a,
        alpha: 0.65,
      });
    } else if (isShrine) {
      rg.moveTo(rx + 16, ry + o.h / 2)
        .lineTo(rx + o.w - 16, ry + o.h / 2)
        .stroke({ width: 5, color: 0xfbbf24, alpha: 0.92 });
      rg.moveTo(rx + 16, ry + o.h / 2 - 22)
        .lineTo(rx + o.w - 16, ry + o.h / 2 - 22)
        .stroke({ width: 1.5, color: 0xfca5a5, alpha: 0.45 });
      rg.moveTo(rx + 16, ry + o.h / 2 + 22)
        .lineTo(rx + o.w - 16, ry + o.h / 2 + 22)
        .stroke({ width: 1.5, color: 0xfca5a5, alpha: 0.45 });
    } else if (o.w >= 140 && o.h >= 120) {
      // Rooftop penthouse / maintenance shed
      const pw = Math.min(82, o.w * 0.26);
      const ph = Math.min(54, o.h * 0.24);
      const px = rx + 22 + seed * Math.max(0, o.w * 0.35 - 22);
      const py = ry + 20;
      dg.rect(px + 3, py + 4, pw, ph).fill({ color: 0x060a10, alpha: 0.5 });
      dg.rect(px, py, pw, ph).fill({ color: 0x2f3c4f });
      dg.rect(px, py, pw, ph).stroke({ width: 1.2, color: 0x64748b });

      // Rotating HVAC fan unit
      const fx = rx + o.w - 38;
      const fy = ry + 34;
      dg.rect(fx - 13, fy - 13, 26, 26).fill({ color: 0x334155 });
      dg.rect(fx - 13, fy - 13, 26, 26).stroke({ width: 1.1, color: 0x64748b });
      dg.circle(fx, fy, 9.5).fill({ color: 0x0b1017 });
      const fanA = time * (2.6 + seed * 1.4) + seed * 6;
      for (let b = 0; b < 3; b++) {
        const a = fanA + (b * Math.PI * 2) / 3;
        dg.moveTo(fx, fy)
          .lineTo(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8)
          .stroke({ width: 2.2, color: 0x94a3b8 });
      }

      // Water tank cylinder on larger buildings
      if (o.w >= 210 && o.h >= 180) {
        const wx = rx + 36;
        const wy = ry + o.h - 36;
        dg.circle(wx + 2, wy + 3, 12).fill({ color: 0x060a10, alpha: 0.45 });
        dg.circle(wx, wy, 12).fill({ color: 0x475569 });
        dg.circle(wx, wy, 12).stroke({ width: 1.4, color: 0x94a3b8 });
        dg.circle(wx, wy, 5).fill({ color: 0x64748b });
      }
    }

    // Vertical neon blade sign accent on urban buildings
    if (!isShrine && o.kind === 'building' && o.w >= 150 && seed > 0.42) {
      const neonCol = seed > 0.78 ? 0x38bdf8 : seed > 0.6 ? 0xf43f5e : 0xfbbf24;
      const pulse = 0.65 + 0.35 * Math.sin(time * 3.8 + seed * 14);
      dg.rect(rx + 6, ry + o.h - 6, 42, 4).fill({ color: neonCol, alpha: pulse * 0.85 });
    }

    // Blinking red aviation obstruction light on tall/large roofs
    if (o.w * o.h > 110000 && !isShrine) {
      const blink = Math.sin(time * 3.2 + seed * 20) > 0.35;
      const bx = rx + o.w - 16;
      const by = ry + o.h - 16;
      dg.circle(bx, by, blink ? 7.5 : 3).fill({
        color: 0xef4444,
        alpha: blink ? 0.36 : 0.25,
      });
      dg.circle(bx, by, 2.8).fill({ color: blink ? 0xff4d4d : 0x7f1d1d });
    }
  }

  private drawFacadeWindows(
    dg: Graphics,
    ax1: number,
    ay1: number,
    bx1: number,
    by1: number,
    ax2: number,
    ay2: number,
    bx2: number,
    by2: number,
    spanLen: number,
    seed: number,
    isVerticalEdge: boolean,
    kind: MapObstacle['kind']
  ): void {
    const extDist = Math.hypot(bx1 - ax1, by1 - ay1);
    if (extDist < 8) return;

    const cols = Math.max(2, Math.min(10, Math.floor(spanLen / 38)));
    const rows = extDist > 22 ? 2 : 1;

    for (let r = 0; r < rows; r++) {
      const vFrac = (r + 0.5) / rows;
      for (let c = 0; c < cols; c++) {
        const lit = hashCoord(c * 3.1, r * 7.7, seed * 100);
        if (lit < 0.36) continue;
        const uFrac = (c + 0.5) / cols;
        const baseX = ax1 + (ax2 - ax1) * uFrac;
        const baseY = ay1 + (ay2 - ay1) * uFrac;
        const topX = bx1 + (bx2 - bx1) * uFrac;
        const topY = by1 + (by2 - by1) * uFrac;
        const wx = baseX + (topX - baseX) * vFrac;
        const wy = baseY + (topY - baseY) * vFrac;
        const col =
          kind === 'red_brick'
            ? 0xfde68a
            : lit > 0.78
              ? 0x7dd3fc
              : 0xfbbf24;
        const ww = isVerticalEdge ? 3.5 : 8;
        const wh = isVerticalEdge ? 8 : 3.5;
        dg.rect(wx - ww / 2, wy - wh / 2, ww, wh).fill({ color: col, alpha: 0.62 });
      }
    }
  }

  private drawCylinder25D(
    wg: Graphics,
    rg: Graphics,
    dg: Graphics,
    o: MapObstacle,
    ox: number,
    oy: number,
    time: number
  ): void {
    const cx = o.x + o.w / 2;
    const cy = o.y + o.h / 2;
    const rad = Math.min(o.w, o.h) / 2;
    const rcx = cx + ox;
    const rcy = cy + oy;

    // Stacked intermediate rings to form smooth 2.5D cylindrical tower body
    const steps = 4;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const ix = cx + ox * t;
      const iy = cy + oy * t;
      wg.circle(ix, iy, rad).fill({ color: 0x1a2433 });
      wg.circle(ix, iy, rad).stroke({
        width: 1.5,
        color: i % 2 === 0 ? 0x38bdf8 : 0xf43f5e,
        alpha: 0.38,
      });
    }

    // Crown roof
    rg.circle(rcx, rcy, rad).fill({ color: 0x1e293b });
    rg.circle(rcx, rcy, rad).stroke({ width: 4, color: 0xf43f5e, alpha: 0.92 });
    rg.circle(rcx, rcy, rad * 0.74).fill({ color: 0x29374a });
    rg.circle(rcx, rcy, rad * 0.74).stroke({ width: 2, color: 0x38bdf8, alpha: 0.8 });
    rg.circle(rcx, rcy, rad * 0.36).stroke({ width: 1.6, color: 0xfde047, alpha: 0.7 });

    const blink = Math.sin(time * 3.8 + cx) > 0.2;
    dg.circle(rcx, rcy, blink ? 8 : 3.5).fill({ color: 0xef4444, alpha: blink ? 0.42 : 0.2 });
    dg.circle(rcx, rcy, 3).fill({ color: blink ? 0xff4d4d : 0x7f1d1d });
  }

  private assignLabel(
    idx: number,
    text: string,
    x: number,
    y: number,
    kind: MapObstacle['kind'],
    isCompact = false
  ): void {
    while (this.labelPool.length <= idx) {
      const t = new Text({
        text: '',
        style: {
          fontFamily: '"Noto Sans JP", sans-serif',
          fontSize: 13,
          fontWeight: '700',
          fill: 0x94a3b8,
          letterSpacing: 1.5,
          stroke: { color: 0x05080f, width: 3 },
        },
      });
      t.anchor.set(0.5);
      this.labelPool.push(t);
      this.container.addChild(t);
    }
    const node = this.labelPool[idx];
    node.visible = true;
    node.text = text;
    node.style.fontSize = isCompact ? 10.5 : 13;
    node.style.letterSpacing = isCompact ? 0.6 : 1.5;
    node.style.fill =
      kind === 'red_brick' || kind === 'shrine'
        ? 0xfde68a
        : kind === 'cylinder_tower'
          ? 0xfef3c7
          : 0xb4c2d4;
    node.position.set(x, y);
  }
}
