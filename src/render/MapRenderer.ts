import { Container, Graphics, Text } from 'pixi.js';
import type { KabukichoMapData, MapObstacle } from '../game/KabukichoMap';

export class MapRenderer {
  readonly container = new Container();
  private staticLayer = new Graphics();
  private neonGlow = new Graphics();
  private archText: Text;

  constructor(private readonly map: KabukichoMapData) {
    this.container.addChild(this.staticLayer);
    this.container.addChild(this.neonGlow);

    this.drawStaticMap();

    this.archText = new Text({
      text: map.neonArch.label,
      style: {
        fontFamily: '"Noto Sans JP", sans-serif',
        fontSize: 22,
        fontWeight: '900',
        fill: 0xfff1f2,
        letterSpacing: 6,
        dropShadow: {
          alpha: 0.9,
          blur: 10,
          color: 0xff2222,
          distance: 0,
        },
      },
    });
    this.archText.anchor.set(0.5);
    this.archText.position.set(map.neonArch.x + map.neonArch.w / 2, map.neonArch.y + 13);
    this.container.addChild(this.archText);
  }

  private drawStaticMap(): void {
    const g = this.staticLayer;

    // Brighter wet concrete base asphalt for strong mobile legibility
    g.rect(0, 0, this.map.width, this.map.height).fill({ color: 0x242d39 });

    // Sector ambient floor tints
    for (const z of this.map.zones) {
      g.rect(z.rect.x, z.rect.y, z.rect.w, z.rect.h).fill({ color: z.tint, alpha: 0.78 });
    }

    // Main asphalt roads aligned with 4000x4000 Kabukicho layout
    // Yasukuni-dori wide boulevard
    g.rect(48, 3340, this.map.width - 96, 610).fill({ color: 0x2e3947 });
    // Central Road corridor (460px wide leading straight north from neon arch)
    g.rect(1770, 2400, 460, 940).fill({ color: 0x313c4b });
    // Cinecity Square paved plaza (1350x900px)
    g.rect(1320, 1550, 1350, 900).fill({ color: 0x354254 });
    // Central north avenue from Cinecity to Okubo Park
    g.rect(1840, 1100, 320, 450).fill({ color: 0x313c4b });
    // Okubo Park quarantine courtyard (1450x920px)
    g.rect(1280, 180, 1450, 920).fill({ color: 0x233530 });

    // Subtle tile grid on Cinecity Plaza
    for (let x = 1320; x <= 2670; x += 54) {
      g.moveTo(x, 1550).lineTo(x, 2450).stroke({ width: 1, color: 0x64748b, alpha: 0.25 });
    }
    for (let y = 1550; y <= 2450; y += 54) {
      g.moveTo(1320, y).lineTo(2670, y).stroke({ width: 1, color: 0x64748b, alpha: 0.25 });
    }

    // Road lane markings on Yasukuni-dori
    for (let x = 110; x < this.map.width - 110; x += 96) {
      g.rect(x, 3630, 48, 7).fill({ color: 0xe2e8f0, alpha: 0.42 });
    }
    // Wide crosswalk south of Ichiban-gai arch
    for (let x = 1810; x < 2190; x += 28) {
      g.rect(x, 3332, 16, 54).fill({ color: 0xf1f5f9, alpha: 0.44 });
    }
    // Central road dashed yellow-amber lines
    for (let y = 2470; y < 3280; y += 84) {
      g.rect(1996, y, 8, 42).fill({ color: 0xf59e0b, alpha: 0.36 });
    }
    for (let y = 1120; y < 1530; y += 78) {
      g.rect(1996, y, 8, 38).fill({ color: 0xf59e0b, alpha: 0.32 });
    }

    // Golden Gai warm cobblestone wide-alley paving
    g.rect(2780, 1440, 1170, 1740).fill({ color: 0x2d2925, alpha: 0.6 });
    for (let x = 2780; x < 3950; x += 44) {
      g.moveTo(x, 1440).lineTo(x, 3180).stroke({ width: 1, color: 0x8b6f55, alpha: 0.22 });
    }
    for (let y = 1440; y < 3180; y += 44) {
      g.moveTo(2780, y).lineTo(3950, y).stroke({ width: 1, color: 0x8b6f55, alpha: 0.22 });
    }

    // Subtle physical streetlamp ground rings
    for (const sl of this.map.streetLights) {
      g.circle(sl.x, sl.y, 10).fill({ color: sl.color, alpha: 0.28 });
      g.circle(sl.x, sl.y, 4).fill({ color: sl.color, alpha: 0.72 });
    }

    // Sector floor stencils
    this.addFloorLabel('靖国通り — YASUKUNI-DORI', 2000, 3860, 0xcbd5e1);
    this.addFloorLabel('シネシティ広場', 2000, 2380, 0xfde68a);
    this.addFloorLabel('ゴールデン街', 3360, 2360, 0xfdba74);
    this.addFloorLabel('大久保公園 封鎖区', 2000, 1020, 0x6ee7b7);

    // Draw obstacles (buildings, walls, vehicles, riot vans, barricades)
    for (const o of this.map.obstacles) {
      this.drawObstacle(g, o);
    }
  }

