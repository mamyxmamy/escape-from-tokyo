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

    const camX = world.cameraPos.x;
    const camY = world.cameraPos.y;
    const cullX = 920;
    const cullY = 620;

    // Brass shell casings on ground
    for (const c of world.casings) {
      if (Math.abs(c.x - camX) > cullX || Math.abs(c.y - camY) > cullY) continue;
      const alpha = Math.max(0, 1 - c.age / c.maxAge);
      g.rect(c.x - 2, c.y - 1, 4, 2).fill({ color: 0xfacc15, alpha });
    }

    // Real-scale crates (wood 24px / military 28px / syringe 24px)
    for (const c of world.loot.crates) {
      if (c.broken) continue;
      if (Math.abs(c.x - camX) > cullX || Math.abs(c.y - camY) > cullY) continue;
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

    // Zombies (articulated top-down silhouettes)
    const shriekerMax = world.buffs.getShriekerExposureThreshold();
    for (const z of world.zombies.zombies) {
      if (Math.abs(z.pos.x - camX) > cullX || Math.abs(z.pos.y - camY) > cullY) continue;
      const st = ZOMBIE_STATS[z.type];
      const baseColor = z.hitFlash > 0 ? 0xffffff : st.color;
      const fx = Math.cos(z.facing);
      const fy = Math.sin(z.facing);
      const px = -fy;
      const py = fx;
      const sway = Math.sin(time * (z.type === 'runner' ? 12 : 6.2) + z.pos.x * 0.08 + z.pos.y * 0.05);
      const stride = sway * (z.type === 'runner' ? 5.2 : 3.2);
      const s = z.radius / 12; // scale factor relative to standard human radius 12

      // Ground drop shadow
      g.ellipse(z.pos.x + 2, z.pos.y + 4, z.radius * 1.15, z.radius * 0.85).fill({
        color: 0x000000,
        alpha: 0.44,
      });

      // Cryo chilled aura
      if (z.chillTimer > 0) {
        g.circle(z.pos.x, z.pos.y, z.radius + 5).stroke({
          width: 2,
          color: 0x38bdf8,
          alpha: 0.72,
        });
      }

      // Incendiary burning glow
      if (z.burnTimer > 0) {
        const flick = 0.45 + 0.35 * Math.sin(time * 18 + z.pos.x);
        g.circle(z.pos.x, z.pos.y, z.radius + 6).fill({
          color: 0xf97316,
          alpha: flick * 0.42,
        });
        g.circle(z.pos.x, z.pos.y, z.radius + 3.5).stroke({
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

      // Animated feet
      g.circle(z.pos.x - px * 4.5 * s + fx * stride, z.pos.y - py * 4.5 * s + fy * stride, 3.0 * s).fill({
        color: 0x11151b,
      });
      g.circle(z.pos.x + px * 4.5 * s - fx * stride, z.pos.y + py * 4.5 * s - fy * stride, 3.0 * s).fill({
        color: 0x11151b,
      });

      // Reaching arms (silhouette differs per zombie archetype!)
      const armReach = z.type === 'runner' ? 11.5 * s : z.type === 'elite' ? 14 * s : z.type === 'shrieker' ? 10 * s : 9.5 * s;
      const armSpread = z.type === 'shrieker' ? 11.5 * s : 8.5 * s;
      const armWidth = z.type === 'elite' ? 5.6 * s : z.type === 'riot' ? 4.4 * s : 3.4 * s;
      const leftArmX = z.pos.x - px * armSpread + fx * (armReach + sway * 1.8);
      const leftArmY = z.pos.y - py * armSpread + fy * (armReach + sway * 1.8);
      const rightArmX = z.pos.x + px * armSpread + fx * (armReach - sway * 1.8);
      const rightArmY = z.pos.y + py * armSpread + fy * (armReach - sway * 1.8);

      g.moveTo(z.pos.x - px * 7 * s, z.pos.y - py * 7 * s)
        .lineTo(leftArmX, leftArmY)
        .stroke({ width: armWidth, color: baseColor, cap: 'round' });
      g.moveTo(z.pos.x + px * 7 * s, z.pos.y + py * 7 * s)
        .lineTo(rightArmX, rightArmY)
        .stroke({ width: armWidth, color: baseColor, cap: 'round' });

      // Torso / Shoulders (wider broad shoulders than circle)
      const shW = z.type === 'elite' ? 13 * s : z.type === 'riot' ? 11.5 * s : 10 * s;
      const shH = z.type === 'runner' ? 7.2 * s : 8.2 * s;
      g.circle(z.pos.x - px * (shW * 0.48), z.pos.y - py * (shW * 0.48), shH * 0.72).fill({
        color: baseColor,
      });
      g.circle(z.pos.x + px * (shW * 0.48), z.pos.y + py * (shW * 0.48), shH * 0.72).fill({
        color: baseColor,
      });
      g.circle(z.pos.x, z.pos.y, shH * 0.88).fill({ color: baseColor });
      g.circle(z.pos.x, z.pos.y, shH * 0.9).stroke({
        width: z.type === 'elite' ? 2.4 : 1.3,
        color: st.accentColor,
        alpha: z.hitFlash > 0 ? 1 : 0.82,
      });

      // Archetype back / shoulder details
      if (z.type === 'elite') {
        // Mutated jagged dorsal ridges + glowing crimson veins
        const pulse = 0.6 + 0.4 * Math.sin(time * 7 + z.pos.x);
        g.circle(z.pos.x - fx * 3, z.pos.y - fy * 3, 5.2 * s).fill({
          color: 0xef4444,
          alpha: pulse * 0.85,
        });
        g.circle(z.pos.x - px * 8.5 * s, z.pos.y - py * 8.5 * s, 3.6 * s).fill({
          color: 0x7f1d1d,
        });
        g.circle(z.pos.x + px * 8.5 * s, z.pos.y + py * 8.5 * s, 3.6 * s).fill({
          color: 0x7f1d1d,
        });
      } else if (z.type === 'shrieker') {
        const sp = 0.65 + 0.35 * Math.sin(time * 11 + z.pos.y);
        g.circle(z.pos.x + fx * 3 * s, z.pos.y + fy * 3 * s, 5.6 * s).fill({
          color: 0xfde047,
          alpha: sp * 0.5,
        });
      }

      // Head
      const headX = z.pos.x + fx * 3.0 * s;
      const headY = z.pos.y + fy * 3.0 * s;
      const headR = z.type === 'elite' ? 6.2 * s : 5.4 * s;
      g.circle(headX, headY, headR).fill({
        color: z.hitFlash > 0 ? 0xffffff : z.type === 'riot' ? 0x1e293b : 0x3b3532,
      });
      g.circle(headX, headY, headR).stroke({
        width: 1.1,
        color: z.type === 'riot' ? 0x93c5fd : 0x0b0e13,
      });

      // Twin glowing eyes
      const eyeCol =
        z.type === 'runner' || z.type === 'elite'
          ? 0xff4d4d
          : z.type === 'shrieker'
            ? 0xfde047
            : 0xfef08a;
      g.circle(headX + fx * 3.2 * s - px * 2 * s, headY + fy * 3.2 * s - py * 2 * s, 1.5 * s).fill({
        color: eyeCol,
      });
      g.circle(headX + fx * 3.2 * s + px * 2 * s, headY + fy * 3.2 * s + py * 2 * s, 1.5 * s).fill({
        color: eyeCol,
      });

      // Riot frontal curved ballistic shield with viewport slit
      if (z.type === 'riot') {
        const sx = z.pos.x + fx * (z.radius + 5);
        const sy = z.pos.y + fy * (z.radius + 5);
        g.moveTo(sx - px * 15, sy - py * 15)
          .lineTo(sx + px * 15, sy + py * 15)
          .stroke({ width: 6.5, color: 0x334155, cap: 'round' });
        g.moveTo(sx - px * 14, sy - py * 14)
          .lineTo(sx + px * 14, sy + py * 14)
          .stroke({ width: 3.5, color: 0x93c5fd, cap: 'round' });
        g.moveTo(sx - px * 5, sy - py * 5)
          .lineTo(sx + px * 5, sy + py * 5)
          .stroke({ width: 2, color: 0x0f172a });
      }

      // Elite / damaged HP bar
      if (z.type === 'elite' || z.hp < z.maxHp) {
        const bw = z.type === 'elite' ? 42 : 24;
        const bh = z.type === 'elite' ? 4.5 : 3;
        const bx = z.pos.x - bw / 2;
        const by = z.pos.y - z.radius - 10;
        g.rect(bx, by, bw, bh).fill({ color: 0x0b0e13, alpha: 0.85 });
        g.rect(bx, by, bw * Math.max(0, z.hp / z.maxHp), bh).fill({
          color: z.type === 'elite' ? 0xf59e0b : 0xef4444,
        });
      }
    }

    // Player Operator (detailed top-down tactical figure!)
    const p = world.player.state;
    const hidePlayer = world.phase === 'fulton_launch' && world.fultonTimer > 0.7;
    if (!hidePlayer) {
      const fx = Math.cos(p.aimAngle);
      const fy = Math.sin(p.aimAngle);
      const px = -fy;
      const py = fx;
      const pocketCap = world.loot.safetyPocketCapacity;
      const recoil = p.muzzleFlashTimer > 0 ? 2.5 : 0;
      const gait = Math.sin(time * 10);

      // Ground drop shadow
      g.ellipse(p.pos.x + 2, p.pos.y + 4, p.radius * 1.18, p.radius * 0.86).fill({
        color: 0x000000,
        alpha: 0.48,
      });

      if (p.downed) {
        const blink = Math.sin(time * 14) > 0;
        g.circle(p.pos.x, p.pos.y, p.radius + 7).stroke({
          width: 2.5,
          color: 0xef4444,
          alpha: blink ? 0.95 : 0.3,
        });
      }

      // Emergency reactive armor ring
      if (p.shieldReady && !p.downed) {
        const sp = 0.45 + 0.25 * Math.sin(time * 5);
        g.circle(p.pos.x, p.pos.y, p.radius + 6).stroke({
          width: 1.8,
          color: 0x38bdf8,
          alpha: sp,
        });
      }

      // Boots / legs
      g.circle(p.pos.x - px * 4.5 + fx * gait * 1.4, p.pos.y - py * 4.5 + fy * gait * 1.4, 3.2).fill({
        color: 0x11151b,
      });
      g.circle(p.pos.x + px * 4.5 - fx * gait * 1.4, p.pos.y + py * 4.5 - fy * gait * 1.4, 3.2).fill({
        color: 0x11151b,
      });

      // Backpack + Fulton extraction canister
      const packX = p.pos.x - fx * 9.5;
      const packY = p.pos.y - fy * 9.5;
      g.circle(packX - px * 4, packY - py * 4, 4.2).fill({ color: 0x1f262f });
      g.circle(packX + px * 4, packY + py * 4, 4.2).fill({ color: 0x1f262f });
      if (pocketCap >= 3) {
        g.circle(packX, packY, 5.2).fill({ color: 0xfbbf24 });
        g.circle(packX, packY, 5.2).stroke({ width: 1.3, color: 0x0b0e13 });
      } else if (pocketCap === 2) {
        g.circle(packX, packY, 3.8).fill({ color: 0xf59e0b });
        g.circle(packX, packY, 3.8).stroke({ width: 1.1, color: 0x0b0e13 });
      }

      // Tactical Plate Carrier / Shoulders (0 / 2 / 3 slots distinct silhouettes!)
      let vestFill = 0x3a404a;
      let vestStroke = 0x94a3b8;
      let strokeW = 1.4;
      if (pocketCap >= 3) {
        vestFill = 0x265c4a;
        vestStroke = 0xfbbf24;
        strokeW = 2.2;
      } else if (pocketCap === 2) {
        vestFill = 0x2f4d6b;
        vestStroke = 0xfbbf24;
        strokeW = 1.8;
      }
      const torsoColor = p.hitFlashTimer > 0 ? 0xf87171 : p.downed ? 0x6b1f1f : vestFill;
      const rimColor = p.downed ? 0xef4444 : vestStroke;

      // Broad shoulder pads
      g.circle(p.pos.x - px * 7.2, p.pos.y - py * 7.2, 5.8).fill({ color: torsoColor });
      g.circle(p.pos.x - px * 7.2, p.pos.y - py * 7.2, 5.8).stroke({ width: 1.2, color: rimColor });
      g.circle(p.pos.x + px * 7.2, p.pos.y + py * 7.2, 5.8).fill({ color: torsoColor });
      g.circle(p.pos.x + px * 7.2, p.pos.y + py * 7.2, 5.8).stroke({ width: 1.2, color: rimColor });

      // Central chest plate
      g.circle(p.pos.x, p.pos.y, 9.2).fill({ color: torsoColor });
      g.circle(p.pos.x, p.pos.y, 9.2).stroke({ width: strokeW, color: rimColor });

      // Two-handed arm stance holding TYPE-89C rifle
      const gunBaseX = p.pos.x + px * 3.8 + fx * (3 - recoil);
      const gunBaseY = p.pos.y + py * 3.8 + fy * (3 - recoil);
      const gripX = gunBaseX + fx * 10;
      const gripY = gunBaseY + fy * 10;

      // Left support arm reaching across to handguard
      g.moveTo(p.pos.x - px * 8.5, p.pos.y - py * 8.5)
        .lineTo(gripX, gripY)
        .stroke({ width: 4.2, color: torsoColor, cap: 'round' });
      // Right trigger arm
      g.moveTo(p.pos.x + px * 8.2, p.pos.y + py * 8.2)
        .lineTo(gunBaseX + fx * 2, gunBaseY + fy * 2)
        .stroke({ width: 4.2, color: torsoColor, cap: 'round' });

      // Rifle body (receiver + barrel + muzzle brake + tactical light module)
      g.moveTo(gunBaseX - fx * 3, gunBaseY - fy * 3)
        .lineTo(gunBaseX + fx * 22, gunBaseY + fy * 22)
        .stroke({ width: 4.2, color: 0x0f172a, cap: 'square' });
      g.moveTo(gunBaseX, gunBaseY)
        .lineTo(gunBaseX + fx * 21, gunBaseY + fy * 21)
        .stroke({ width: 2.6, color: 0xcbd5e1 });
      // Muzzle light glow dot
      g.circle(gunBaseX + fx * 15 - px * 2.6, gunBaseY + fy * 15 - py * 2.6, 1.8).fill({
        color: 0xfef3c7,
      });

      // Ballistic Helmet + NVG / Visor goggles
      const helmX = p.pos.x - fx * 1.2;
      const helmY = p.pos.y - fy * 1.2;
      g.circle(helmX, helmY, 6.8).fill({ color: 0x1b222c });
      g.circle(helmX, helmY, 6.8).stroke({ width: 1.3, color: 0x64748b });
      // Tactical visor strip pointing forward
      g.moveTo(helmX + fx * 4.5 - px * 3.2, helmY + fy * 4.5 - py * 3.2)
        .lineTo(helmX + fx * 4.5 + px * 3.2, helmY + fy * 4.5 + py * 3.2)
        .stroke({ width: 2.0, color: 0x38bdf8, cap: 'round' });

      // Muzzle flash burst
      if (p.muzzleFlashTimer > 0) {
        const mx = gunBaseX + fx * 23;
        const my = gunBaseY + fy * 23;
        g.circle(mx, my, 10).fill({ color: 0xfef08a, alpha: 0.95 });
        g.circle(mx, my, 17).fill({ color: 0xf97316, alpha: 0.45 });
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
