import { Container, Graphics } from 'pixi.js';
import type { RaidWorld } from '../game/RaidWorld';
import { ZOMBIE_STATS } from '../shared/constants';

export class EntityRenderer {
  readonly container = new Container();
  private g = new Graphics();

  constructor() {
    this.container.addChild(this.g);
  }

  update(world: RaidWorld, time: number): void {
    const g = this.g;
    g.clear();

    // Brass shell casings on ground
    for (const c of world.casings) {
      const alpha = Math.max(0, 1 - c.age / c.maxAge);
      g.rect(c.x - 2.5, c.y - 1.2, 5, 2.4).fill({ color: 0xeab308, alpha });
    }

    // Crates (wood / military / syringe)
    for (const c of world.loot.crates) {
      if (c.broken) continue;
      const hs = c.size / 2;
      if (c.kind === 'wood') {
        g.rect(c.x - hs + 2, c.y - hs + 3, c.size, c.size).fill({ color: 0x040608, alpha: 0.5 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).fill({ color: 0x7c5330 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).stroke({ width: 2, color: 0xb07d4f });
        g.moveTo(c.x - hs, c.y - hs)
          .lineTo(c.x + hs, c.y + hs)
          .stroke({ width: 1.5, color: 0x4d321c });
      } else if (c.kind === 'military') {
        g.rect(c.x - hs + 2, c.y - hs + 3, c.size, c.size).fill({ color: 0x040608, alpha: 0.55 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).fill({ color: 0x2c4237 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).stroke({ width: 2, color: 0x6ee7b7, alpha: 0.78 });
        g.rect(c.x - 6, c.y - 2, 12, 4).fill({ color: 0xfbbf24 });
      } else {
        // Enhancement syringe crate
        const pulse = 0.65 + 0.35 * Math.sin(time * 5);
        g.rect(c.x - hs, c.y - hs, c.size, c.size).fill({ color: 0x102d3b });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).stroke({
          width: 2,
          color: 0x38bdf8,
          alpha: pulse,
        });
        g.circle(c.x, c.y, 5).fill({ color: 0x7dd3fc, alpha: pulse });
      }
    }

    // Zombies (5 visually distinct types)
    for (const z of world.zombies.zombies) {
      const st = ZOMBIE_STATS[z.type];
      const baseColor = z.hitFlash > 0 ? 0xffffff : st.color;

      // Ground shadow
      g.circle(z.pos.x + 2, z.pos.y + 4, z.radius).fill({ color: 0x000000, alpha: 0.45 });

      // Shrieker exposure warning halo & scream wave
      if (z.type === 'shrieker') {
        if (z.lightExposure > 0.05) {
          const p = Math.min(1, z.lightExposure / 1.15);
          g.circle(z.pos.x, z.pos.y, z.radius + 8 + p * 12).stroke({
            width: 2.5,
            color: 0xfacc15,
            alpha: 0.35 + p * 0.65,
          });
        }
        if (z.screamRingTimer > 0) {
          const progress = 1 - z.screamRingTimer / 0.85;
          g.circle(z.pos.x, z.pos.y, z.radius + progress * 240).stroke({
            width: 4 * (1 - progress),
            color: 0xfacc15,
            alpha: 1 - progress,
          });
        }
      }

      // Body
      g.circle(z.pos.x, z.pos.y, z.radius).fill({ color: baseColor });
      g.circle(z.pos.x, z.pos.y, z.radius).stroke({
        width: z.type === 'elite' ? 3 : 1.5,
        color: st.accentColor,
        alpha: z.hitFlash > 0 ? 1 : 0.72,
      });

      // Directional head/eyes
      const fx = Math.cos(z.facing);
      const fy = Math.sin(z.facing);
      g.circle(z.pos.x + fx * (z.radius * 0.55), z.pos.y + fy * (z.radius * 0.55), 3.2).fill({
        color: z.type === 'runner' || z.type === 'elite' ? 0xf87171 : 0xfef08a,
      });

      // Riot frontal ballistic shield bar
      if (z.type === 'riot') {
        const px = -fy;
        const py = fx;
        const sx = z.pos.x + fx * (z.radius + 5);
        const sy = z.pos.y + fy * (z.radius + 5);
        g.moveTo(sx - px * 17, sy - py * 17)
          .lineTo(sx + px * 17, sy + py * 17)
          .stroke({ width: 6, color: 0x93c5fd });
      }

      // Elite HP bar
      if (z.type === 'elite' || z.hp < z.maxHp) {
        const bw = z.type === 'elite' ? 48 : 30;
        const bh = z.type === 'elite' ? 5 : 3;
        const bx = z.pos.x - bw / 2;
        const by = z.pos.y - z.radius - 11;
        g.rect(bx, by, bw, bh).fill({ color: 0x0b0e13, alpha: 0.85 });
        g.rect(bx, by, bw * Math.max(0, z.hp / z.maxHp), bh).fill({
          color: z.type === 'elite' ? 0xf59e0b : 0xef4444,
        });
      }
    }

    // Player (hide once launched away during late fulton)
    const p = world.player.state;
    const hidePlayer = world.phase === 'fulton_launch' && world.fultonTimer > 0.7;
    if (!hidePlayer) {
      const fx = Math.cos(p.aimAngle);
      const fy = Math.sin(p.aimAngle);
      const px = -fy;
      const py = fx;

      g.circle(p.pos.x + 2, p.pos.y + 4, p.radius).fill({ color: 0x000000, alpha: 0.5 });

      if (p.downed) {
        const blink = Math.sin(time * 14) > 0;
        g.circle(p.pos.x, p.pos.y, p.radius + 7).stroke({
          width: 3,
          color: 0xef4444,
          alpha: blink ? 0.9 : 0.3,
        });
      }

      // Shoulders / Tactical vest
      g.circle(p.pos.x, p.pos.y, p.radius).fill({
        color: p.hitFlashTimer > 0 ? 0xf87171 : p.downed ? 0x5c1a1a : 0x2f3c4a,
      });
      g.circle(p.pos.x, p.pos.y, p.radius).stroke({
        width: 2,
        color: p.downed ? 0xef4444 : 0xf59e0b,
      });

      // Helmet
      g.circle(p.pos.x - fx * 2, p.pos.y - fy * 2, 10).fill({ color: 0x161d26 });

      // Full-auto Machine Gun barrel silhouette
      const gunBaseX = p.pos.x + px * 5 + fx * 6;
      const gunBaseY = p.pos.y + py * 5 + fy * 6;
      g.moveTo(gunBaseX, gunBaseY)
        .lineTo(gunBaseX + fx * 24, gunBaseY + fy * 24)
        .stroke({ width: 5, color: 0x94a3b8 });

      // Muzzle flash burst
      if (p.muzzleFlashTimer > 0) {
        const mx = gunBaseX + fx * 26;
        const my = gunBaseY + fy * 26;
        g.circle(mx, my, 12).fill({ color: 0xfef08a, alpha: 0.95 });
        g.circle(mx, my, 20).fill({ color: 0xf97316, alpha: 0.45 });
      }
    }

    // Bullets + crisp tracers
    for (const b of world.bullets) {
      g.moveTo(b.prevX, b.prevY)
        .lineTo(b.x, b.y)
        .stroke({ width: 2.5, color: 0xfef08a, alpha: 0.95 });
      g.circle(b.x, b.y, 2.5).fill({ color: 0xffffff });
    }

    // Grenades
    for (const gr of world.grenades) {
      g.circle(gr.x, gr.y, 6).fill({ color: 0x22c55e });
      g.circle(gr.x, gr.y, 3).fill({ color: 0xfef08a });
    }

    // Explosions / Shockwave rings
    for (const ex of world.explosions) {
      const prog = ex.age / ex.maxAge;
      const r = ex.radius * (0.25 + prog * 0.75);
      const a = Math.max(0, 1 - prog);
      g.circle(ex.x, ex.y, r).fill({ color: ex.color, alpha: a * 0.35 });
      g.circle(ex.x, ex.y, r).stroke({ width: 6 * a, color: 0xffffff, alpha: a * 0.85 });
    }

    // Sparks
    for (const sp of world.sparks) {
      const a = Math.max(0, 1 - sp.age / sp.maxAge);
      g.circle(sp.x, sp.y, sp.size).fill({ color: sp.color, alpha: a });
    }
  }
}
