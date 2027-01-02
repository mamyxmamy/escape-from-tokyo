import { Container, Graphics } from 'pixi.js';
import { pointInObstacle, pointInPolygon, type KabukichoMapData } from '../game/KabukichoMap';
import type { RaidWorld } from '../game/RaidWorld';
import { ShelterGeometry, type LineSegment2D, type ShelterRegion } from '../game/ShelterGeometry';

interface Puddle {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  seed: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface SplashRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxR: number;
}

interface EmberAsh {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  isEmber: boolean;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Post-rain Tokyo atmosphere system:
 * - puddleContainer (world-space): dark glossy wet puddles reflecting nearby streetlamps,
 *   station neon arches, police strobes, explosions, and extraction beacons.
 * - weatherContainer (screen-space): diagonal night drizzle, ground raindrop ripples,
 *   and drifting urban ash / glowing ember particles.
 */
export class AtmosphereRenderer {
  readonly puddleContainer = new Container();
  readonly weatherContainer = new Container();

  private puddleGraphics = new Graphics();
  private weatherGraphics = new Graphics();
  private puddles: Puddle[] = [];
  private raindrops: RainDrop[] = [];
  private ripples: SplashRipple[] = [];
  private embers: EmberAsh[] = [];
  private visibleShelters: ShelterRegion[] = [];
  private clippedSegments: LineSegment2D[] = [];
  private lastViewW = 1280;
  private lastViewH = 720;

  constructor(map: KabukichoMapData, viewW = 1280, viewH = 720, shelter?: ShelterGeometry) {
    this.puddleContainer.addChild(this.puddleGraphics);
    this.weatherContainer.addChild(this.weatherGraphics);
    this.lastViewW = viewW;
    this.lastViewH = viewH;

    this.generatePuddles(map, shelter ?? new ShelterGeometry(map));
    this.seedWeather(viewW, viewH);
  }

