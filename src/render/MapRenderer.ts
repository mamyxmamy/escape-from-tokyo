import { Assets, Container, Graphics, Sprite, Text, TilingSprite } from 'pixi.js';
import { pointInPolygon, type KabukichoMapData, type MapLandmark, type MapObstacle } from '../game/KabukichoMap';
import { GsiTileLayer } from './GsiTileLayer';
import { getAsphaltTexture, getPlazaTileTexture } from './ProceduralTextures';

export class MapRenderer {
  readonly container = new Container();
  private groundLayer = new Graphics();
  private gsiTileLayer: GsiTileLayer | null = null;
  private asphaltTiling: TilingSprite;
  private staticLayer = new Graphics();
  private backdropContainer = new Container();
  private arcadeOverlay = new Graphics();
  private landmarkLayer = new Graphics();
  private dynamicPropsLayer = new Graphics();
  private neonGlow = new Graphics();
  private archText: Text;
  private destroyed = false;
  private riotVans: MapObstacle[];
  private waterObstacles: MapObstacle[];

  constructor(private readonly map: KabukichoMapData) {
    this.riotVans = map.obstacles.filter((o) => o.kind === 'riot_van');
    this.waterObstacles = map.obstacles.filter((o) => o.kind === 'water');

    this.asphaltTiling = new TilingSprite({
      texture: getAsphaltTexture(),
      width: map.width,
      height: map.height,
    });
    this.asphaltTiling.alpha = map.geoOverlay ? 0.06 : 0.34;

    if (map.geoOverlay) {
      this.gsiTileLayer = new GsiTileLayer(map.geoOverlay);
      this.backdropContainer.addChild(this.gsiTileLayer.container);
    }

    this.container.addChild(this.groundLayer);
    this.container.addChild(this.backdropContainer);
    this.container.addChild(this.asphaltTiling);
    this.container.addChild(this.staticLayer);
    this.container.addChild(this.landmarkLayer);
    this.container.addChild(this.dynamicPropsLayer);
    this.container.addChild(this.arcadeOverlay);
    this.container.addChild(this.neonGlow);

    this.drawStaticMap();

    if (map.backdrop) {
      this.loadBackdrop(map.backdrop.url, map.backdrop.rect, map.backdrop.alpha ?? 0.88);
    } else if (!map.visualTheme) {
      this.loadBackdrop('./assets/kabukicho_bg.webp', { x: 0, y: 0, w: map.width, h: map.height }, 0.88);
    }

    const glowCol = map.visualTheme?.archGlowColor ?? 0xff2222;
    this.archText = new Text({
      text: map.neonArch.label,
      style: {
        fontFamily: '"Noto Sans JP", sans-serif',
        fontSize: 20,
        fontWeight: '900',
        fill: 0xfff1f2,
        letterSpacing: 4,
        dropShadow: {
          alpha: 0.9,
          blur: 10,
          color: glowCol,
          distance: 0,
        },
      },
    });
    this.archText.anchor.set(0.5);
    this.archText.position.set(map.neonArch.x + map.neonArch.w / 2, map.neonArch.y + map.neonArch.h / 2);
    this.container.addChild(this.archText);
  }

  private loadBackdrop(
    url: string,
    rect: { x: number; y: number; w: number; h: number },
    alpha: number
  ): void {
    Assets.load(url)
      .then((tex) => {
        if (this.destroyed || !tex) return;
        const sprite = new Sprite(tex);
        sprite.x = rect.x;
        sprite.y = rect.y;
        sprite.width = rect.w;
        sprite.height = rect.h;
        sprite.alpha = alpha;
        this.backdropContainer.addChild(sprite);
      })
      .catch(() => {
        // Fallback silently to procedural vector asphalt when blocked or offline
      });
  }

  private drawStaticMap(): void {
    const g = this.staticLayer;
    const theme = this.map.visualTheme;
    const baseCol = theme?.baseColor ?? 0x242d39;

    // Base ground always sits behind backdropContainer
    this.groundLayer.rect(0, 0, this.map.width, this.map.height).fill({ color: baseCol, alpha: 1 });

    // Subtle stone tile texture inside major central plazas
    if (theme) {
      const plazaTex = getPlazaTileTexture();
      for (let i = 0; i < Math.min(4, theme.plazas.length); i++) {
        const pl = theme.plazas[i];
        const ts = new TilingSprite({
          texture: plazaTex,
          width: pl.rect.w,
          height: pl.rect.h,
        });
        ts.position.set(pl.rect.x, pl.rect.y);
        ts.alpha = this.map.geoOverlay ? 0.14 : 0.24;
        this.container.addChildAt(ts, 2);
      }
    }

    // Skip opaque fill over coreCutoutRect so satellite/top-down backdrop remains visible inside central 4K
    const cutout = theme?.coreCutoutRect;
    if (cutout) {
      if (cutout.y > 0) {
        g.rect(0, 0, this.map.width, cutout.y).fill({ color: baseCol, alpha: 1 });
      }
      if (cutout.y + cutout.h < this.map.height) {
        g.rect(0, cutout.y + cutout.h, this.map.width, this.map.height - (cutout.y + cutout.h)).fill({
          color: baseCol,
          alpha: 1,
        });
      }
      if (cutout.x > 0) {
        g.rect(0, cutout.y, cutout.x, cutout.h).fill({ color: baseCol, alpha: 1 });
      }
      if (cutout.x + cutout.w < this.map.width) {
        g.rect(cutout.x + cutout.w, cutout.y, this.map.width - (cutout.x + cutout.w), cutout.h).fill({
          color: baseCol,
          alpha: 1,
        });
      }
    } else if (!theme) {
      g.rect(0, 0, this.map.width, this.map.height).fill({ color: baseCol, alpha: 0.24 });
    }

    for (const z of this.map.zones) {
      const overlapsCutout =
        cutout &&
        !(
          z.rect.x + z.rect.w <= cutout.x ||
          z.rect.x >= cutout.x + cutout.w ||
          z.rect.y + z.rect.h <= cutout.y ||
          z.rect.y >= cutout.y + cutout.h
        );
      g.rect(z.rect.x, z.rect.y, z.rect.w, z.rect.h).fill({
        color: z.tint,
        alpha: !theme || overlapsCutout ? 0.22 : this.map.geoOverlay ? 0.06 : 0.78,
      });
    }

    if (theme) {
      // Natural parks & layered tree canopies rendered beneath roads/sidewalks
      if (theme.parks) {
        const parkAlpha = this.map.geoOverlay ? 0.28 : 1.0;
        for (const pk of theme.parks) {
          if (pk.points.length < 6) continue;
          g.poly(pk.points).fill({ color: pk.color ?? 0x13261d, alpha: parkAlpha });
          g.poly(pk.points).stroke({ width: 2.6, color: 0x2c5240, alpha: 0.78 });
          if (pk.trees) {
            for (const tr of pk.trees) {
              // Grounded offset shadow + multi-lobe organic crown + rim highlight
              g.circle(tr.x + 5, tr.y + 6, tr.r * 1.04).fill({ color: 0x050a08, alpha: 0.34 });
              g.circle(tr.x, tr.y, tr.r).fill({ color: 0x142e21, alpha: 0.92 });
              g.circle(tr.x + tr.r * 0.24, tr.y - tr.r * 0.14, tr.r * 0.56).fill({
                color: 0x1c402c,
                alpha: 0.8,
              });
              g.circle(tr.x - tr.r * 0.18, tr.y - tr.r * 0.2, tr.r * 0.66).fill({
                color: 0x255339,
                alpha: 0.78,
              });
              g.circle(tr.x - tr.r * 0.28, tr.y - tr.r * 0.26, tr.r * 0.32).fill({
                color: 0x3e7d54,
                alpha: 0.48,
              });
            }
          }
        }
      }

      const rectOverlapsCutout = (r: { x: number; y: number; w: number; h: number }) =>
        Boolean(
          cutout &&
            !(
              r.x + r.w <= cutout.x ||
              r.x >= cutout.x + cutout.w ||
              r.y + r.h <= cutout.y ||
              r.y >= cutout.y + cutout.h
            )
        );

      // Standard rectangular roads
      for (const road of theme.roads) {
        const roadAlpha = rectOverlapsCutout(road.rect) ? 0.62 : this.map.geoOverlay ? 0.44 : 1;
        g.rect(road.rect.x, road.rect.y, road.rect.w, road.rect.h).fill({
          color: road.color,
          alpha: roadAlpha,
        });
        const dashCol = road.dashColor ?? 0xe2e8f0;
        if (road.dashedAxis === 'h') {
          const cy = road.rect.y + road.rect.h / 2 - 3;
          for (let x = road.rect.x + 60; x < road.rect.x + road.rect.w - 60; x += 96) {
            g.rect(x, cy, 48, 7).fill({ color: dashCol, alpha: 0.46 });
          }
        } else if (road.dashedAxis === 'v') {
          const cx = road.rect.x + road.rect.w / 2 - 4;
          for (let y = road.rect.y + 60; y < road.rect.y + road.rect.h - 60; y += 84) {
            g.rect(cx, y, 8, 42).fill({ color: dashCol, alpha: 0.46 });
          }
        }
      }

      // Diagonal / polygonal radial roads (Shibuya, Hachioji, Kichijoji angled arterials)
      if (theme.polyRoads) {
        const polyRoadAlpha = cutout ? 0.62 : this.map.geoOverlay ? 0.46 : 1;
        for (const pr of theme.polyRoads) {
          g.poly(pr.points).fill({ color: pr.color, alpha: polyRoadAlpha });
          if (this.map.geoOverlay) {
            g.poly(pr.points).stroke({ width: 1.5, color: 0x94a3b8, alpha: 0.28 });
          }
          if (pr.centerLine) {
            const { x1, y1, x2, y2, color } = pr.centerLine;
            const total = Math.hypot(x2 - x1, y2 - y1);
            if (total > 10) {
              const ux = (x2 - x1) / total;
              const uy = (y2 - y1) / total;
              for (let d = 30; d < total - 30; d += 84) {
                const segEnd = Math.min(total - 20, d + 40);
                g.moveTo(x1 + ux * d, y1 + uy * d)
                  .lineTo(x1 + ux * segEnd, y1 + uy * segEnd)
                  .stroke({ width: 6, color, alpha: 0.56 });
              }
            }
          }
        }
      }

      // Paved plazas (rectangular or oriented polygon bridges/plazas)
      for (const plaza of theme.plazas) {
        const plazaAlpha = rectOverlapsCutout(plaza.rect) ? 0.62 : this.map.geoOverlay ? 0.42 : 1;
        const step = plaza.gridStep ?? 54;
        const gridCol = plaza.gridColor ?? 0x64748b;
        if (plaza.points && plaza.points.length >= 6) {
          g.poly(plaza.points).fill({ color: plaza.color, alpha: plazaAlpha });
          g.poly(plaza.points).stroke({ width: 1.8, color: gridCol, alpha: this.map.geoOverlay ? 0.58 : 0.42 });
          const ang = plaza.angle ?? 0;
          const ux = Math.cos(ang);
          const uy = Math.sin(ang);
          const nx = -uy;
          const ny = ux;
          let cx = 0;
          let cy = 0;
          const vc = plaza.points.length / 2;
          for (let i = 0; i < plaza.points.length; i += 2) {
            cx += plaza.points[i];
            cy += plaza.points[i + 1];
          }
          cx /= vc;
          cy /= vc;
          let minP = Infinity;
          let maxP = -Infinity;
          let minN = Infinity;
          let maxN = -Infinity;
          for (let i = 0; i < plaza.points.length; i += 2) {
            const dx = plaza.points[i] - cx;
            const dy = plaza.points[i + 1] - cy;
            const dp = dx * ux + dy * uy;
            const dn = dx * nx + dy * ny;
            if (dp < minP) minP = dp;
            if (dp > maxP) maxP = dp;
            if (dn < minN) minN = dn;
            if (dn > maxN) maxN = dn;
          }
          for (let d = minP + step; d < maxP; d += step) {
            const sx = cx + ux * d + nx * minN;
            const sy = cy + uy * d + ny * minN;
            const ex = cx + ux * d + nx * maxN;
            const ey = cy + uy * d + ny * maxN;
            const mxMid = (sx + ex) / 2;
            const myMid = (sy + ey) / 2;
            if (pointInPolygon(mxMid, myMid, plaza.points)) {
              g.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 1, color: gridCol, alpha: 0.34 });
            }
          }
        } else {
          g.rect(plaza.rect.x, plaza.rect.y, plaza.rect.w, plaza.rect.h).fill({
            color: plaza.color,
            alpha: plazaAlpha,
          });
          for (let x = plaza.rect.x; x <= plaza.rect.x + plaza.rect.w; x += step) {
            g.moveTo(x, plaza.rect.y)
              .lineTo(x, plaza.rect.y + plaza.rect.h)
              .stroke({ width: 1, color: gridCol, alpha: 0.28 });
          }
          for (let y = plaza.rect.y; y <= plaza.rect.y + plaza.rect.h; y += step) {
            g.moveTo(plaza.rect.x, y)
              .lineTo(plaza.rect.x + plaza.rect.w, y)
              .stroke({ width: 1, color: gridCol, alpha: 0.28 });
          }
        }
      }