  private addFloorLabel(text: string, x: number, y: number, color: number): void {
    const lbl = new Text({
      text,
      style: {
        fontFamily: '"Noto Sans JP", sans-serif',
        fontSize: 18,
        fontWeight: '700',
        fill: color,
        letterSpacing: 3,
      },
    });
    lbl.alpha = 0.34;
    lbl.anchor.set(0.5);
    lbl.position.set(x, y);
    this.container.addChild(lbl);
  }

  private drawObstacle(g: Graphics, o: MapObstacle): void {
    if (o.kind === 'building') {
      // Ground shadow
      g.rect(o.x + 10, o.y + 12, o.w, o.h).fill({ color: 0x090c12, alpha: 0.48 });
      // Crisp high-contrast building roof & concrete walls
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x18202c });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 3.5, color: 0x64748b });
      if (o.w > 56 && o.h > 56) {
        g.rect(o.x + 14, o.y + 14, o.w - 28, o.h - 28).fill({ color: 0x222d3d });
        g.rect(o.x + 14, o.y + 14, o.w - 28, o.h - 28).stroke({
          width: 1,
          color: 0x475569,
          alpha: 0.72,
        });
        g.rect(o.x + 26, o.y + 26, 28, 22).fill({ color: 0x334155 });
      }
      if (o.label) {
        const t = new Text({
          text: o.label,
          style: {
            fontFamily: '"Noto Sans JP", sans-serif',
            fontSize: 14,
            fontWeight: '700',
            fill: 0x94a3b8,
            letterSpacing: 2,
          },
        });
        t.anchor.set(0.5);
        t.position.set(o.x + o.w / 2, o.y + o.h / 2);
        this.container.addChild(t);
      }
    } else if (o.kind === 'wall') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x141b26 });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.5, color: 0x64748b });
    } else if (o.kind === 'riot_van') {
      g.roundRect(o.x + 4, o.y + 6, o.w, o.h, 6).fill({ color: 0x06090e, alpha: 0.5 });
      g.roundRect(o.x, o.y, o.w, o.h, 6).fill({ color: 0x263957 });
      g.roundRect(o.x, o.y, o.w, o.h, 6).stroke({ width: 2, color: 0x93c5fd, alpha: 0.85 });
      if (o.w > o.h) {
        g.rect(o.x + 14, o.y + 11, o.w - 28, o.h - 22).fill({ color: 0x314a70 });
        g.rect(o.x + o.w * 0.46, o.y + 8, 10, o.h - 16).fill({ color: 0xef4444 });
        g.rect(o.x + o.w * 0.52, o.y + 8, 10, o.h - 16).fill({ color: 0x3b82f6 });
      } else {
        g.rect(o.x + 11, o.y + 14, o.w - 22, o.h - 28).fill({ color: 0x314a70 });
        g.rect(o.x + 8, o.y + o.h * 0.46, o.w - 16, 10).fill({ color: 0xef4444 });
        g.rect(o.x + 8, o.y + o.h * 0.52, o.w - 16, 10).fill({ color: 0x3b82f6 });
      }
    } else if (o.kind === 'car') {
      g.roundRect(o.x + 4, o.y + 5, o.w, o.h, 8).fill({ color: 0x06090e, alpha: 0.48 });
      g.roundRect(o.x, o.y, o.w, o.h, 8).fill({ color: 0x3f4a59 });
      g.roundRect(o.x, o.y, o.w, o.h, 8).stroke({ width: 1.5, color: 0x7a889c });
      g.roundRect(o.x + 16, o.y + 9, o.w - 32, o.h - 18, 4).fill({ color: 0x1e2631 });
    } else if (o.kind === 'barricade') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x4d371a });
      for (let bx = o.x; bx < o.x + o.w; bx += 22) {
        g.rect(bx, o.y + 2, 10, o.h - 4).fill({ color: 0xfbbf24, alpha: 0.88 });
      }
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 1.5, color: 0x92400e });
    } else if (o.kind === 'gate_pillar') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x4f1717 });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2.5, color: 0xf87171 });
    }
  }

  update(time: number): void {
    const a = this.map.neonArch;
    const flicker = Math.sin(time * 8.2) > -0.78 ? 0.96 : 0.48;
    this.neonGlow.clear();
    this.neonGlow
      .roundRect(a.x - 4, a.y - 4, a.w + 8, a.h + 8, 4)
      .fill({ color: 0x991b1b, alpha: 0.78 * flicker });
    this.neonGlow
      .roundRect(a.x, a.y, a.w, a.h, 3)
      .stroke({ width: 3.5, color: 0xff4d4d, alpha: flicker });
    this.archText.alpha = flicker;
  }
}
