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
        fontSize: 14,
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

  update(world: RaidWorld, camLeft: number, camTop: number): void {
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

    // 0..0.32: balloon inflates; 0.32..1: rockets skyward!
    const launchProg = Math.max(0, (t - 0.28) / 0.72);
    const ease = launchProg * launchProg * launchProg;
    const podY = oy - ease * 620;
    const balloonScale = Math.min(1, t / 0.26);

    if (pocket.length > 0) {
      // Recovery cable tether
      g.moveTo(ox, oy).lineTo(ox, podY - 22).stroke({ width: 2, color: 0xe2e8f0, alpha: 0.7 * (1 - launchProg * 0.7) });

      // Small launch smoke / jet ring
      if (t > 0.25) {
        const ringR = 14 + launchProg * 95;
        g.circle(ox, oy, ringR).stroke({
          width: 4 * (1 - launchProg),
          color: 0xf59e0b,
          alpha: Math.max(0, 1 - launchProg),
        });
      }

      // Ejection pod capsule holding protected safety-pocket orbs
      g.roundRect(ox - 16, podY - 12, 32, 24, 6).fill({ color: 0x1e293b });
      g.roundRect(ox - 16, podY - 12, 32, 24, 6).stroke({ width: 2, color: 0xf59e0b });

      pocket.forEach((item, i) => {
        const ix = ox + (pocket.length === 1 ? 0 : i === 0 ? -7 : 7);
        const col = TIER_META[item.tier].hex;
        g.circle(ix, podY, 5).fill({ color: col });
      });

      // Inflating orange-white Fulton recovery balloon above pod
      const br = 22 * balloonScale;
      g.moveTo(ox - 10, podY - 12).lineTo(ox - br * 0.7, podY - 40 * balloonScale).stroke({
        width: 1.5,
        color: 0xcbd5e1,
      });
      g.moveTo(ox + 10, podY - 12).lineTo(ox + br * 0.7, podY - 40 * balloonScale).stroke({
        width: 1.5,
        color: 0xcbd5e1,
      });
      g.circle(ox, podY - 48 * balloonScale, br).fill({ color: 0xf97316 });
      g.circle(ox, podY - 48 * balloonScale, br).stroke({ width: 2, color: 0xfef3c7 });
      g.circle(ox, podY - 48 * balloonScale, br * 0.45).fill({ color: 0xfef3c7, alpha: 0.8 });

      // Strobe beacon
      if (Math.sin(world.fultonTimer * 22) > 0) {
        g.circle(ox, podY - 48 * balloonScale - br, 6).fill({ color: 0xef4444 });
      }

      this.label.visible = true;
      this.label.style.fontSize = 13;
      this.label.text = `FULTON // 安全ポケット ${pocket.length}枠 緊急射出中`;
      const clampedX = Math.max(210, Math.min(1070, ox));
      const clampedY = Math.max(96, Math.min(640, oy + 46));
      this.label.position.set(clampedX, clampedY);
    } else {
      // No safety pocket items — stark KIA marker pulse
      g.circle(ox, oy, 24 + t * 50).stroke({ width: 3, color: 0xef4444, alpha: Math.max(0, 1 - t) });
      this.label.visible = true;
      this.label.style.fontSize = 13;
      this.label.text = 'KIA // 安全ポケット空（回収対象なし）';
      const clampedX = Math.max(210, Math.min(1070, ox));
      const clampedY = Math.max(96, Math.min(640, oy + 42));
      this.label.position.set(clampedX, clampedY);
    }
  }
}
