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

      // Runner alerted sprint afterimage ghosts (2 translucent trailing silhouettes)
      if (z.type === 'runner' && z.alerted) {
        for (let ai = 2; ai >= 1; ai--) {
          const ax = z.pos.x - fx * ai * 8.5;
          const ay = z.pos.y - fy * ai * 8.5;
          g.circle(ax, ay, z.radius * (0.9 - ai * 0.1)).fill({
            color: st.accentColor,
            alpha: 0.16 / ai,
          });
        }
      }

      // Elite dark bio-miasma aura & pulsing tendrils
      if (z.type === 'elite') {
        const mp = 0.55 + 0.45 * Math.sin(time * 4.5 + z.pos.x * 0.03);
        g.circle(z.pos.x, z.pos.y, z.radius + 11 + mp * 4).fill({
          color: 0x450a0a,
          alpha: 0.24,
        });
        g.circle(z.pos.x, z.pos.y, z.radius + 9 + mp * 3).stroke({
          width: 1.6,
          color: 0xef4444,
          alpha: 0.45 * mp,
        });
      }

      // Ground drop shadow (slightly lunged forward during melee swipe)
      const lungeFrac =
        z.attackTimer > z.attackCooldown * 0.65
          ? (z.attackTimer - z.attackCooldown * 0.65) / Math.max(0.05, z.attackCooldown * 0.35)
          : 0;
      const lungeOff = lungeFrac * 6.5 * s;
      const zx = z.pos.x + fx * lungeOff;
      const zy = z.pos.y + fy * lungeOff;

      g.ellipse(zx + 2, zy + 4, z.radius * 1.15, z.radius * 0.85).fill({
        color: 0x000000,
        alpha: 0.44,
      });

      // Cryo chilled aura
      if (z.chillTimer > 0) {
        g.circle(zx, zy, z.radius + 5).stroke({
          width: 2,
          color: 0x38bdf8,
          alpha: 0.72,
        });
      }

      // Incendiary burning glow
      if (z.burnTimer > 0) {
        const flick = 0.45 + 0.35 * Math.sin(time * 18 + z.pos.x);
        g.circle(zx, zy, z.radius + 6).fill({
          color: 0xf97316,
          alpha: flick * 0.42,
        });
        g.circle(zx, zy, z.radius + 3.5).stroke({
          width: 1.8,
          color: 0xfde047,
          alpha: flick,
        });
      }

      // Shrieker exposure warning halo & dual acoustic shock rings
      if (z.type === 'shrieker') {
        if (z.lightExposure > 0.05) {
          const p = Math.min(1, z.lightExposure / shriekerMax);
          g.circle(zx, zy, z.radius + 6 + p * 10).stroke({
            width: 2.2,
            color: 0xfde047,
            alpha: 0.4 + p * 0.6,
          });
        }
        if (z.screamRingTimer > 0) {
          const progress = 1 - z.screamRingTimer / 0.85;
          g.circle(zx, zy, z.radius + progress * 230).stroke({
            width: 3.8 * (1 - progress),
            color: 0xfde047,
            alpha: 1 - progress,
          });
          const p2 = Math.max(0, progress - 0.18);
          if (p2 > 0) {
            g.circle(zx, zy, z.radius + p2 * 185).stroke({
              width: 2.4 * (1 - p2),
              color: 0xf97316,
              alpha: (1 - p2) * 0.78,
            });
          }
        }
      }

      // Animated feet
      g.circle(zx - px * 4.5 * s + fx * stride, zy - py * 4.5 * s + fy * stride, 3.0 * s).fill({
        color: 0x11151b,
      });
      g.circle(zx + px * 4.5 * s - fx * stride, zy + py * 4.5 * s - fy * stride, 3.0 * s).fill({
        color: 0x11151b,
      });

      // Reaching arms (silhouette differs per zombie archetype!)
      const armReach =
        (z.type === 'runner' ? 11.5 * s : z.type === 'elite' ? 14 * s : z.type === 'shrieker' ? 10 * s : 9.5 * s) +
        lungeFrac * 6 * s;
      const armSpread = z.type === 'shrieker' ? 11.5 * s : 8.5 * s;
      const armWidth = z.type === 'elite' ? 5.6 * s : z.type === 'riot' ? 4.4 * s : 3.4 * s;
      const leftArmX = zx - px * armSpread + fx * (armReach + sway * 1.8);
      const leftArmY = zy - py * armSpread + fy * (armReach + sway * 1.8);
      const rightArmX = zx + px * armSpread + fx * (armReach - sway * 1.8);
      const rightArmY = zy + py * armSpread + fy * (armReach - sway * 1.8);

      g.moveTo(zx - px * 7 * s, zy - py * 7 * s)
        .lineTo(leftArmX, leftArmY)
        .stroke({ width: armWidth, color: baseColor, cap: 'round' });
      g.moveTo(zx + px * 7 * s, zy + py * 7 * s)
        .lineTo(rightArmX, rightArmY)
        .stroke({ width: armWidth, color: baseColor, cap: 'round' });

      // Melee claw swipe arc during attack lunge
      if (lungeFrac > 0.05) {
        const swipeR = z.radius + 11 * s;
        g.arc(zx, zy, swipeR, z.facing - 0.85, z.facing + 0.85).stroke({
          width: 3.0 * lungeFrac,
          color: z.type === 'elite' ? 0xf87171 : 0xfecaca,
          alpha: 0.78 * lungeFrac,
          cap: 'round',
        });
      }

      // Torso / Shoulders (wider broad shoulders than circle)
      const shW = z.type === 'elite' ? 13 * s : z.type === 'riot' ? 11.5 * s : 10 * s;
      const shH = z.type === 'runner' ? 7.2 * s : 8.2 * s;
      g.circle(zx - px * (shW * 0.48), zy - py * (shW * 0.48), shH * 0.72).fill({
        color: baseColor,
      });
      g.circle(zx + px * (shW * 0.48), zy + py * (shW * 0.48), shH * 0.72).fill({
        color: baseColor,
      });
      g.circle(zx, zy, shH * 0.88).fill({ color: baseColor });
      g.circle(zx, zy, shH * 0.9).stroke({
        width: z.type === 'elite' ? 2.4 : 1.3,
        color: st.accentColor,
        alpha: z.hitFlash > 0 ? 1 : 0.82,
      });

      // Archetype back / shoulder details
      if (z.type === 'elite') {
        const pulse = 0.6 + 0.4 * Math.sin(time * 7 + z.pos.x);
        g.circle(zx - fx * 3, zy - fy * 3, 5.2 * s).fill({
          color: 0xef4444,
          alpha: pulse * 0.85,
        });
        g.circle(zx - px * 8.5 * s, zy - py * 8.5 * s, 3.6 * s).fill({
          color: 0x7f1d1d,
        });
        g.circle(zx + px * 8.5 * s, zy + py * 8.5 * s, 3.6 * s).fill({
          color: 0x7f1d1d,
        });
      } else if (z.type === 'shrieker') {
        const sp = 0.65 + 0.35 * Math.sin(time * 11 + z.pos.y);
        g.circle(zx + fx * 3 * s, zy + fy * 3 * s, 5.6 * s).fill({
          color: 0xfde047,
          alpha: sp * 0.5,
        });
      }

      // Head
      const headX = zx + fx * 3.0 * s;
      const headY = zy + fy * 3.0 * s;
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
        const sx = zx + fx * (z.radius + 5);
        const sy = zy + fy * (z.radius + 5);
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
        const bx = zx - bw / 2;
        const by = zy - z.radius - 10;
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

      // Two-handed arm stance holding TYPE-89C rifle (with reload hand cycling animation)
      const modVis = world.loadoutStats.equippedVisuals;
      const muzzleTier = modVis?.muzzleTier ?? 0;
      const sightTier = modVis?.sightTier ?? 0;
      const magTier = modVis?.magazineTier ?? 0;
      const lightTier = modVis?.lightTier ?? 0;
      const subTier = modVis?.subweaponTier ?? 0;

      const reloadProg =
        p.reloading && p.reloadDurationSec > 0
          ? 1 - p.reloadTimer / p.reloadDurationSec
          : 0;
      const reloadDip = p.reloading ? Math.sin(reloadProg * Math.PI) : 0;
      const gunBaseX = p.pos.x + px * (3.8 - reloadDip * 1.4) + fx * (3 - recoil - reloadDip * 2.2);
      const gunBaseY = p.pos.y + py * (3.8 - reloadDip * 1.4) + fy * (3 - recoil - reloadDip * 2.2);
      const gripX = p.reloading
        ? gunBaseX + fx * (5 + reloadDip * 2) - px * (2.5 + reloadDip * 4)
        : gunBaseX + fx * 10;
      const gripY = p.reloading
        ? gunBaseY + fy * (5 + reloadDip * 2) - py * (2.5 + reloadDip * 4)
        : gunBaseY + fy * 10;

      // Left support arm reaching across to handguard (cycles mag well during reload)
      g.moveTo(p.pos.x - px * 8.5, p.pos.y - py * 8.5)
        .lineTo(gripX, gripY)
        .stroke({ width: 4.2, color: torsoColor, cap: 'round' });
      // Right trigger arm
      g.moveTo(p.pos.x + px * 8.2, p.pos.y + py * 8.2)
        .lineTo(gunBaseX + fx * 2, gunBaseY + fy * 2)
        .stroke({ width: 4.2, color: torsoColor, cap: 'round' });

      // Magazine visual (curved box / extended / twin-drum for high tier)
      if (!p.reloading || reloadProg > 0.55) {
        const magCol = magTier >= 4 ? 0xf59e0b : magTier >= 2 ? 0x64748b : 0x334155;
        if (magTier >= 3) {
          // Twin-drum magazine bulges on either side of receiver
          g.circle(gunBaseX + fx * 8 - px * 3.8, gunBaseY + fy * 8 - py * 3.8, 3.0).fill({ color: magCol });
          g.circle(gunBaseX + fx * 8 + px * 3.8, gunBaseY + fy * 8 + py * 3.8, 3.0).fill({ color: magCol });
        } else if (magTier >= 1) {
          g.moveTo(gunBaseX + fx * 8 - px * 3.2, gunBaseY + fy * 8 - py * 3.2)
            .lineTo(gunBaseX + fx * 8 + px * 1.8, gunBaseY + fy * 8 + py * 1.8)
            .stroke({ width: 2.8, color: magCol });
        }
      }

      // Underbarrel grenade launcher subweapon tube
      if (subTier > 0) {
        g.moveTo(gunBaseX + fx * 9 + px * 2.5, gunBaseY + fy * 9 + py * 2.5)
          .lineTo(gunBaseX + fx * 19 + px * 2.5, gunBaseY + fy * 19 + py * 2.5)
          .stroke({
            width: 3.4,
            color: subTier >= 4 ? 0xd97706 : 0x3f6212,
            cap: 'round',
          });
      }

      // Rifle body (receiver + barrel + muzzle brake/suppressor)
      const barrelLen = muzzleTier >= 3 ? 27 : muzzleTier >= 1 ? 25 : 22;
      g.moveTo(gunBaseX - fx * 3, gunBaseY - fy * 3)
        .lineTo(gunBaseX + fx * barrelLen, gunBaseY + fy * barrelLen)
        .stroke({ width: 4.2, color: 0x0f172a, cap: 'square' });
      g.moveTo(gunBaseX, gunBaseY)
        .lineTo(gunBaseX + fx * Math.min(21, barrelLen - 1), gunBaseY + fy * Math.min(21, barrelLen - 1))
        .stroke({ width: 2.6, color: 0xcbd5e1 });

      // Muzzle attachment (compensator / suppressor cylinder)
      if (muzzleTier > 0) {
        g.moveTo(gunBaseX + fx * 19, gunBaseY + fy * 19)
          .lineTo(gunBaseX + fx * barrelLen, gunBaseY + fy * barrelLen)
          .stroke({
            width: muzzleTier >= 4 ? 5.0 : 4.2,
            color: muzzleTier >= 4 ? 0x64748b : 0x334155,
            cap: 'butt',
          });
      }

      // Optic sight housing & glowing reticle dot atop receiver
      if (sightTier > 0) {
        g.rect(gunBaseX + fx * 4 - 2.6, gunBaseY + fy * 4 - 2.6, 5.2, 5.2).fill({
          color: 0x1e293b,
        });
        g.circle(gunBaseX + fx * 4, gunBaseY + fy * 4, 1.5).fill({
          color: sightTier >= 4 ? 0x38bdf8 : sightTier >= 2 ? 0x4ade80 : 0xef4444,
        });
      }

      // Side tactical light / laser box
      const lightGlow = lightTier >= 4 ? 0x7dd3fc : 0xfef3c7;
      g.circle(gunBaseX + fx * 15 - px * (lightTier > 0 ? 3.2 : 2.6), gunBaseY + fy * 15 - py * (lightTier > 0 ? 3.2 : 2.6), lightTier >= 3 ? 2.4 : 1.8).fill({
        color: lightGlow,
      });

      // Reload progress arc around operator during reload
      if (p.reloading) {
        g.arc(p.pos.x, p.pos.y, p.radius + 11, -Math.PI / 2, -Math.PI / 2 + reloadProg * Math.PI * 2).stroke({
          width: 2.2,
          color: 0xfde68a,
          alpha: 0.85,
        });
      }

      // Ballistic Helmet + NVG / Visor goggles
      const helmX = p.pos.x - fx * 1.2;
      const helmY = p.pos.y - fy * 1.2;
      g.circle(helmX, helmY, 6.8).fill({ color: 0x1b222c });
      g.circle(helmX, helmY, 6.8).stroke({ width: 1.3, color: 0x64748b });
      // Tactical visor strip pointing forward
      g.moveTo(helmX + fx * 4.5 - px * 3.2, helmY + fy * 4.5 - py * 3.2)
        .lineTo(helmX + fx * 4.5 + px * 3.2, helmY + fy * 4.5 + py * 3.2)
        .stroke({ width: 2.0, color: 0x38bdf8, cap: 'round' });

      // Muzzle flash burst (3-spike tactical star + warm outer glow)
      if (p.muzzleFlashTimer > 0) {
        const mx = gunBaseX + fx * (barrelLen + 1);
        const my = gunBaseY + fy * (barrelLen + 1);
        const fl = 0.85 + Math.random() * 0.35;
        g.circle(mx, my, 17 * fl).fill({ color: 0xf97316, alpha: 0.32 });
        // Forward primary flame spike
        g.moveTo(mx, my)
          .lineTo(mx + fx * 22 * fl + px * 3.5, my + fy * 22 * fl + py * 3.5)
          .lineTo(mx + fx * 28 * fl, my + fy * 28 * fl)
          .lineTo(mx + fx * 22 * fl - px * 3.5, my + fy * 22 * fl - py * 3.5)
          .closePath()
          .fill({ color: 0xfef08a, alpha: 0.94 });
        // Twin angled side vents (muzzle brake flash)
        for (const sgn of [-1, 1]) {
          const sx = mx + fx * 2 + px * sgn * 14 * fl;
          const sy = my + fy * 2 + py * sgn * 14 * fl;
          g.moveTo(mx, my)
            .lineTo(sx - fx * 3, sy - fy * 3)
            .lineTo(sx + fx * 3, sy + fy * 3)
            .closePath()
            .fill({ color: 0xfbbf24, alpha: 0.82 });
        }
        g.circle(mx + fx * 3, my + fy * 3, 6.2 * fl).fill({ color: 0xffffff, alpha: 0.96 });
      }
    }

    // Bullets + attribute-coded gradient tracers
    for (const b of world.bullets) {
      if (Math.abs(b.x - camX) > cullX || Math.abs(b.y - camY) > cullY) continue;
      let tailColor = 0xfef08a;
      let coreColor = 0xffffff;
      let width = 2.2;
      let tailScale = 1.0;
      switch (b.tracerKind) {
        case 'explosive':
          tailColor = 0xfb923c;
          coreColor = 0xfef08a;
          width = 3.2;
          tailScale = 1.35;
          break;
        case 'incendiary':
          tailColor = 0xf97316;
          coreColor = 0xfde047;
          width = 2.8;
          tailScale = 1.25;
          break;
        case 'cryo':
          tailColor = 0x38bdf8;
          coreColor = 0xe0f2fe;
          width = 2.6;
          tailScale = 1.2;
          break;
        case 'ap':
          tailColor = 0x818cf8;
          coreColor = 0xe0e7ff;
          width = 2.6;
          tailScale = 1.4;
          break;
        case 'ricochet':
          tailColor = 0x34d399;
          coreColor = 0xd1fae5;
          width = 2.4;
          tailScale = 1.25;
          break;
        default:
          tailColor = 0xfde68a;
          coreColor = 0xffffff;
          width = 2.2;
          tailScale = 1.15;
          break;
      }
      const tx = b.x - (b.x - b.prevX) * tailScale * 1.4;
      const ty = b.y - (b.y - b.prevY) * tailScale * 1.4;
      g.moveTo(tx, ty).lineTo(b.x, b.y).stroke({ width: width * 1.85, color: tailColor, alpha: 0.28 });
      g.moveTo(b.prevX, b.prevY).lineTo(b.x, b.y).stroke({ width, color: tailColor, alpha: 0.94 });
      g.circle(b.x, b.y, width * 0.92).fill({ color: coreColor });
    }

    // Grenades (smaller orange-gold tint for cluster mini bombs)
    for (const gr of world.grenades) {
      if (Math.abs(gr.x - camX) > cullX || Math.abs(gr.y - camY) > cullY) continue;
      if (gr.isMini) {
        g.circle(gr.x, gr.y, 4.0).fill({ color: 0xf97316 });
        g.circle(gr.x, gr.y, 1.8).fill({ color: 0xfef08a });
      } else {
        const blink = Math.sin(time * 24) > 0;
        g.circle(gr.x, gr.y, 5.5).fill({ color: 0x22c55e });
        g.circle(gr.x, gr.y, 2.6).fill({ color: blink ? 0xef4444 : 0xfef08a });
      }
    }

    // Drifting smoke / muzzle haze / blast plumes
    for (const sm of world.smokePuffs) {
      if (Math.abs(sm.x - camX) > cullX || Math.abs(sm.y - camY) > cullY) continue;
      const prog = sm.age / sm.maxAge;
      const r = sm.radius + sm.growRate * sm.age;
      const a = Math.max(0, sm.alpha * (1 - prog * prog));
      g.circle(sm.x, sm.y, r).fill({ color: sm.color, alpha: a });
    }

    // Multi-stage Explosions (white-hot core -> layered fireball -> expanding shockwave ring)
    for (const ex of world.explosions) {
      if (Math.abs(ex.x - camX) > cullX + ex.radius || Math.abs(ex.y - camY) > cullY + ex.radius) {
        continue;
      }
      const prog = ex.age / ex.maxAge;
      const r = ex.radius * (0.2 + prog * 0.8);
      const a = Math.max(0, 1 - prog);
      // Outer smoke/fire halo
      g.circle(ex.x, ex.y, r).fill({ color: ex.color, alpha: a * 0.34 });
      // Inner hot fireball during first 60%
      if (prog < 0.65) {
        const fp = 1 - prog / 0.65;
        g.circle(ex.x, ex.y, r * 0.62).fill({ color: 0xfef08a, alpha: fp * 0.72 });
      }
      // White-hot flash core during first 30%
      if (prog < 0.32) {
        const cp = 1 - prog / 0.32;
        g.circle(ex.x, ex.y, ex.radius * 0.35 * (0.5 + cp * 0.5)).fill({
          color: 0xffffff,
          alpha: cp * 0.92,
        });
      }
      // Crisp supersonic shockwave ring
      g.circle(ex.x, ex.y, r).stroke({ width: 5.5 * a + 0.8, color: 0xffffff, alpha: a * 0.82 });
    }

    // Sparks
    for (const sp of world.sparks) {
      if (Math.abs(sp.x - camX) > cullX || Math.abs(sp.y - camY) > cullY) continue;
      const a = Math.max(0, 1 - sp.age / sp.maxAge);
      g.circle(sp.x, sp.y, sp.size).fill({ color: sp.color, alpha: a });
    }
  }
}
