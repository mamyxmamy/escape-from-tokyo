import { Container, Graphics, Text } from 'pixi.js';
import type { RaidWorld } from '../game/RaidWorld';
import { FULTON_LAUNCH_DURATION_SEC, TIER_META } from '../shared/constants';

export class FultonRenderer {
  readonly container = new Container();
  private g = new Graphics();
  private label: Text;

  constructor() {
    this.container.addChild(this.g);
    this.label = new Text({
      text: 'FULTON EMERGENCY LAUNCH',
      style: {
        fontFamily: '"Share Tech Mono", monospace',
        fontSize: 13,
        fontWeight: '700',
        fill: 0xfef3c7,
        stroke: { color: 0x05070a, width: 4 },
        letterSpacing: 2,
      },
    });
    this.label.anchor.set(0.5);
    this.label.visible = false;
    this.container.addChild(this.label);
  }

  update(world: RaidWorld, camLeft: number, camTop: number, viewW: number, viewH: number): void {
    const g = this.g;
    g.clear();
    if (world.phase !== 'fulton_launch') {
      this.label.visible = false;
      return;
    }

    const t = Math.min(1, world.fultonTimer / FULTON_LAUNCH_DURATION_SEC);
    const ox = world.fultonLaunchOrigin.x - camLeft;
    const oy = world.fultonLaunchOrigin.y - camTop;
    const pocket = world.loot.safetyPocket;

    const launchProg = Math.max(0, (t - 0.28) / 0.72);
    const ease = launchProg * launchProg * launchProg;
    const podY = oy - ease * (viewH * 0.9);
    const balloonScale = Math.min(1, t / 0.26);

    const clampedX = Math.max(210, Math.min(viewW - 210, ox));
    const clampedY = Math.max(96, Math.min(viewH - 72, oy + 46));

    if (pocket.length > 0) {
      // Tension cable with shimmer sparks
      const cableAlpha = 0.78 * (1 - launchProg * 0.65);
      g.moveTo(ox, oy)
        .lineTo(ox, podY - 22)
        .stroke({ width: 2.2, color: 0xe2e8f0, alpha: cableAlpha });
      if (t > 0.2 && t < 0.78) {
        for (let i = 0; i < 6; i++) {
          const cy = oy - ((world.fultonTimer * 260 + i * 65) % Math.max(20, oy - podY + 12));
          const sx = ox + Math.sin(world.fultonTimer * 35 + i * 2.1) * 5;
          g.circle(sx, cy, 1.8).fill({ color: i % 2 === 0 ? 0xfef08a : 0xf97316, alpha: 0.9 });
        }
      }

      // Ground ignition blast shockwave & smoke ring
      if (t > 0.24) {
        const ringR = 16 + launchProg * 125;
        g.circle(ox, oy, ringR).stroke({
          width: 4.5 * (1 - launchProg),
          color: 0xf59e0b,
          alpha: Math.max(0, 1 - launchProg),
        });
        g.circle(ox, oy, ringR * 0.65).fill({
          color: 0x94a3b8,
          alpha: Math.max(0, (1 - launchProg) * 0.22),
        });
        // Rocket ignition exhaust plume beneath canister
        const flick = 0.8 + 0.35 * Math.sin(world.fultonTimer * 52);
        const plumeLen = (48 + launchProg * 115) * flick;
        g.moveTo(ox - 10, podY + 12)
          .lineTo(ox, podY + 12 + plumeLen)
          .lineTo(ox + 10, podY + 12)
          .closePath()
          .fill({ color: 0xf97316, alpha: 0.82 });
        g.moveTo(ox - 5, podY + 12)
          .lineTo(ox, podY + 12 + plumeLen * 0.68)
          .lineTo(ox + 5, podY + 12)
          .closePath()
          .fill({ color: 0xfef08a, alpha: 0.96 });
      }

      // Extraction canister body
      g.roundRect(ox - 20, podY - 13, 40, 26, 6).fill({ color: 0x111827 });
      g.roundRect(ox - 20, podY - 13, 40, 26, 6).stroke({ width: 2.2, color: 0xf59e0b });
      g.rect(ox - 16, podY - 9, 32, 3).fill({ color: 0xfbbf24, alpha: 0.65 });

      const step = pocket.length >= 3 ? 10 : 12;
      pocket.forEach((item, i) => {
        const ix = ox + (i - (pocket.length - 1) / 2) * step;
        const col = TIER_META[item.tier].hex;
        g.circle(ix, podY + 2, pocket.length >= 3 ? 4.2 : 5).fill({ color: col });
        g.circle(ix, podY + 2, 2.0).fill({ color: 0xffffff, alpha: 0.8 });
      });

      // Ribbed high-altitude extraction balloon canopy
      const br = 24 * balloonScale;
      const by = podY - 50 * balloonScale;
      g.moveTo(ox - 12, podY - 13)
        .lineTo(ox - br * 0.78, by + br * 0.45)
        .stroke({ width: 1.6, color: 0xcbd5e1 });
      g.moveTo(ox + 12, podY - 13)
        .lineTo(ox + br * 0.78, by + br * 0.45)
        .stroke({ width: 1.6, color: 0xcbd5e1 });
      g.circle(ox, by, br).fill({ color: 0xea580c });
      // Vertical ribbed canopy panels (alternating high-vis amber & ivory)
      g.ellipse(ox, by, br * 0.48, br * 0.96).fill({ color: 0xfef3c7, alpha: 0.9 });
      g.ellipse(ox, by, br * 0.48, br * 0.96).stroke({ width: 1.4, color: 0x7c2d12, alpha: 0.7 });
      g.circle(ox, by, br).stroke({ width: 2.2, color: 0xfef3c7 });
      g.ellipse(ox, by, br * 0.14, br * 0.96).stroke({ width: 1.2, color: 0x7c2d12, alpha: 0.5 });

      // Strobe beacon atop balloon
      if (Math.sin(world.fultonTimer * 24) > 0) {
        g.circle(ox, by - br - 2, 12).fill({ color: 0xef4444, alpha: 0.3 });
        g.circle(ox, by - br - 2, 5.5).fill({ color: 0xef4444 });
        g.circle(ox, by - br - 2, 2.5).fill({ color: 0xffffff });
      }

      // Skyward flash burst as canister breaks stratosphere
      if (t > 0.84) {
        const fp = (t - 0.84) / 0.16;
        g.circle(ox, Math.max(24, podY), 40 + fp * 220).fill({
          color: 0xfef9c3,
          alpha: (1 - fp) * 0.35,
        });
      }

      this.label.visible = true;
      this.label.text = `FULTON // 安全ポケット ${pocket.length}枠 緊急射出中`;
      this.label.position.set(clampedX, clampedY);
    } else {
      g.circle(ox, oy, 24 + t * 50).stroke({ width: 3, color: 0xef4444, alpha: Math.max(0, 1 - t) });
      this.label.visible = true;
      this.label.text = 'KIA // 安全ポケット空（回収対象なし）';
      this.label.position.set(clampedX, clampedY);
    }
  }
}
