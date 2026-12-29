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
        fontSize: 18,
        fontWeight: '900',
        fill: 0xffecec,
        letterSpacing: 4,
        dropShadow: {
          alpha: 0.9,
          blur: 8,
          color: 0xff2222,
          distance: 0,
        },
      },
    });
    this.archText.anchor.set(0.5);
    this.archText.position.set(map.neonArch.x + map.neonArch.w / 2, map.neonArch.y + 12);
    this.container.addChild(this.archText);
  }

  private drawStaticMap(): void {
    const g = this.staticLayer;

    // Base wet asphalt
    g.rect(0, 0, this.map.width, this.map.height).fill({ color: 0x161b22 });

    // Sector ambient floor tints
    for (const z of this.map.zones) {
      g.rect(z.rect.x, z.rect.y, z.rect.w, z.rect.h).fill({ color: z.tint, alpha: 0.72 });
    }

    // Main street asphalt roads
    // Yasukuni-dori wide boulevard
    g.rect(44, 2340, this.map.width - 88, 360).fill({ color: 0x1d232b });
    // Central Road corridor leading straight from neon arch to Cinecity Square
    g.rect(1210, 1600, 380, 740).fill({ color: 0x202731 });
    // Cinecity Square paved plaza tiles
    g.rect(940, 1080, 920, 560).fill({ color: 0x242c36 });
    // Okubo Park courtyard
    g.rect(960, 160, 890, 680).fill({ color: 0x1a2623 });

    // Subtle tile grid on Cinecity Plaza
    for (let x = 940; x <= 1860; x += 46) {
      g.moveTo(x, 1080).lineTo(x, 1640).stroke({ width: 1, color: 0x334155, alpha: 0.28 });
    }
    for (let y = 1080; y <= 1640; y += 46) {
      g.moveTo(940, y).lineTo(1860, y).stroke({ width: 1, color: 0x334155, alpha: 0.28 });
    }

    // Road lane markings on Yasukuni-dori
    for (let x = 90; x < this.map.width - 90; x += 84) {
      g.rect(x, 2515, 42, 6).fill({ color: 0xcbd5e1, alpha: 0.26 });
    }
    // Crosswalk south of Ichiban-gai arch
    for (let x = 1240; x < 1560; x += 26) {
      g.rect(x, 2315, 14, 46).fill({ color: 0xe2e8f0, alpha: 0.34 });
    }
    // Central road dashed lines
    for (let y = 1650; y < 2280; y += 72) {
      g.rect(1396, y, 8, 36).fill({ color: 0xf59e0b, alpha: 0.22 });
    }

    // Golden Gai narrow-alley cobblestone texture hint
    for (let x = 1910; x < 2680; x += 36) {
      g.moveTo(x, 1100).lineTo(x, 2170).stroke({ width: 1, color: 0x5c4738, alpha: 0.2 });
    }
    for (let y = 1100; y < 2170; y += 36) {
      g.moveTo(1910, y).lineTo(2680, y).stroke({ width: 1, color: 0x5c4738, alpha: 0.2 });
    }

    // Draw subtle street sector floor stencils
    this.addFloorLabel('靖国通り — YASUKUNI-DORI', 1400, 2630, 0x94a3b8);
    this.addFloorLabel('シネシティ広場', 1400, 1575, 0xfbbf24);
    this.addFloorLabel('ゴールデン街', 2295, 1695, 0xf59e0b);
    this.addFloorLabel('大久保公園 封鎖区', 1400, 790, 0x34d399);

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
        fontSize: 16,
        fontWeight: '700',
        fill: color,
        letterSpacing: 3,
      },
    });
    lbl.alpha = 0.24;
    lbl.anchor.set(0.5);
    lbl.position.set(x, y);
    this.container.addChild(lbl);
  }

  private drawObstacle(g: Graphics, o: MapObstacle): void {
    if (o.kind === 'building') {
      // Ground shadow
      g.rect(o.x + 8, o.y + 10, o.w, o.h).fill({ color: 0x05070a, alpha: 0.55 });
      // Roof dark concrete
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x0f141c });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 3, color: 0x2c3747 });
      // Inner roof inset
      if (o.w > 48 && o.h > 48) {
        g.rect(o.x + 12, o.y + 12, o.w - 24, o.h - 24).fill({ color: 0x161d28 });
        g.rect(o.x + 12, o.y + 12, o.w - 24, o.h - 24).stroke({
          width: 1,
          color: 0x334155,
          alpha: 0.6,
        });
        // HVAC unit detail
        g.rect(o.x + 22, o.y + 22, 24, 18).fill({ color: 0x232d3b });
      }
      if (o.label) {
        const t = new Text({
          text: o.label,
          style: {
            fontFamily: '"Noto Sans JP", sans-serif',
            fontSize: 12,
            fill: 0x475569,
            letterSpacing: 2,
          },
        });
        t.anchor.set(0.5);
        t.position.set(o.x + o.w / 2, o.y + o.h / 2);
        this.container.addChild(t);
      }
    } else if (o.kind === 'wall') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x0b0f16 });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2, color: 0x334155 });
    } else if (o.kind === 'riot_van') {
      g.roundRect(o.x + 4, o.y + 6, o.w, o.h, 6).fill({ color: 0x040608, alpha: 0.6 });
      g.roundRect(o.x, o.y, o.w, o.h, 6).fill({ color: 0x1e2c42 });
      g.roundRect(o.x, o.y, o.w, o.h, 6).stroke({ width: 2, color: 0x60a5fa, alpha: 0.65 });
      // Roof police stripe
      if (o.w > o.h) {
        g.rect(o.x + 12, o.y + 10, o.w - 24, o.h - 20).fill({ color: 0x263854 });
        g.rect(o.x + o.w * 0.46, o.y + 8, 8, o.h - 16).fill({ color: 0xef4444 });
        g.rect(o.x + o.w * 0.52, o.y + 8, 8, o.h - 16).fill({ color: 0x3b82f6 });
      } else {
        g.rect(o.x + 10, o.y + 12, o.w - 20, o.h - 24).fill({ color: 0x263854 });
        g.rect(o.x + 8, o.y + o.h * 0.46, o.w - 16, 8).fill({ color: 0xef4444 });
        g.rect(o.x + 8, o.y + o.h * 0.52, o.w - 16, 8).fill({ color: 0x3b82f6 });
      }
    } else if (o.kind === 'car') {
      g.roundRect(o.x + 4, o.y + 5, o.w, o.h, 8).fill({ color: 0x040608, alpha: 0.55 });
      g.roundRect(o.x, o.y, o.w, o.h, 8).fill({ color: 0x2b313a });
      g.roundRect(o.x, o.y, o.w, o.h, 8).stroke({ width: 1.5, color: 0x525d6d });
      g.roundRect(o.x + 16, o.y + 9, o.w - 32, o.h - 18, 4).fill({ color: 0x151a22 });
    } else if (o.kind === 'barricade') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x3f2e18 });
      for (let bx = o.x; bx < o.x + o.w; bx += 22) {
        g.rect(bx, o.y + 2, 10, o.h - 4).fill({ color: 0xf59e0b, alpha: 0.72 });
      }
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 1.5, color: 0x78350f });
    } else if (o.kind === 'gate_pillar') {
      g.rect(o.x, o.y, o.w, o.h).fill({ color: 0x3b1313 });
      g.rect(o.x, o.y, o.w, o.h).stroke({ width: 2, color: 0xef4444 });
    }
  }

  update(time: number): void {
    const a = this.map.neonArch;
    const flicker = Math.sin(time * 8.2) > -0.78 ? 0.92 : 0.35;
    this.neonGlow.clear();
    // Red neon arch bar
    this.neonGlow
      .roundRect(a.x - 4, a.y - 4, a.w + 8, a.h + 8, 4)
      .fill({ color: 0x7f1d1d, alpha: 0.72 * flicker });
    this.neonGlow
      .roundRect(a.x, a.y, a.w, a.h, 3)
      .stroke({ width: 3, color: 0xff3b3b, alpha: flicker });
    this.archText.alpha = flicker;
  }
}
