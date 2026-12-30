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
      g.rect(c.x - 2, c.y - 1, 4, 2).fill({ color: 0xfacc15, alpha });
    }

    // Real-scale crates (wood 24px / military 28px / syringe 24px)
    for (const c of world.loot.crates) {
      if (c.broken) continue;
      const hs = c.size / 2;
      if (c.kind === 'wood') {
        g.rect(c.x - hs + 2, c.y - hs + 2, c.size, c.size).fill({ color: 0x05070a, alpha: 0.45 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).fill({ color: 0x9a6b3e });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).stroke({ width: 2, color: 0xd9a066 });
        g.moveTo(c.x - hs, c.y - hs)
          .lineTo(c.x + hs, c.y + hs)
          .stroke({ width: 1.4, color: 0x5c3c1e });
      } else if (c.kind === 'military') {
        g.rect(c.x - hs + 2, c.y - hs + 2, c.size, c.size).fill({ color: 0x05070a, alpha: 0.5 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).fill({ color: 0x385747 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).stroke({ width: 2, color: 0x6ee7b7, alpha: 0.9 });
        g.rect(c.x - 5, c.y - 2, 10, 4).fill({ color: 0xfbbf24 });
      } else {
        const pulse = 0.7 + 0.3 * Math.sin(time * 5);
        g.rect(c.x - hs, c.y - hs, c.size, c.size).fill({ color: 0x164459 });
        g.rect(c.x - hs, c.y - hs, c.size, c.size).stroke({
          width: 2,
          color: 0x38bdf8,
          alpha: pulse,
        });
        g.circle(c.x, c.y, 4.2).fill({ color: 0xe0f2fe, alpha: pulse });
      }
    }

    // Zombies (real-scale human silhouettes)
    const shriekerMax = world.buffs.getShriekerExposureThreshold();
    for (const z of world.zombies.zombies) {
      const st = ZOMBIE_STATS[z.type];
      const baseColor = z.hitFlash > 0 ? 0xffffff : st.color;

      // Ground shadow
      g.circle(z.pos.x + 1.5, z.pos.y + 3, z.radius).fill({ color: 0x000000, alpha: 0.38 });

      // Cryo chilled aura
      if (z.chillTimer > 0) {
        g.circle(z.pos.x, z.pos.y, z.radius + 4).stroke({
          width: 2,
          color: 0x38bdf8,
          alpha: 0.72,
        });
      }

      // Incendiary burning glow
      if (z.burnTimer > 0) {
        const flick = 0.45 + 0.35 * Math.sin(time * 18 + z.pos.x);
        g.circle(z.pos.x, z.pos.y, z.radius + 5).fill({
          color: 0xf97316,
          alpha: flick * 0.42,
        });
        g.circle(z.pos.x, z.pos.y, z.radius + 3).stroke({
          width: 1.8,
          color: 0xfde047,
          alpha: flick,
        });
      }

      // Shrieker exposure warning halo & scream wave
      if (z.type === 'shrieker') {
        if (z.lightExposure > 0.05) {
          const p = Math.min(1, z.lightExposure / shriekerMax);
          g.circle(z.pos.x, z.pos.y, z.radius + 6 + p * 10).stroke({
            width: 2.2,
            color: 0xfde047,
            alpha: 0.4 + p * 0.6,
          });
        }
        if (z.screamRingTimer > 0) {
          const progress = 1 - z.screamRingTimer / 0.85;
          g.circle(z.pos.x, z.pos.y, z.radius + progress * 220).stroke({
            width: 3.5 * (1 - progress),
            color: 0xfde047,
            alpha: 1 - progress,
          });
        }
      }

      // Body
      g.circle(z.pos.x, z.pos.y, z.radius).fill({ color: baseColor });
      g.circle(z.pos.x, z.pos.y, z.radius).stroke({
        width: z.type === 'elite' ? 2.8 : 1.5,
        color: st.accentColor,
        alpha: z.hitFlash > 0 ? 1 : 0.86,
      });

      // Directional head/eyes
      const fx = Math.cos(z.facing);
      const fy = Math.sin(z.facing);
      g.circle(z.pos.x + fx * (z.radius * 0.54), z.pos.y + fy * (z.radius * 0.54), 2.6).fill({
        color: z.type === 'runner' || z.type === 'elite' ? 0xf87171 : 0xfef08a,
      });

      // Riot frontal ballistic shield bar scaled to r=14.5
      if (z.type === 'riot') {
        const px = -fy;
        const py = fx;
        const sx = z.pos.x + fx * (z.radius + 4);
        const sy = z.pos.y + fy * (z.radius + 4);
        g.moveTo(sx - px * 13, sy - py * 13)
          .lineTo(sx + px * 13, sy + py * 13)
          .stroke({ width: 5, color: 0x93c5fd });
      }

      // Elite / damaged HP bar
      if (z.type === 'elite' || z.hp < z.maxHp) {
        const bw = z.type === 'elite' ? 40 : 24;
        const bh = z.type === 'elite' ? 4.5 : 3;
        const bx = z.pos.x - bw / 2;
        const by = z.pos.y - z.radius - 9;
        g.rect(bx, by, bw, bh).fill({ color: 0x0b0e13, alpha: 0.85 });
        g.rect(bx, by, bw * Math.max(0, z.hp / z.maxHp), bh).fill({
          color: z.type === 'elite' ? 0xf59e0b : 0xef4444,
        });
      }
    }

    // Player (real-world human scale r=12 => 24px shoulders)
    const p = world.player.state;
    const hidePlayer = world.phase === 'fulton_launch' && world.fultonTimer > 0.7;
    if (!hidePlayer) {
      const fx = Math.cos(p.aimAngle);
      const fy = Math.sin(p.aimAngle);
      const px = -fy;
      const py = fx;
      const pocketCap = world.loot.safetyPocketCapacity;

      g.circle(p.pos.x + 1.5, p.pos.y + 3, p.radius).fill({ color: 0x000000, alpha: 0.44 });

      if (p.downed) {
        const blink = Math.sin(time * 14) > 0;
        g.circle(p.pos.x, p.pos.y, p.radius + 6).stroke({
          width: 2.5,
          color: 0xef4444,
          alpha: blink ? 0.95 : 0.3,
        });
      }

      // Emergency reactive armor ring
      if (p.shieldReady && !p.downed) {
        const sp = 0.45 + 0.25 * Math.sin(time * 5);
        g.circle(p.pos.x, p.pos.y, p.radius + 5).stroke({
          width: 1.8,
          color: 0x38bdf8,
          alpha: sp,
        });
      }

      // Fulton safety pack behind shoulders (only when wearing a safety vest!)
      if (pocketCap >= 3) {
        const bx = p.pos.x - fx * 11;
        const by = p.pos.y - fy * 11;
        g.circle(bx, by, 5.2).fill({ color: 0xfbbf24 });
        g.circle(bx, by, 5.2).stroke({ width: 1.2, color: 0x0b0e13 });
      } else if (pocketCap === 2) {
        const bx = p.pos.x - fx * 11;
        const by = p.pos.y - fy * 11;
        g.circle(bx, by, 3.6).fill({ color: 0xf59e0b });
        g.circle(bx, by, 3.6).stroke({ width: 1, color: 0x0b0e13 });
      }

      // Shoulders / Safety Vest visual distinction (0 / 2 / 3 slots)
      let vestFill = 0x383d47;
      let vestStroke = 0x94a3b8;
      let strokeW = 1.5;
      if (pocketCap >= 3) {
        vestFill = 0x2d5a4b;
        vestStroke = 0xfbbf24;
        strokeW = 2.5;
      } else if (pocketCap === 2) {
        vestFill = 0x3b526b;
        vestStroke = 0xfbbf24;
        strokeW = 2.0;
      }

      g.circle(p.pos.x, p.pos.y, p.radius).fill({
        color: p.hitFlashTimer > 0 ? 0xf87171 : p.downed ? 0x6b1f1f : vestFill,
      });
      g.circle(p.pos.x, p.pos.y, p.radius).stroke({
        width: strokeW,
        color: p.downed ? 0xef4444 : vestStroke,
      });

      // Helmet (r=7)
      g.circle(p.pos.x - fx * 1.5, p.pos.y - fy * 1.5, 7).fill({ color: 0x1b2430 });

      // Full-auto Machine Gun barrel silhouette (length 19)
      const gunBaseX = p.pos.x + px * 4 + fx * 5;
      const gunBaseY = p.pos.y + py * 4 + fy * 5;
      g.moveTo(gunBaseX, gunBaseY)
        .lineTo(gunBaseX + fx * 19, gunBaseY + fy * 19)
        .stroke({ width: 3.8, color: 0xcbd5e1 });

      // Muzzle flash burst
      if (p.muzzleFlashTimer > 0) {
        const mx = gunBaseX + fx * 20;
        const my = gunBaseY + fy * 20;
        g.circle(mx, my, 9.5).fill({ color: 0xfef08a, alpha: 0.95 });
        g.circle(mx, my, 16).fill({ color: 0xf97316, alpha: 0.45 });
      }
    }

    // Bullets + crisp tracers (orange-amber for explosive micro rounds)
    for (const b of world.bullets) {
      if (b.isExplosiveMicro) {
        g.moveTo(b.prevX, b.prevY)
          .lineTo(b.x, b.y)
          .stroke({ width: 3.0, color: 0xfb923c, alpha: 0.98 });
        g.circle(b.x, b.y, 2.8).fill({ color: 0xfef08a });
      } else {
        g.moveTo(b.prevX, b.prevY)
          .lineTo(b.x, b.y)
          .stroke({ width: 2.2, color: 0xfef08a, alpha: 0.95 });
        g.circle(b.x, b.y, 2.1).fill({ color: 0xffffff });
      }
    }

    // Grenades (smaller orange-gold tint for cluster mini bombs)
    for (const gr of world.grenades) {
      if (gr.isMini) {
        g.circle(gr.x, gr.y, 4.0).fill({ color: 0xf97316 });
        g.circle(gr.x, gr.y, 1.8).fill({ color: 0xfef08a });
      } else {
        g.circle(gr.x, gr.y, 5.5).fill({ color: 0x22c55e });
        g.circle(gr.x, gr.y, 2.6).fill({ color: 0xfef08a });
      }
    }

    // Explosions / Shockwave rings
    for (const ex of world.explosions) {
      const prog = ex.age / ex.maxAge;
      const r = ex.radius * (0.25 + prog * 0.75);
      const a = Math.max(0, 1 - prog);
      g.circle(ex.x, ex.y, r).fill({ color: ex.color, alpha: a * 0.35 });
      g.circle(ex.x, ex.y, r).stroke({ width: 5.5 * a, color: 0xffffff, alpha: a * 0.85 });
    }

    // Sparks
    for (const sp of world.sparks) {
      const a = Math.max(0, 1 - sp.age / sp.maxAge);
      g.circle(sp.x, sp.y, sp.size).fill({ color: sp.color, alpha: a });
    }
  }
}
