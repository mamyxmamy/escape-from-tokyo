import { Container, Graphics } from 'pixi.js';
import type { RaidWorld } from '../game/RaidWorld';

/**
 * Frustum-culled battlefield decal layer rendered beneath live entities.
 * Shows persistent scorch craters, crate splinters, blood splatters,
 * dropped spent magazines, and fallen zombie silhouettes.
 */
export class DecalRenderer {
  readonly container = new Container();
  private g = new Graphics();

  constructor() {
    this.container.addChild(this.g);
  }

  update(world: RaidWorld, camLeft: number, camTop: number, viewW: number, viewH: number): void {
    const g = this.g;
    g.clear();
    const pad = 120;
    const minX = camLeft - pad;
    const maxX = camLeft + viewW + pad;
    const minY = camTop - pad;
    const maxY = camTop + viewH + pad;

    for (const d of world.decals) {
      if (d.x < minX || d.x > maxX || d.y < minY || d.y > maxY) continue;
      const cos = Math.cos(d.rot);
      const sin = Math.sin(d.rot);
      const px = -sin;
      const py = cos;
      const s = d.scale;

      switch (d.kind) {
        case 'scorch': {
          // Outer soot ring + cracked inner crater
          const r = 34 * s;
          g.circle(d.x, d.y, r * 1.18).fill({ color: 0x05070a, alpha: d.alpha * 0.42 });
          g.circle(d.x, d.y, r * 0.72).fill({ color: 0x0b0d11, alpha: d.alpha * 0.75 });
          for (let i = 0; i < 6; i++) {
            const a = d.rot + i * 1.047 + ((i % 2) * 0.25);
            const r1 = r * 0.28;
            const r2 = r * (0.95 + (i % 3) * 0.14);
            g.moveTo(d.x + Math.cos(a) * r1, d.y + Math.sin(a) * r1)
              .lineTo(d.x + Math.cos(a) * r2, d.y + Math.sin(a) * r2)
              .stroke({ width: 1.5, color: 0x05070a, alpha: d.alpha * 0.65 });
          }
          // Cooling ember fleck
          g.circle(d.x + cos * 6 * s, d.y + sin * 6 * s, 2.2 * s).fill({
            color: 0x7c2d12,
            alpha: d.alpha * 0.45,
          });
          break;
        }
        case 'blood': {
          g.ellipse(d.x, d.y, 11 * s, 7.5 * s).fill({ color: d.color, alpha: d.alpha * 0.78 });
          g.circle(d.x + cos * 8 * s, d.y + sin * 8 * s, 4.2 * s).fill({
            color: d.color,
            alpha: d.alpha * 0.72,
          });
          g.circle(d.x - cos * 7 * s + px * 5 * s, d.y - sin * 7 * s + py * 5 * s, 2.8 * s).fill({
            color: d.color,
            alpha: d.alpha * 0.64,
          });
          g.circle(d.x + cos * 15 * s - px * 2 * s, d.y + sin * 15 * s - py * 2 * s, 1.8 * s).fill({
            color: d.color,
            alpha: d.alpha * 0.58,
          });
          break;
        }
        case 'corpse': {
          // Dark blood pool beneath fallen infected
          g.ellipse(d.x + cos * 3 * s, d.y + sin * 3 * s, 18 * s, 12 * s).fill({
            color: 0x3b0d12,
            alpha: d.alpha * 0.74,
          });
          // Collapsed torso & splayed limbs (aligned to death facing)
          g.moveTo(d.x - cos * 12 * s, d.y - sin * 12 * s)
            .lineTo(d.x + cos * 9 * s, d.y + sin * 9 * s)
            .stroke({ width: 9 * s, color: d.color, alpha: d.alpha * 0.68, cap: 'round' });
          // Splayed arms
          g.moveTo(d.x + cos * 4 * s - px * 11 * s, d.y + sin * 4 * s - py * 11 * s)
            .lineTo(d.x + cos * 5 * s + px * 12 * s, d.y + sin * 5 * s + py * 12 * s)
            .stroke({ width: 3.4 * s, color: d.color, alpha: d.alpha * 0.58, cap: 'round' });
          // Fallen head
          g.circle(d.x + cos * 13 * s, d.y + sin * 13 * s, 4.4 * s).fill({
            color: 0x262120,
            alpha: d.alpha * 0.72,
          });
          break;
        }
        case 'debris': {
          // Scattered wood/military crate planks
          const half = 8 * s;
          g.moveTo(d.x - cos * half - px * 4, d.y - sin * half - py * 4)
            .lineTo(d.x + cos * half - px * 4, d.y + sin * half - py * 4)
            .stroke({ width: 3.2 * s, color: d.color, alpha: d.alpha * 0.85, cap: 'butt' });
          g.moveTo(d.x - px * 6 + cos * 3, d.y + cos * 6 + sin * 3)
            .lineTo(d.x + px * 7 + cos * 5, d.y - cos * 7 + sin * 5)
            .stroke({ width: 2.6 * s, color: d.color, alpha: d.alpha * 0.75, cap: 'butt' });
          g.circle(d.x + cos * 11 * s + px * 5 * s, d.y + sin * 11 * s + py * 5 * s, 2.2 * s).fill({
            color: 0x1c1917,
            alpha: d.alpha * 0.65,
          });
          break;
        }
        case 'spent_mag': {
          // Dropped curved steel rifle magazine
          g.moveTo(d.x - cos * 5 * s, d.y - sin * 5 * s)
            .lineTo(d.x + cos * 5 * s, d.y + sin * 5 * s)
            .stroke({ width: 3.2 * s, color: 0x334155, alpha: d.alpha * 0.9, cap: 'butt' });
          g.moveTo(d.x - cos * 4 * s, d.y - sin * 4 * s)
            .lineTo(d.x + cos * 4 * s, d.y + sin * 4 * s)
            .stroke({ width: 1.4 * s, color: 0x94a3b8, alpha: d.alpha * 0.75 });
          break;
        }
      }
    }
  }
}