  private generatePuddles(map: KabukichoMapData, shelter: ShelterGeometry): void {
    const rng = mulberry32(Math.round(map.playerSpawn.x * 7 + map.playerSpawn.y * 13));
    const areaRatio = (map.width * map.height) / (8000 * 8000);
    const targetCount = Math.min(240, Math.max(120, Math.round(150 * areaRatio)));
    const maxAttempts = targetCount * 6;
    let attempts = 0;
    while (this.puddles.length < targetCount && attempts < maxAttempts) {
      attempts += 1;
      const x = 160 + rng() * (map.width - 320);
      const y = 160 + rng() * (map.height - 320);
      const rx = 24 + rng() * 44;
      const ry = 14 + rng() * 24;

      let blocked = false;
      if (shelter.isPointSheltered(x, y)) {
        blocked = true;
      }
      if (!blocked && map.visualTheme?.parks) {
        for (const pk of map.visualTheme.parks) {
          if (pointInPolygon(x, y, pk.points)) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked && map.visualTheme?.interiors) {
        for (const iz of map.visualTheme.interiors) {
          const r = iz.rect;
          if (x + rx > r.x && x - rx < r.x + r.w && y + ry > r.y && y - ry < r.y + r.h) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        for (const o of map.obstacles) {
          if (x + rx > o.x - 10 && x - rx < o.x + o.w + 10 && y + ry > o.y - 10 && y - ry < o.y + o.h + 10) {
            if (!o.poly || pointInObstacle({ x, y }, o)) {
              blocked = true;
              break;
            }
          }
        }
      }
      if (!blocked) {
        this.puddles.push({ x, y, rx, ry, rot: rng() * Math.PI, seed: rng() });
      }
    }
  }

  private seedWeather(viewW: number, viewH: number): void {
    const rng = mulberry32(80802);
    this.raindrops = Array.from({ length: 64 }, () => ({
      x: rng() * (viewW + 180),
      y: rng() * viewH,
      len: 16 + rng() * 22,
      speed: 520 + rng() * 260,
      alpha: 0.08 + rng() * 0.14,
    }));

    this.ripples = Array.from({ length: 18 }, () => ({
      x: rng() * viewW,
      y: rng() * viewH,
      age: rng() * 0.9,
      maxAge: 0.55 + rng() * 0.45,
      maxR: 6 + rng() * 7,
    }));

    this.embers = Array.from({ length: 26 }, () => ({
      x: rng() * viewW,
      y: rng() * viewH,
      vx: -14 + rng() * 28,
      vy: -(16 + rng() * 26),
      size: 1.2 + rng() * 2.0,
      phase: rng() * Math.PI * 2,
      isEmber: rng() > 0.58,
    }));
  }

  update(
    world: RaidWorld,
    camLeft: number,
    camTop: number,
    viewW: number,
    viewH: number,
    dt: number,
    time: number
  ): void {
    this.lastViewW = viewW;
    this.lastViewH = viewH;

    // 1. World-space glossy rain puddles with dynamic neon reflections
    const pg = this.puddleGraphics;
    pg.clear();
    const camRight = camLeft + viewW;
    const camBottom = camTop + viewH;
    const archCx = world.map.neonArch.x + world.map.neonArch.w / 2;
    const archCy = world.map.neonArch.y + 13;
    const archCol = world.map.visualTheme?.archGlowColor ?? 0xef4444;

    for (const pd of this.puddles) {
      if (
        pd.x + pd.rx < camLeft - 20 ||
        pd.x - pd.rx > camRight + 20 ||
        pd.y + pd.ry < camTop - 20 ||
        pd.y - pd.ry > camBottom + 20
      ) {
        continue;
      }

      // Glossy dark puddle base + specular rim
      pg.ellipse(pd.x, pd.y, pd.rx, pd.ry).fill({ color: 0x060f1a, alpha: 0.52 });
      pg.ellipse(pd.x, pd.y, pd.rx * 0.92, pd.ry * 0.88).stroke({
        width: 1,
        color: 0x7dd3fc,
        alpha: 0.14,
      });

      // Pick nearest glowing color source for wet reflection shimmer
      let reflCol = 0x38bdf8;
      let reflAlpha = 0.08;
      let bestDist = 480;

      for (const sl of world.map.streetLights) {
        const d = Math.hypot(sl.x - pd.x, sl.y - pd.y);
        if (d < bestDist) {
          bestDist = d;
          reflCol = sl.color;
          reflAlpha = 0.18 * (1 - d / 480);
        }
      }

      const dArch = Math.hypot(archCx - pd.x, archCy - pd.y);
      if (dArch < 520 && dArch < bestDist) {
        bestDist = dArch;
        reflCol = archCol;
        reflAlpha = 0.24 * (1 - dArch / 520);
      }

      for (const ep of world.extractionPoints) {
        const dEx = Math.hypot(ep.x - pd.x, ep.y - pd.y);
        if (dEx < 520) {
          reflCol = 0x34d399;
          reflAlpha = 0.26 * (1 - dEx / 520);
        }
      }

      for (const ex of world.explosions) {
        const dBl = Math.hypot(ex.x - pd.x, ex.y - pd.y);
        if (dBl < 460) {
          reflCol = ex.color;
          reflAlpha = Math.max(reflAlpha, 0.42 * (1 - ex.age / ex.maxAge));
        }
      }

      const shimmer = 0.72 + 0.28 * Math.sin(time * 4.5 + pd.seed * 12);
      pg.ellipse(pd.x + Math.sin(time * 1.6 + pd.seed * 7) * 3, pd.y, pd.rx * 0.62, pd.ry * 0.42).fill({
        color: reflCol,
        alpha: reflAlpha * shimmer,
      });
    }

    // 2. Screen-space drizzle rain, ground ripples, and floating ash / ember motes
    const wg = this.weatherGraphics;
    wg.clear();

    const hasShelterMask = world.shelter.rainMaskRegions.length > 0;
    if (hasShelterMask) {
      world.shelter.getVisibleRainMaskRegions(camLeft, camTop, viewW, viewH, this.visibleShelters);
    } else {
      this.visibleShelters.length = 0;
    }

    const dxRain = -0.22;
    for (const rd of this.raindrops) {
      if (dt > 0) {
        rd.x += rd.speed * dxRain * dt;
        rd.y += rd.speed * dt;
        if (rd.y > viewH + 24 || rd.x < -40) {
          rd.y = -20 - Math.random() * 60;
          rd.x = Math.random() * (viewW + 220);
        }
      }
      const x1 = rd.x + rd.len * dxRain;
      const y1 = rd.y + rd.len;
      if (this.visibleShelters.length === 0) {
        wg.moveTo(rd.x, rd.y)
          .lineTo(x1, y1)
          .stroke({ width: 1.1, color: 0xcbe8f6, alpha: rd.alpha });
      } else {
        world.shelter.clipSegmentOutside(
          camLeft + rd.x,
          camTop + rd.y,
          camLeft + x1,
          camTop + y1,
          this.visibleShelters,
          this.clippedSegments
        );
        for (let si = 0; si < this.clippedSegments.length; si++) {
          const seg = this.clippedSegments[si];
          wg.moveTo(seg.x0 - camLeft, seg.y0 - camTop)
            .lineTo(seg.x1 - camLeft, seg.y1 - camTop)
            .stroke({ width: 1.1, color: 0xcbe8f6, alpha: rd.alpha });
        }
      }
    }

    for (const rp of this.ripples) {
      if (dt > 0) {
        rp.age += dt;
        if (rp.age >= rp.maxAge) {
          rp.age = 0;
          rp.x = Math.random() * viewW;
          rp.y = Math.random() * viewH;
        }
      }
      if (
        this.visibleShelters.length > 0 &&
        world.shelter.isPointSheltered(camLeft + rp.x, camTop + rp.y, this.visibleShelters)
      ) {
        continue;
      }
      const prog = rp.age / rp.maxAge;
      const r = 1.5 + prog * rp.maxR;
      wg.ellipse(rp.x, rp.y, r, r * 0.56).stroke({
        width: 1,
        color: 0xbae6fd,
        alpha: (1 - prog) * 0.18,
      });
    }

    for (const em of this.embers) {
      if (dt > 0) {
        em.phase += dt * 2.4;
        em.x += (em.vx + Math.sin(em.phase) * 8) * dt;
        em.y += em.vy * dt;
        if (em.y < -12 || em.x < -20 || em.x > viewW + 20) {
          em.y = viewH + 10 + Math.random() * 20;
          em.x = Math.random() * viewW;
        }
      }
      const flick = 0.55 + 0.45 * Math.sin(em.phase * 1.9);
      wg.circle(em.x, em.y, em.size).fill({
        color: em.isEmber ? 0xfb923c : 0x94a3b8,
        alpha: (em.isEmber ? 0.34 : 0.16) * flick,
      });
    }
  }

  resize(viewW: number, viewH: number): void {
    if (viewW !== this.lastViewW || viewH !== this.lastViewH) {
      this.lastViewW = viewW;
      this.lastViewH = viewH;
      this.seedWeather(viewW, viewH);
    }
  }
}