      // Raised city-block sidewalks & curbstones framing building footprints
      if (theme.sidewalks) {
        const swAlpha = this.map.geoOverlay ? 0.46 : 1;
        for (const sw of theme.sidewalks) {
          const fillCol = sw.color ?? 0x3b4450;
          if (sw.points && sw.points.length >= 6) {
            g.poly(sw.points).fill({ color: fillCol, alpha: swAlpha });
            g.poly(sw.points).stroke({ width: 2, color: 0x94a3b8, alpha: 0.62 });
          } else if (sw.rect) {
            g.rect(sw.rect.x, sw.rect.y, sw.rect.w, sw.rect.h).fill({ color: fillCol, alpha: swAlpha });
            g.rect(sw.rect.x, sw.rect.y, sw.rect.w, sw.rect.h).stroke({
              width: 2,
              color: 0x94a3b8,
              alpha: 0.62,
            });
          }
        }
      }

      // Stepped park/station stair flights
      if (theme.stairs) {
        for (const sf of theme.stairs) {
          const { x, y, w, h } = sf.rect;
          const col = sf.color ?? 0x4b5563;
          const steps = sf.steps ?? 7;
          g.rect(x, y, w, h).fill({ color: 0x222933 });
          g.rect(x, y, w, h).stroke({ width: 1.8, color: 0x94a3b8, alpha: 0.65 });
          if (sf.horizontal) {
            const dx = w / steps;
            for (let i = 1; i < steps; i++) {
              g.moveTo(x + dx * i, y)
                .lineTo(x + dx * i, y + h)
                .stroke({ width: 2, color: col, alpha: 0.85 });
            }
          } else {
            const dy = h / steps;
            for (let i = 1; i < steps; i++) {
              g.moveTo(x, y + dy * i)
                .lineTo(x + w, y + dy * i)
                .stroke({ width: 2, color: col, alpha: 0.85 });
            }
          }
        }
      }

      // Enterable 1F flagship interior floors (rect or oriented polygon deck, auto-door mats, escalators)
      if (theme.interiors) {
        for (const iz of theme.interiors) {
          const accent = iz.accentColor ?? 0x38bdf8;
          const step = iz.tileStep ?? 44;
          if (iz.points && iz.points.length >= 6) {
            const pts = iz.points;
            g.poly(pts).fill({ color: iz.floorColor });
            g.poly(pts).stroke({ width: 2.2, color: accent, alpha: 0.55 });
            let cx = 0;
            let cy = 0;
            const vc = pts.length / 2;
            for (let i = 0; i < pts.length; i += 2) {
              cx += pts[i];
              cy += pts[i + 1];
            }
            cx /= vc;
            cy /= vc;
            const ang = iz.angle ?? 0;
            const ux = Math.cos(ang);
            const uy = Math.sin(ang);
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
            for (let dp = minP + step; dp < maxP; dp += step) {
              const sx = cx + ux * dp + nx * (minN + 3);
              const sy = cy + uy * dp + ny * (minN + 3);
              const ex = cx + ux * dp + nx * (maxN - 3);
              const ey = cy + uy * dp + ny * (maxN - 3);
              if (pointInPolygon((sx + ex) / 2, (sy + ey) / 2, pts)) {
                g.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 1, color: iz.tileColor, alpha: 0.24 });
              }
            }
            for (let dn = minN + step; dn < maxN; dn += step) {
              const sx = cx + ux * (minP + 3) + nx * dn;
              const sy = cy + uy * (minP + 3) + ny * dn;
              const ex = cx + ux * (maxP - 3) + nx * dn;
              const ey = cy + uy * (maxP - 3) + ny * dn;
              if (pointInPolygon((sx + ex) / 2, (sy + ey) / 2, pts)) {
                g.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 1, color: iz.tileColor, alpha: 0.24 });
              }
            }
            if (iz.entrancePolys) {
              for (const ep of iz.entrancePolys) {
                g.poly(ep).fill({ color: accent, alpha: 0.30 });
                g.poly(ep).stroke({ width: 1.5, color: accent, alpha: 0.82 });
              }
            } else if (iz.entrances) {
              for (const er of iz.entrances) {
                g.rect(er.x, er.y, er.w, er.h).fill({ color: accent, alpha: 0.28 });
                g.rect(er.x, er.y, er.w, er.h).stroke({ width: 1.5, color: accent, alpha: 0.78 });
              }
            }
            if (iz.escalatorPoly && iz.escalatorPoly.length >= 6) {
              g.poly(iz.escalatorPoly).fill({ color: 0x1e293b });
              g.poly(iz.escalatorPoly).stroke({ width: 2, color: 0x94a3b8, alpha: 0.85 });
            } else if (iz.escalatorRect) {
              const esc = iz.escalatorRect;
              g.rect(esc.x, esc.y, esc.w, esc.h).fill({ color: 0x1e293b });
              g.rect(esc.x, esc.y, esc.w, esc.h).stroke({ width: 2, color: 0x94a3b8, alpha: 0.8 });
            }
            if (iz.label) {
              this.addFloorLabel(iz.label, cx, cy, iz.accentColor ?? 0x7dd3fc, 14);
            }
          } else {
            const { x, y, w, h } = iz.rect;
            g.rect(x, y, w, h).fill({ color: iz.floorColor });
            g.rect(x, y, w, h).stroke({ width: 2.2, color: accent, alpha: 0.5 });
            for (let tx = x + step; tx < x + w; tx += step) {
              g.moveTo(tx, y).lineTo(tx, y + h).stroke({ width: 1, color: iz.tileColor, alpha: 0.28 });
            }
            for (let ty = y + step; ty < y + h; ty += step) {
              g.moveTo(x, ty).lineTo(x + w, ty).stroke({ width: 1, color: iz.tileColor, alpha: 0.28 });
            }
            if (iz.entrances) {
              for (const er of iz.entrances) {
                g.rect(er.x, er.y, er.w, er.h).fill({
                  color: accent,
                  alpha: 0.28,
                });
                g.rect(er.x, er.y, er.w, er.h).stroke({
                  width: 1.5,
                  color: iz.accentColor ?? 0x7dd3fc,
                  alpha: 0.78,
                });
              }
            }
            if (iz.escalatorRect) {
              const esc = iz.escalatorRect;
              g.rect(esc.x, esc.y, esc.w, esc.h).fill({ color: 0x1e293b });
              g.rect(esc.x, esc.y, esc.w, esc.h).stroke({ width: 2, color: 0x94a3b8, alpha: 0.8 });
              const midX = esc.x + esc.w / 2;
              g.moveTo(midX, esc.y).lineTo(midX, esc.y + esc.h).stroke({ width: 2.2, color: 0x475569 });
              for (let sy = esc.y + 8; sy < esc.y + esc.h - 6; sy += 8) {
                g.moveTo(esc.x + 4, sy).lineTo(midX - 3, sy).stroke({ width: 1.1, color: 0x64748b, alpha: 0.75 });
                g.moveTo(midX + 3, sy).lineTo(esc.x + esc.w - 4, sy).stroke({ width: 1.1, color: 0x64748b, alpha: 0.75 });
              }
              g.circle(esc.x + esc.w * 0.25, esc.y + 10, 3).fill({ color: 0x34d399, alpha: 0.9 });
              g.circle(esc.x + esc.w * 0.75, esc.y + esc.h - 10, 3).fill({ color: 0xfbbf24, alpha: 0.9 });
            }
            if (iz.label) {
              this.addFloorLabel(iz.label, x + w / 2, y + h / 2, iz.accentColor ?? 0x7dd3fc, 14);
            }
          }
        }
      }

      // Stop lines, lane dashes, and rotary transit bus bay boxes
      if (theme.roadMarkings) {
        for (const rm of theme.roadMarkings) {
          const col = rm.color ?? 0xf1f5f9;
          if (rm.kind === 'stop_line') {
            g.moveTo(rm.x1, rm.y1).lineTo(rm.x2, rm.y2).stroke({ width: rm.width ?? 6, color: col, alpha: 0.76 });
          } else if (rm.kind === 'dashed_line') {
            const dx = rm.x2 - rm.x1;
            const dy = rm.y2 - rm.y1;
            const len = Math.hypot(dx, dy);
            if (len > 8) {
              const ux = dx / len;
              const uy = dy / len;
              for (let d = 0; d < len - 10; d += 56) {
                const segEnd = Math.min(len, d + 28);
                g.moveTo(rm.x1 + ux * d, rm.y1 + uy * d)
                  .lineTo(rm.x1 + ux * segEnd, rm.y1 + uy * segEnd)
                  .stroke({ width: rm.width ?? 3, color: col, alpha: 0.45 });
              }
            }
          } else if (rm.kind === 'bus_box') {
            const dx = rm.x2 - rm.x1;
            const dy = rm.y2 - rm.y1;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * ((rm.width ?? 42) / 2);
            const ny = (dx / len) * ((rm.width ?? 42) / 2);
            const pts = [
              rm.x1 - nx,
              rm.y1 - ny,
              rm.x2 - nx,
              rm.y2 - ny,
              rm.x2 + nx,
              rm.y2 + ny,
              rm.x1 + nx,
              rm.y1 + ny,
            ];
            g.poly(pts).fill({ color: col, alpha: 0.14 });
            g.poly(pts).stroke({ width: 2.2, color: col, alpha: 0.62 });
            if (rm.label) {
              this.addFloorLabel(rm.label, (rm.x1 + rm.x2) / 2, (rm.y1 + rm.y2) / 2, col, 12);
            }
          }
        }
      }

      // Parked commuter bicycle rows along station curbs
      if (theme.bikeRows) {
        for (const br of theme.bikeRows) {
          const count = Math.max(2, Math.floor(br.len / 14));
          for (let i = 0; i < count; i++) {
            const bx = br.vertical ? br.x : br.x + i * 14;
            const by = br.vertical ? br.y + i * 14 : br.y;
            if (br.vertical) {
              g.rect(bx - 11, by - 2, 22, 4).fill({ color: 0x475569, alpha: 0.85 });
              g.circle(bx - 8, by, 2.5).fill({ color: 0x94a3b8 });
              g.rect(bx + 6, by - 5, 2, 10).fill({ color: 0xcbd5e1, alpha: 0.8 });
            } else {
              g.rect(bx - 2, by - 11, 4, 22).fill({ color: 0x475569, alpha: 0.85 });
              g.circle(bx, by - 8, 2.5).fill({ color: 0x94a3b8 });
              g.rect(bx - 5, by + 6, 10, 2).fill({ color: 0xcbd5e1, alpha: 0.8 });
            }
          }
        }
      }

      // Kerbside street trees planted in concrete tree pits (街路樹桝)
      if (theme.streetTrees) {
        for (const tr of theme.streetTrees) {
          const pit = Math.max(11, tr.r * 0.56);
          g.rect(tr.x - pit, tr.y - pit, pit * 2, pit * 2).fill({ color: 0x1e252e });
          g.rect(tr.x - pit, tr.y - pit, pit * 2, pit * 2).stroke({ width: 1.4, color: 0x64748b, alpha: 0.6 });
          g.circle(tr.x + 3, tr.y + 4, tr.r).fill({ color: 0x050a08, alpha: 0.38 });
          g.circle(tr.x, tr.y, tr.r).fill({ color: 0x183d29, alpha: 0.94 });
          g.circle(tr.x - tr.r * 0.16, tr.y - tr.r * 0.16, tr.r * 0.68).fill({ color: 0x265c3e, alpha: 0.8 });
          g.circle(tr.x - tr.r * 0.24, tr.y - tr.r * 0.24, tr.r * 0.28).fill({ color: 0x458b60, alpha: 0.45 });
        }
      }

      // Axis-aligned crosswalks + Japanese yellow tactile paving strips (点字ブロック)
      for (const cw of theme.crosswalks) {
        for (let i = 0; i < cw.count; i++) {
          if (cw.vertical) {
            g.rect(cw.x, cw.y + i * 28, 54, 16).fill({ color: 0xf1f5f9, alpha: 0.44 });
          } else {
            g.rect(cw.x + i * 28, cw.y, 16, 54).fill({ color: 0xf1f5f9, alpha: 0.44 });
          }
        }
        const span = cw.count * 28;
        if (cw.vertical) {
          g.rect(cw.x - 10, cw.y, 5, span).fill({ color: 0xfacc15, alpha: 0.42 });
          g.rect(cw.x + 59, cw.y, 5, span).fill({ color: 0xfacc15, alpha: 0.42 });
        } else {
          g.rect(cw.x, cw.y - 10, span, 5).fill({ color: 0xfacc15, alpha: 0.42 });
          g.rect(cw.x, cw.y + 59, span, 5).fill({ color: 0xfacc15, alpha: 0.42 });
        }
      }

      // Roadside manholes / storm drains along rectangular roads
      for (const road of theme.roads) {
        if (road.dashedAxis === 'h') {
          for (let mx = road.rect.x + 180; mx < road.rect.x + road.rect.w - 180; mx += 440) {
            const my = road.rect.y + 26;
            g.circle(mx, my, 9).fill({ color: 0x161b22, alpha: 0.65 });
            g.circle(mx, my, 9).stroke({ width: 1.3, color: 0x475569, alpha: 0.65 });
            g.circle(mx, my, 4.5).stroke({ width: 1, color: 0x334155, alpha: 0.5 });
          }
        } else if (road.dashedAxis === 'v') {
          for (let my = road.rect.y + 180; my < road.rect.y + road.rect.h - 180; my += 440) {
            const mx = road.rect.x + 26;
            g.circle(mx, my, 9).fill({ color: 0x161b22, alpha: 0.65 });
            g.circle(mx, my, 9).stroke({ width: 1.3, color: 0x475569, alpha: 0.65 });
          }
        }
      }

      // Arbitrary angled zebra crosswalks centered curb-to-curb + yellow tactile paving strips (点字ブロック)
      if (theme.lineCrosswalks) {
        for (const lc of theme.lineCrosswalks) {
          const dx = lc.x2 - lc.x1;
          const dy = lc.y2 - lc.y1;
          const len = Math.hypot(dx, dy);
          if (len < 16) continue;
          const ux = dx / len;
          const uy = dy / len;
          const px = -uy * (lc.width / 2);
          const py = ux * (lc.width / 2);
          const stripeThick = 12;
          const pitch = 24;
          const usable = Math.max(stripeThick, len - 16);
          const count = Math.max(1, Math.floor((usable + (pitch - stripeThick)) / pitch));
          const span = count * pitch - (pitch - stripeThick);
          const startD = (len - span) / 2;
          for (let i = 0; i < count; i++) {
            const d = startD + i * pitch;
            const sx = lc.x1 + ux * d;
            const sy = lc.y1 + uy * d;
            const ex = sx + ux * stripeThick;
            const ey = sy + uy * stripeThick;
            g.poly([
              sx - px,
              sy - py,
              sx + px,
              sy + py,
              ex + px,
              ey + py,
              ex - px,
              ey - py,
            ]).fill({ color: 0xf8fafc, alpha: 0.54 });
          }
          if (lc.tactile !== false) {
            const tpx = -uy * (lc.width * 0.41);
            const tpy = ux * (lc.width * 0.41);
            for (const [d0, d1] of [
              [-6, -1],
              [len + 1, len + 6],
            ]) {
              const s0x = lc.x1 + ux * d0;
              const s0y = lc.y1 + uy * d0;
              const s1x = lc.x1 + ux * d1;
              const s1y = lc.y1 + uy * d1;
              g.poly([
                s0x - tpx,
                s0y - tpy,
                s0x + tpx,
                s0y + tpy,
                s1x + tpx,
                s1y + tpy,
                s1x - tpx,
                s1y - tpy,
              ]).fill({ color: 0xfacc15, alpha: 0.55 });
            }
          }
        }
      }

      for (const sl of this.map.streetLights) {
        g.circle(sl.x, sl.y, 10).fill({ color: sl.color, alpha: 0.28 });
        g.circle(sl.x, sl.y, 4).fill({ color: sl.color, alpha: 0.72 });
      }

      for (const lbl of theme.labels) {
        this.addFloorLabel(lbl.text, lbl.x, lbl.y, lbl.color, lbl.size ?? 18);
      }
    } else {
      // Subtle road/plaza guide overlays aligned with real-world kabukicho_bg.webp
      g.rect(48, 3340, this.map.width - 96, 610).fill({ color: 0x2e3947, alpha: 0.34 });
      g.rect(1770, 2400, 460, 940).fill({ color: 0x313c4b, alpha: 0.34 });
      g.rect(1320, 1550, 1350, 900).fill({ color: 0x354254, alpha: 0.32 });
      g.rect(1840, 1100, 320, 450).fill({ color: 0x313c4b, alpha: 0.34 });
      g.rect(1280, 180, 1450, 920).fill({ color: 0x233530, alpha: 0.3 });

      for (let x = 1320; x <= 2670; x += 54) {
        g.moveTo(x, 1550).lineTo(x, 2450).stroke({ width: 1, color: 0x64748b, alpha: 0.2 });
      }
      for (let y = 1550; y <= 2450; y += 54) {
        g.moveTo(1320, y).lineTo(2670, y).stroke({ width: 1, color: 0x64748b, alpha: 0.2 });
      }
      for (let x = 110; x < this.map.width - 110; x += 96) {
        g.rect(x, 3630, 48, 7).fill({ color: 0xe2e8f0, alpha: 0.42 });
      }
      for (let x = 1810; x < 2190; x += 28) {
        g.rect(x, 3332, 16, 54).fill({ color: 0xf1f5f9, alpha: 0.44 });
      }
      for (let y = 2470; y < 3280; y += 84) {
        g.rect(1996, y, 8, 42).fill({ color: 0xf59e0b, alpha: 0.36 });
      }
      for (let y = 1120; y < 1530; y += 78) {
        g.rect(1996, y, 8, 38).fill({ color: 0xf59e0b, alpha: 0.32 });
      }

      g.rect(2780, 1440, 1170, 1740).fill({ color: 0x2d2925, alpha: 0.34 });
      for (let x = 2780; x < 3950; x += 44) {
        g.moveTo(x, 1440).lineTo(x, 3180).stroke({ width: 1, color: 0x8b6f55, alpha: 0.22 });
      }
      for (let y = 1440; y < 3180; y += 44) {
        g.moveTo(2780, y).lineTo(3950, y).stroke({ width: 1, color: 0x8b6f55, alpha: 0.22 });
      }

      for (const sl of this.map.streetLights) {
        g.circle(sl.x, sl.y, 10).fill({ color: sl.color, alpha: 0.28 });
        g.circle(sl.x, sl.y, 4).fill({ color: sl.color, alpha: 0.72 });
      }

      this.addFloorLabel('靖国通り — YASUKUNI-DORI', 2000, 3860, 0xcbd5e1);
      this.addFloorLabel('シネシティ広場', 2000, 2380, 0xfde68a);
      this.addFloorLabel('トー横広場', 1430, 1900, 0xfda4af, 13);
      this.addFloorLabel('さくら通り', 2650, 2720, 0xf9a8d4, 13);
      this.addFloorLabel('四季の路', 2740, 3230, 0x86efac, 12);
      this.addFloorLabel('ゴールデン街', 3360, 2360, 0xfdba74);
      this.addFloorLabel('バッティングセンター前', 2740, 1200, 0x7dd3fc, 12);
      this.addFloorLabel('大久保公園 封鎖区', 2000, 1020, 0x6ee7b7);
    }

    // Pre-pass: water outer embankments so adjacent convex pond bays fuse seamlessly with zero internal seams
    for (const o of this.map.obstacles) {
      if (o.kind !== 'water') continue;
      if (o.poly && o.poly.length >= 6) {
        g.poly(o.poly).stroke({ width: 7, color: 0x475569 });
        g.poly(o.poly).stroke({ width: 2.5, color: 0x38bdf8, alpha: 0.45 });
      } else {
        g.rect(o.x, o.y, o.w, o.h).stroke({ width: 7, color: 0x475569 });
        g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.5, color: 0x38bdf8, alpha: 0.45 });
      }
    }

    // Draw obstacles (buildings, walls, vehicles, water, rail viaducts, red brick, cylinder towers, shrines)
    for (const o of this.map.obstacles) {
      this.drawObstacle(g, o);
    }

    // Draw local insider landmarks on ground/rooftop edges
    if (this.map.landmarks) {
      for (const lm of this.map.landmarks) {
        this.drawLandmark(this.landmarkLayer, lm);
      }
    }

    // Top-down Swan Boats floating on Inokashira Pond
    if (theme?.swanBoats) {
      const lg = this.landmarkLayer;
      for (const sb of theme.swanBoats) {
        const c = Math.cos(sb.angle);
        const s = Math.sin(sb.angle);
        const px = (lx: number, ly: number) => sb.x + lx * c - ly * s;
        const py = (lx: number, ly: number) => sb.y + lx * s + ly * c;
        // Soft water ripple halo
        lg.circle(sb.x, sb.y, 17).fill({ color: 0x38bdf8, alpha: 0.14 });
        lg.circle(sb.x, sb.y, 15).stroke({ width: 1.2, color: 0x7dd3fc, alpha: 0.36 });
        // Hull & wings (white fiberglass)
        lg.poly([
          px(-12, -7),
          px(8, -8),
          px(13, 0),
          px(8, 8),
          px(-12, 7),
          px(-15, 0),
        ]).fill({ color: 0xf1f5f9, alpha: 0.94 });
        lg.poly([
          px(-12, -7),
          px(8, -8),
          px(13, 0),
          px(8, 8),
          px(-12, 7),
          px(-15, 0),
        ]).stroke({ width: 1.2, color: 0x94a3b8 });
        // Cockpit recess
        lg.circle(px(-3, 0), py(-3, 0), 5.2).fill({ color: 0x1e293b, alpha: 0.85 });
        // Swan neck + orange beak
        lg.circle(px(9, 0), py(9, 0), 3.4).fill({ color: 0xffffff });
        lg.circle(px(13, 0), py(13, 0), 2.0).fill({ color: 0xf97316 });
      }
    }

    // 1F street-facing storefront canopies/awnings for multi-tenant buildings (建物 ≠ テナント)
    // Convention: (x1,y1)->(x2,y2) runs CW along the building facade; outward normal is (uy, -ux)
    if (theme?.storefrontSigns) {
      const lg = this.landmarkLayer;
      for (const ss of theme.storefrontSigns) {
        const dx = ss.x2 - ss.x1;
        const dy = ss.y2 - ss.y1;
        const len = Math.hypot(dx, dy);
        if (len < 12) continue;
        const ux = dx / len;
        const uy = dy / len;
        const depth = ss.depth ?? 11;
        const nx = uy * depth;
        const ny = -ux * depth;
        const quad = [
          ss.x1,
          ss.y1,
          ss.x2,
          ss.y2,
          ss.x2 + nx,
          ss.y2 + ny,
          ss.x1 + nx,
          ss.y1 + ny,
        ];
        lg.poly(quad).fill({ color: ss.color, alpha: 0.78 });
        lg.poly(quad).stroke({ width: 1.2, color: 0xf8fafc, alpha: 0.55 });
        if (ss.label) {
          const t = new Text({
            text: ss.label,
            style: {
              fontFamily: '"Noto Sans JP", sans-serif',
              fontSize: 10.5,
              fontWeight: '700',
              fill: 0xf8fafc,
              letterSpacing: 1,
              dropShadow: { alpha: 0.85, blur: 2, color: 0x05080e, distance: 0 },
            },
          });
          t.alpha = 0.9;
          t.anchor.set(0.5);
          t.position.set((ss.x1 + ss.x2) / 2 + nx * 0.55, (ss.y1 + ss.y2) / 2 + ny * 0.55);
          let rot = Math.atan2(dy, dx);
          if (rot > Math.PI / 2) rot -= Math.PI;
          if (rot < -Math.PI / 2) rot += Math.PI;
          t.rotation = rot;
          this.container.addChild(t);
        }
      }
    }

    // Continuous overhead elevated railway canopies (JR viaduct over Atre/guards, Keio over intersections)
    if (theme?.overheadTrackCanopies) {
      const ag = this.arcadeOverlay;
      for (const oc of theme.overheadTrackCanopies) {
        if (oc.points.length < 6) continue;
        ag.poly(oc.points).fill({ color: oc.color ?? 0x1e2530, alpha: 0.28 });
        ag.poly(oc.points).stroke({ width: 2.6, color: 0x94a3b8, alpha: 0.58 });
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
            .stroke({ width: 2, color: 0x64748b, alpha: 0.28 });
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
              .stroke({ width: 1.8, color: railCol, alpha: 0.52 });
          }
        }
      }
    }

    // Glowing red paper lantern strings (赤提灯) across Harmonica Yokocho & Iseya
    if (theme?.lanternStrings) {
      const ag = this.arcadeOverlay;
      for (const ls of theme.lanternStrings) {
        const col = ls.color ?? 0xef4444;
        const count = ls.count ?? 5;
        ag.moveTo(ls.x1, ls.y1)
          .lineTo(ls.x2, ls.y2)
          .stroke({ width: 1.2, color: 0x1e293b, alpha: 0.78 });
        for (let i = 1; i <= count; i++) {
          const t = i / (count + 1);
          const lx = ls.x1 + (ls.x2 - ls.x1) * t;
          const ly = ls.y1 + (ls.y2 - ls.y1) * t;
          ag.circle(lx, ly, 10).fill({ color: col, alpha: 0.16 });
          ag.circle(lx, ly, 4.2).fill({ color: col, alpha: 0.92 });
          ag.circle(lx, ly, 1.8).fill({ color: 0xfef08a, alpha: 0.95 });
        }
      }
    }

    // Draw semi-transparent covered shopping arcades & angled polyArcades (e.g. Dia-gai 3-branch)
    if (theme?.arcades) {
      const ag = this.arcadeOverlay;
      for (const ac of theme.arcades) {
        const { x, y, w, h } = ac.rect;
        ag.rect(x, y, w, h).fill({ color: ac.roofColor, alpha: 0.13 });
        ag.rect(x, y, w, h).stroke({ width: 2.5, color: ac.ribColor, alpha: 0.52 });
        if (h >= w) {
          ag.moveTo(x + w / 2, y)
            .lineTo(x + w / 2, y + h)
            .stroke({ width: 2, color: ac.ribColor, alpha: 0.42 });
          for (let ry = y + 24; ry < y + h; ry += 52) {
            ag.moveTo(x, ry)
              .lineTo(x + w, ry)
              .stroke({ width: 1.5, color: ac.ribColor, alpha: 0.34 });
          }
        } else {
          ag.moveTo(x, y + h / 2)
            .lineTo(x + w, y + h / 2)
            .stroke({ width: 2, color: ac.ribColor, alpha: 0.42 });
          for (let rx = x + 24; rx < x + w; rx += 52) {
            ag.moveTo(rx, y)
              .lineTo(rx, y + h)
              .stroke({ width: 1.5, color: ac.ribColor, alpha: 0.34 });
          }
        }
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
          t.alpha = 0.56;
          t.anchor.set(0.5);
          t.position.set(x + w / 2, y + h / 2);
          if (h > w * 1.8) {
            t.rotation = -Math.PI / 2;
          }
          this.container.addChild(t);
        }
      }
    }

    if (theme?.polyArcades) {
      const ag = this.arcadeOverlay;
      for (const ac of theme.polyArcades) {
        if (ac.points.length < 6) continue;
        ag.poly(ac.points).fill({ color: ac.roofColor, alpha: 0.14 });
        ag.poly(ac.points).stroke({ width: 2.5, color: ac.ribColor, alpha: 0.56 });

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
          .stroke({ width: 2, color: ac.ribColor, alpha: 0.44 });
        for (let d = minP + 26; d < maxP - 18; d += 52) {
          const rx = cx + ux * d;
          const ry = cy + uy * d;
          ag.moveTo(rx - nx * halfW, ry - ny * halfW)
            .lineTo(rx + nx * halfW, ry + ny * halfW)
            .stroke({ width: 1.5, color: ac.ribColor, alpha: 0.34 });
        }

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
          t.alpha = 0.6;
          t.anchor.set(0.5);
          t.position.set(cx, cy);
          let rot = ac.axisAngle;
          if (rot > Math.PI / 2) rot -= Math.PI;
          if (rot < -Math.PI / 2) rot += Math.PI;
          t.rotation = rot;
          this.container.addChild(t);
        }
      }
    }
  }

  private drawLandmark(g: Graphics, lm: MapLandmark): void {
    const r = lm.radius;
    const col = lm.color ?? 0xfbbf24;

    if (lm.kind === 'statue') {
      g.circle(lm.x, lm.y, r).fill({ color: 0x334155, alpha: 0.85 });
      g.circle(lm.x, lm.y, r).stroke({ width: 2, color: 0x94a3b8 });
      g.circle(lm.x, lm.y, r * 0.48).fill({ color: col });
      g.circle(lm.x, lm.y, r * 0.22).fill({ color: 0xfef3c7 });
    } else if (lm.kind === 'clock_tower') {
      g.circle(lm.x, lm.y, r).fill({ color: 0x1e293b });
      g.circle(lm.x, lm.y, r).stroke({ width: 3.5, color: 0xfbbf24 });
      g.circle(lm.x, lm.y, r * 0.72).fill({ color: 0xf8fafc, alpha: 0.9 });
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        g.moveTo(lm.x + Math.cos(a) * r * 0.56, lm.y + Math.sin(a) * r * 0.56)
          .lineTo(lm.x + Math.cos(a) * r * 0.68, lm.y + Math.sin(a) * r * 0.68)
          .stroke({ width: 1.5, color: 0x0f172a });
      }
      g.moveTo(lm.x, lm.y)
        .lineTo(lm.x, lm.y - r * 0.45)
        .stroke({ width: 2.2, color: 0x0f172a });
      g.moveTo(lm.x, lm.y)
        .lineTo(lm.x + r * 0.34, lm.y + r * 0.14)
        .stroke({ width: 2, color: 0xb91c1c });
    } else if (lm.kind === 'torii') {
      g.rect(lm.x - r, lm.y - 6, r * 2, 12).fill({ color: 0xef4444 });
      g.rect(lm.x - r - 8, lm.y - 11, r * 2 + 16, 6).fill({ color: 0x991b1b });
      g.circle(lm.x - r * 0.68, lm.y, 7).fill({ color: 0xfca5a5 });
      g.circle(lm.x + r * 0.68, lm.y, 7).fill({ color: 0xfca5a5 });
    } else if (lm.kind === 'parasol') {
      g.circle(lm.x + 4, lm.y + 5, r).fill({ color: 0x06090e, alpha: 0.42 });
      g.circle(lm.x, lm.y, r).fill({ color: 0xf1f5f9, alpha: 0.85 });
      g.circle(lm.x, lm.y, r).stroke({ width: 2, color: col });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        g.moveTo(lm.x, lm.y)
          .lineTo(lm.x + Math.cos(a) * r, lm.y + Math.sin(a) * r)
          .stroke({ width: 1.2, color: 0x94a3b8 });
      }
      g.circle(lm.x, lm.y, 4).fill({ color: col });
    } else if (lm.kind === 'queue_cones') {
      for (let i = -2; i <= 2; i++) {
        g.circle(lm.x + i * 18, lm.y - 12, 4.5).fill({ color: 0xff541c });
        g.circle(lm.x + i * 18, lm.y + 12, 4.5).fill({ color: 0xff541c });
      }
      g.moveTo(lm.x - 36, lm.y - 12)
        .lineTo(lm.x + 36, lm.y - 12)
        .stroke({ width: 1.5, color: 0xfbbf24, alpha: 0.8 });
      g.moveTo(lm.x - 36, lm.y + 12)
        .lineTo(lm.x + 36, lm.y + 12)
        .stroke({ width: 1.5, color: 0xfbbf24, alpha: 0.8 });
    } else if (lm.kind === 'catenary_arch') {
      g.rect(lm.x - 6, lm.y - r, 12, r * 2).fill({ color: 0x334155 });
      g.rect(lm.x - 6, lm.y - r, 12, r * 2).stroke({ width: 1.8, color: 0x2ec4b6 });
      g.rect(lm.x - 10, lm.y - r - 6, 20, 12).fill({ color: 0x2ec4b6, alpha: 0.8 });
      g.rect(lm.x - 10, lm.y + r - 6, 20, 12).fill({ color: 0x2ec4b6, alpha: 0.8 });
    } else if (lm.kind === 'fountain') {
      g.circle(lm.x, lm.y, r).fill({ color: 0x0c4a6e, alpha: 0.85 });
      g.circle(lm.x, lm.y, r).stroke({ width: 3, color: 0x94a3b8 });
      g.circle(lm.x, lm.y, r * 0.65).stroke({ width: 1.8, color: 0x7dd3fc, alpha: 0.72 });
      g.circle(lm.x, lm.y, r * 0.34).stroke({ width: 1.8, color: 0xe0f2fe, alpha: 0.85 });
      g.circle(lm.x, lm.y, 6).fill({ color: 0xffffff, alpha: 0.9 });
    } else if (lm.kind === 'godzilla') {
      g.circle(lm.x, lm.y, r).fill({ color: 0x181c22 });
      g.circle(lm.x, lm.y, r).stroke({ width: 2.5, color: 0x38bdf8, alpha: 0.75 });
      g.poly([
        lm.x - 18,
        lm.y - 6,
        lm.x - 6,
        lm.y - 26,
        lm.x + 6,
        lm.y - 8,
        lm.x + 18,
        lm.y - 22,
        lm.x + 22,
        lm.y - 2,
      ]).fill({ color: 0x38bdf8, alpha: 0.7 });
      g.circle(lm.x - 10, lm.y + 10, 4).fill({ color: 0xff4d4d });
      g.circle(lm.x + 10, lm.y + 10, 4).fill({ color: 0xff4d4d });
    }

    if (lm.label) {
      const t = new Text({
        text: lm.label,
        style: {
          fontFamily: '"Noto Sans JP", sans-serif',
          fontSize: 12,
          fontWeight: '700',
          fill: col,
          letterSpacing: 1.5,
        },
      });
      t.alpha = 0.64;
      t.anchor.set(0.5);
      t.position.set(lm.x, lm.y + r + 14);
      this.container.addChild(t);
    }
  }

  private addFloorLabel(text: string, x: number, y: number, color: number, size = 18): void {
    const lbl = new Text({
      text,
      style: {
        fontFamily: '"Noto Sans JP", sans-serif',
        fontSize: size,
        fontWeight: '700',
        fill: color,
        letterSpacing: 3,
      },
    });
    lbl.alpha = 0.36;
    lbl.anchor.set(0.5);
    lbl.position.set(x, y);
    this.container.addChild(lbl);
  }

  private drawObstacle(g: Graphics, o: MapObstacle): void {
    const hasPoly = Boolean(o.poly && o.poly.length >= 6);
    if (o.kind === 'building' || o.kind === 'red_brick' || o.kind === 'shrine') {
      const rim = o.kind === 'red_brick' ? 0xd97706 : o.kind === 'shrine' ? 0xef4444 : 0x475569;
      if (hasPoly && o.poly) {
        const aoPts = o.poly.map((v, idx) => (idx % 2 === 0 ? v + 3 : v + 4));
        g.poly(aoPts).fill({ color: 0x04070c, alpha: 0.36 });
        g.poly(o.poly).fill({ color: 0x0f151e });
        g.poly(o.poly).stroke({ width: 2.2, color: rim, alpha: 0.72 });
      } else {
        // Ground ambient-occlusion foundation footprint (extruded walls & roof drawn by Building25DRenderer)
        g.rect(o.x - 6, o.y - 6, o.w + 12, o.h + 12).fill({ color: 0x04070c, alpha: 0.36 });
        g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x0f151e });
        g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.2, color: rim, alpha: 0.72 });
        if (o.kind === 'building' && o.w >= 180 && ((Math.round(o.x + o.y) / 10) | 0) % 3 === 0) {
          const vx = o.x + Math.min(o.w - 38, 42);
          const vy = o.y + o.h;
          g.rect(vx, vy, 22, 9).fill({ color: 0x1e293b });
          g.rect(vx + 2, vy + 2, 8, 5).fill({ color: 0xe0f2fe, alpha: 0.92 });
          g.rect(vx + 12, vy + 2, 8, 5).fill({ color: 0xf87171, alpha: 0.9 });
        }
      }
    } else if (o.kind === 'water') {
      if (hasPoly && o.poly) {
        // Stone embankment rim + shallow shelf + deep pond water
        g.poly(o.poly).stroke({ width: 10, color: 0x334155, alpha: 0.72 });
        g.poly(o.poly).fill({ color: 0x0a2538 });
        g.poly(o.poly).stroke({ width: 4.5, color: 0x0e4f6e, alpha: 0.52 });
        // Subtle horizontal ripples clipped cleanly inside the organic pond polygon
        for (let wy = o.y + 24; wy < o.y + o.h - 20; wy += 34) {
          for (let wx = o.x + 20; wx < o.x + o.w - 60; wx += 90) {
            if (pointInPolygon(wx + 24, wy, o.poly) && pointInPolygon(wx, wy, o.poly) && pointInPolygon(wx + 48, wy, o.poly)) {
              g.moveTo(wx, wy)
                .lineTo(wx + 48, wy)
                .stroke({ width: 1.4, color: 0x38bdf8, alpha: 0.24 });
            }
          }
        }
      } else {
        g.rect(o.x - 4, o.y - 4, o.w + 8, o.h + 8).stroke({ width: 6, color: 0x334155, alpha: 0.65 });
        g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x0a2538 });
        g.rect(o.x, o.y, o.w, o.h).stroke({ width: 3.5, color: 0x0e4f6e, alpha: 0.45 });
        for (let wy = o.y + 22; wy < o.y + o.h - 16; wy += 32) {
          g.moveTo(o.x + 16, wy)
            .lineTo(o.x + o.w - 16, wy)
            .stroke({ width: 1.4, color: 0x38bdf8, alpha: 0.22 });
        }
      }
      this.addObstacleLabel(o, 0x7dd3fc);
    } else if (o.kind === 'rail_viaduct') {
      if (hasPoly && o.poly) {
        const shPts = o.poly.map((v, idx) => (idx % 2 === 0 ? v + 6 : v + 8));
        g.poly(shPts).fill({ color: 0x06090e, alpha: 0.52 });
        g.poly(o.poly).fill({ color: 0x1b2029 });
        g.poly(o.poly).stroke({ width: 3, color: 0x64748b });
        const ang = o.trackAngle ?? 0;
        const ux = Math.cos(ang);
        const uy = Math.sin(ang);
        const nx = -uy;
        const ny = ux;
        let cx = 0;
        let cy = 0;
        const vCount = o.poly.length / 2;
        for (let i = 0; i < o.poly.length; i += 2) {
          cx += o.poly[i];
          cy += o.poly[i + 1];
        }
        cx /= vCount;
        cy /= vCount;
        let minP = Infinity;
        let maxP = -Infinity;
        let minN = Infinity;
        let maxN = -Infinity;
        for (let i = 0; i < o.poly.length; i += 2) {
          const dx = o.poly[i] - cx;
          const dy = o.poly[i + 1] - cy;
          const dp = dx * ux + dy * uy;
          const dn = dx * nx + dy * ny;
          if (dp < minP) minP = dp;
          if (dp > maxP) maxP = dp;
          if (dn < minN) minN = dn;
          if (dn > maxN) maxN = dn;
        }
        const halfW = Math.max(18, (maxN - minN) * 0.44);
        for (let d = minP + 16; d < maxP - 12; d += 22) {
          const tx = cx + ux * d;
          const ty = cy + uy * d;
          g.moveTo(tx - nx * halfW, ty - ny * halfW)
            .lineTo(tx + nx * halfW, ty + ny * halfW)
            .stroke({ width: 4, color: 0x475569, alpha: 0.72 });
        }
        for (const frac of [-0.52, -0.26, 0.26, 0.52]) {
          const off = halfW * frac;
          g.moveTo(cx + ux * (minP + 6) + nx * off, cy + uy * (minP + 6) + ny * off)
            .lineTo(cx + ux * (maxP - 6) + nx * off, cy + uy * (maxP - 6) + ny * off)
            .stroke({ width: 2, color: 0xcbd5e1, alpha: 0.75 });
        }
      } else {
        g.rect(o.x + 8, o.y + 10, o.w, o.h).fill({ color: 0x06090e, alpha: 0.55 });
        g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x1b2029 });
        g.rect(o.x, o.y, o.w, o.h).stroke({ width: 3, color: 0x64748b });
        if (o.w >= o.h) {
          for (let tx = o.x + 16; tx < o.x + o.w - 12; tx += 22) {
            g.rect(tx, o.y + 16, 4, o.h - 32).fill({ color: 0x475569, alpha: 0.72 });
          }
          for (const frac of [0.24, 0.36, 0.64, 0.76]) {
            g.moveTo(o.x + 6, o.y + o.h * frac)
              .lineTo(o.x + o.w - 6, o.y + o.h * frac)
              .stroke({ width: 2, color: 0xcbd5e1, alpha: 0.75 });
          }
        } else {
          for (let ty = o.y + 16; ty < o.y + o.h - 12; ty += 22) {
            g.rect(o.x + 16, ty, o.w - 32, 4).fill({ color: 0x475569, alpha: 0.72 });
          }
          for (const frac of [0.24, 0.36, 0.64, 0.76]) {
            g.moveTo(o.x + o.w * frac, o.y + 6)
              .lineTo(o.x + o.w * frac, o.y + o.h - 6)
              .stroke({ width: 2, color: 0xcbd5e1, alpha: 0.75 });
          }
        }
      }
      this.addObstacleLabel(o, 0xe2e8f0);
    } else if (o.kind === 'cylinder_tower') {
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      const rad = Math.min(o.w, o.h) / 2;
      g.circle(cx, cy, rad + 6).fill({ color: 0x04070c, alpha: 0.38 });
      g.circle(cx, cy, rad).fill({ color: 0x101722 });
      g.circle(cx, cy, rad).stroke({ width: 2.5, color: 0xf43f5e, alpha: 0.72 });
    } else if (o.kind === 'wall') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x141b26 });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.5, color: 0x64748b });
    } else if (o.kind === 'riot_van') {
      g.roundRect(o.x + 4, o.y + 6, o.w, o.h, 6).fill({ color: 0x06090e, alpha: 0.56 });
      g.roundRect(o.x, o.y, o.w, o.h, 6).fill({ color: 0x1e314e });
      g.roundRect(o.x, o.y, o.w, o.h, 6).stroke({ width: 2, color: 0x93c5fd, alpha: 0.88 });
      if (o.w > o.h) {
        g.rect(o.x + 14, o.y + 11, o.w - 28, o.h - 22).fill({ color: 0x2b4366 });
        g.rect(o.x + 6, o.y + 8, 8, o.h - 16).fill({ color: 0x0f172a });
        g.rect(o.x + o.w - 8, o.y + 10, 4, 8).fill({ color: 0xfef3c7 });
        g.rect(o.x + o.w - 8, o.y + o.h - 18, 4, 8).fill({ color: 0xfef3c7 });
        g.rect(o.x + o.w * 0.45, o.y + 6, 16, o.h - 12).fill({ color: 0x0b1017 });
      } else {
        g.rect(o.x + 11, o.y + 14, o.w - 22, o.h - 28).fill({ color: 0x2b4366 });
        g.rect(o.x + 8, o.y + 6, o.w - 16, 8).fill({ color: 0x0f172a });
        g.rect(o.x + 10, o.y + o.h - 8, 8, 4).fill({ color: 0xfef3c7 });
        g.rect(o.x + o.w - 18, o.y + o.h - 8, 8, 4).fill({ color: 0xfef3c7 });
        g.rect(o.x + 6, o.y + o.h * 0.45, o.w - 12, 16).fill({ color: 0x0b1017 });
      }
    } else if (o.kind === 'car') {
      g.roundRect(o.x + 4, o.y + 5, o.w, o.h, 8).fill({ color: 0x06090e, alpha: 0.52 });
      g.roundRect(o.x, o.y, o.w, o.h, 8).fill({ color: 0x3a4657 });
      g.roundRect(o.x, o.y, o.w, o.h, 8).stroke({ width: 1.5, color: 0x7c8b9e });
      g.roundRect(o.x + 16, o.y + 8, o.w - 32, o.h - 16, 4).fill({ color: 0x161f2b });
      g.roundRect(o.x + 28, o.y + 11, o.w - 56, o.h - 22, 3).fill({ color: 0x475569 });
      g.rect(o.x + o.w - 5, o.y + 7, 4, 8).fill({ color: 0xfef08a, alpha: 0.78 });
      g.rect(o.x + o.w - 5, o.y + o.h - 15, 4, 8).fill({ color: 0xfef08a, alpha: 0.78 });
      g.rect(o.x + 1, o.y + 8, 3, 7).fill({ color: 0xef4444, alpha: 0.85 });
      g.rect(o.x + 1, o.y + o.h - 15, 3, 7).fill({ color: 0xef4444, alpha: 0.85 });
    } else if (o.kind === 'barricade') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x4d371a });
      for (let bx = o.x; bx < o.x + o.w; bx += 22) {
        g.rect(bx, o.y + 2, 10, o.h - 4).fill({ color: 0xfbbf24, alpha: 0.88 });
      }
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 1.5, color: 0x92400e });
    } else if (o.kind === 'gate_pillar') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x4f1717 });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.5, color: 0xf87171 });
    } else if (o.kind === 'counter') {
      g.roundRect(o.x + 2, o.y + 3, o.w, o.h, 3).fill({ color: 0x05080d, alpha: 0.44 });
      g.roundRect(o.x, o.y, o.w, o.h, 3).fill({ color: o.wallColor ?? 0x243244 });
      g.roundRect(o.x, o.y, o.w, o.h, 3).stroke({ width: 1.6, color: o.signColor ?? 0x7dd3fc, alpha: 0.85 });
      if (o.w > 12 && o.h > 12) {
        g.rect(o.x + 4, o.y + 4, o.w - 8, o.h - 8).fill({ color: o.roofColor ?? 0x38bdf8, alpha: 0.3 });
      }
    } else if (o.kind === 'pillar') {
      g.rect(o.x + 3, o.y + 4, o.w, o.h).fill({ color: 0x04070c, alpha: 0.52 });
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x1e293b });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.2, color: 0x94a3b8 });
      const pad = Math.max(3, Math.min(o.w, o.h) * 0.22);
      g.rect(o.x + pad, o.y + pad, Math.max(2, o.w - pad * 2), Math.max(2, o.h - pad * 2)).stroke({
        width: 1.1,
        color: 0x475569,
        alpha: 0.8,
      });
    } else if (o.kind === 'bus') {
      const bodyCol = o.wallColor ?? 0xd8dfd8;
      const stripeCol = o.signColor ?? 0x059669;
      g.roundRect(o.x + 5, o.y + 7, o.w, o.h, 7).fill({ color: 0x05080d, alpha: 0.56 });
      g.roundRect(o.x, o.y, o.w, o.h, 7).fill({ color: bodyCol });
      g.roundRect(o.x, o.y, o.w, o.h, 7).stroke({ width: 2, color: stripeCol, alpha: 0.95 });
      if (o.w >= o.h) {
        g.rect(o.x + 6, o.y + 5, o.w - 12, 4).fill({ color: stripeCol, alpha: 0.9 });
        g.rect(o.x + 6, o.y + o.h - 9, o.w - 12, 4).fill({ color: stripeCol, alpha: 0.9 });
        g.rect(o.x + o.w - 14, o.y + 7, 9, o.h - 14).fill({ color: 0x0f172a });
        g.rect(o.x + 6, o.y + 7, 6, o.h - 14).fill({ color: 0x1e293b });
        // Roof AC units
        g.rect(o.x + o.w * 0.26, o.y + o.h * 0.28, o.w * 0.18, o.h * 0.44).fill({ color: 0x94a3b8 });
        g.rect(o.x + o.w * 0.54, o.y + o.h * 0.28, o.w * 0.18, o.h * 0.44).fill({ color: 0x94a3b8 });
        g.rect(o.x + o.w - 4, o.y + 6, 3, 7).fill({ color: 0xfef08a });
        g.rect(o.x + o.w - 4, o.y + o.h - 13, 3, 7).fill({ color: 0xfef08a });
        g.rect(o.x + 1, o.y + 6, 3, 7).fill({ color: 0xef4444 });
        g.rect(o.x + 1, o.y + o.h - 13, 3, 7).fill({ color: 0xef4444 });
      } else {
        g.rect(o.x + 5, o.y + 6, 4, o.h - 12).fill({ color: stripeCol, alpha: 0.9 });
        g.rect(o.x + o.w - 9, o.y + 6, 4, o.h - 12).fill({ color: stripeCol, alpha: 0.9 });
        g.rect(o.x + 7, o.y + 5, o.w - 14, 9).fill({ color: 0x0f172a });
        g.rect(o.x + 7, o.y + o.h - 12, o.w - 14, 6).fill({ color: 0x1e293b });
        g.rect(o.x + o.w * 0.28, o.y + o.h * 0.26, o.w * 0.44, o.h * 0.18).fill({ color: 0x94a3b8 });
        g.rect(o.x + o.w * 0.28, o.y + o.h * 0.54, o.w * 0.44, o.h * 0.18).fill({ color: 0x94a3b8 });
      }
    }
  }

  private addObstacleLabel(o: MapObstacle, color: number): void {
    if (!o.label) return;
    let lx = o.x + o.w / 2;
    let ly = o.y + o.h / 2;
    if (o.poly && o.poly.length >= 6) {
      let sx = 0;
      let sy = 0;
      const vCount = o.poly.length / 2;
      for (let i = 0; i < o.poly.length; i += 2) {
        sx += o.poly[i];
        sy += o.poly[i + 1];
      }
      lx = sx / vCount;
      ly = sy / vCount;
    }
    const t = new Text({
      text: o.label,
      style: {
        fontFamily: '"Noto Sans JP", sans-serif',
        fontSize: 13,
        fontWeight: '700',
        fill: color,
        letterSpacing: 1.5,
      },
    });
    t.anchor.set(0.5);
    t.position.set(lx, ly);
    this.container.addChild(t);
  }

  update(time: number, camLeft = 0, camTop = 0, viewW = 1280, viewH = 720): void {
    const a = this.map.neonArch;
    const theme = this.map.visualTheme;
    const archFill = theme?.archColor ?? 0x991b1b;
    const archStroke = theme?.archGlowColor ?? 0xff4d4d;
    const flicker = Math.sin(time * 8.2) > -0.78 ? 0.96 : 0.48;
    this.neonGlow.clear();
    this.neonGlow
      .roundRect(a.x - 4, a.y - 4, a.w + 8, a.h + 8, 4)
      .fill({ color: archFill, alpha: 0.78 * flicker });
    this.neonGlow
      .roundRect(a.x, a.y, a.w, a.h, 3)
      .stroke({ width: 3.5, color: archStroke, alpha: flicker });
    this.archText.alpha = flicker;

    this.gsiTileLayer?.update(camLeft, camTop, viewW, viewH);

    // Animated red/blue rotating strobe bars on visible riot police vans & gentle water shimmer
    const dp = this.dynamicPropsLayer;
    dp.clear();
    const camRight = camLeft + viewW;
    const camBottom = camTop + viewH;

    // Gentle animated water ripples inside visible pond polygons
    for (const w of this.waterObstacles) {
      if (
        w.x + w.w < camLeft ||
        w.x > camRight ||
        w.y + w.h < camTop ||
        w.y > camBottom
      ) {
        continue;
      }
      const xStart = Math.max(w.x + 28, Math.floor(camLeft / 120) * 120);
      const yStart = Math.max(w.y + 28, Math.floor(camTop / 80) * 80);
      const xEnd = Math.min(w.x + w.w - 40, camRight);
      const yEnd = Math.min(w.y + w.h - 28, camBottom);
      for (let ry = yStart; ry < yEnd; ry += 80) {
        for (let rx = xStart; rx < xEnd; rx += 120) {
          const shift = Math.sin(time * 0.9 + rx * 0.015 + ry * 0.02) * 14;
          const sx = rx + shift;
          const alpha = 0.14 + 0.12 * Math.sin(time * 1.4 + rx * 0.021 - ry * 0.017);
          if (w.poly && w.poly.length >= 6) {
            if (!pointInPolygon(sx, ry, w.poly) || !pointInPolygon(sx + 34, ry, w.poly)) continue;
          }
          dp.moveTo(sx, ry)
            .lineTo(sx + 34, ry)
            .stroke({ width: 1.5, color: 0x7dd3fc, alpha });
        }
      }
    }

    const strobe = Math.sin(time * 11) > 0;
    for (const v of this.riotVans) {
      if (
        v.x + v.w + 140 < camLeft ||
        v.x - 140 > camRight ||
        v.y + v.h + 140 < camTop ||
        v.y - 140 > camBottom
      ) {
        continue;
      }
      const cx = v.x + v.w / 2;
      const cy = v.y + v.h / 2;
      if (v.w > v.h) {
        dp.circle(cx - 5, cy - 10, strobe ? 18 : 6).fill({ color: 0xef4444, alpha: strobe ? 0.34 : 0.14 });
        dp.circle(cx + 5, cy + 10, !strobe ? 18 : 6).fill({ color: 0x3b82f6, alpha: !strobe ? 0.34 : 0.14 });
        dp.circle(cx, cy - 10, 4.5).fill({ color: strobe ? 0xff4d4d : 0x7f1d1d });
        dp.circle(cx, cy + 10, 4.5).fill({ color: !strobe ? 0x60a5fa : 0x1e3a8a });
      } else {
        dp.circle(cx - 10, cy - 5, strobe ? 18 : 6).fill({ color: 0xef4444, alpha: strobe ? 0.34 : 0.14 });
        dp.circle(cx + 10, cy + 5, !strobe ? 18 : 6).fill({ color: 0x3b82f6, alpha: !strobe ? 0.34 : 0.14 });
        dp.circle(cx - 10, cy, 4.5).fill({ color: strobe ? 0xff4d4d : 0x7f1d1d });
        dp.circle(cx + 10, cy, 4.5).fill({ color: !strobe ? 0x60a5fa : 0x1e3a8a });
      }
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.gsiTileLayer?.destroy();
    this.gsiTileLayer = null;
  }
}
