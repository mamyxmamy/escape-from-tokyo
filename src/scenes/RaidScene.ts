import { InputManager } from '../core/InputManager';
import { RaidWorld } from '../game/RaidWorld';
import type { CoopClient } from '../net/CoopClient';
import { RaidRenderer } from '../render/RaidRenderer';
import type { AreaDefinition, RaidResultSummary, WeaponComputedStats } from '../shared/types';
import { RaidHud } from '../ui/RaidHud';

export class RaidScene {
  readonly element: HTMLDivElement;
  private world: RaidWorld;
  private renderer: RaidRenderer;
  private hud: RaidHud;
  private input: InputManager;
  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private destroyed = false;
  private wasFrozen = false;
  private boundKeyPick: (e: KeyboardEvent) => void;

  constructor(
    area: AreaDefinition,
    stageRoot: HTMLElement,
    loadoutStats: WeaponComputedStats,
    onRaidComplete: (summary: RaidResultSummary) => void,
    coopClient: CoopClient | null = null
  ) {
    this.element = document.createElement('div');
    this.element.className = 'scene-layer raid-scene';

    const canvasHost = document.createElement('div');
    canvasHost.className = 'raid-canvas-host';
    this.element.appendChild(canvasHost);

    this.input = new InputManager(stageRoot);
    this.world = new RaidWorld(
      area,
      loadoutStats,
      (summary) => {
        if (!this.destroyed) {
          onRaidComplete(summary);
        }
      },
      coopClient
    );
    this.renderer = new RaidRenderer(canvasHost);
    this.hud = new RaidHud(() => this.world, this.input, stageRoot, () => {
      const enabled = this.renderer.toggleAerialRoofBlend();
      this.world.showAnnouncement(
        this.world.map.geoOverlay
          ? `航空写真 屋上透過ブレンド: ${enabled ? 'ON（0.50）' : 'OFF（不透明）'}`
          : 'このエリアは航空写真（geoOverlay）未使用のため通常表示です',
        'normal',
        2.8
      );
      return enabled;
    });
    this.element.appendChild(this.hud.element);

    this.input.attach(
      (cx, cy) => this.renderer.screenToWorld(cx, cy),
      (move, aim) => this.hud.updatePuniconVisuals(move, aim),
      () => this.hud.bagModal.toggle()
    );

    this.boundKeyPick = (e: KeyboardEvent) => {
      if ((e.code === 'KeyM' || e.key.toLowerCase() === 'm') && !e.repeat) {
        this.hud.toggleMinimapMode();
        return;
      }
      if (!this.world.isTimeFrozen()) return;
      const choices = this.world.buffs.getPendingChoices();
      if (!choices) return;
      if (e.code === 'Digit1' && choices[0]) this.world.pickBuff(choices[0].id);
      if (e.code === 'Digit2' && choices[1]) this.world.pickBuff(choices[1].id);
      if (e.code === 'Digit3' && choices[2]) this.world.pickBuff(choices[2].id);
    };
    window.addEventListener('keydown', this.boundKeyPick);

    void this.boot();
  }

  private async boot(): Promise<void> {
    await this.renderer.init(this.world);
    if (this.destroyed) return;
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private loop = (ts: number): void => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    const snap = this.input.consumeSnapshot();
    this.world.update(dt, snap);

    const isFrozen = this.world.isTimeFrozen();
    if (isFrozen && !this.wasFrozen) {
      this.input.reset();
    }
    this.wasFrozen = isFrozen;

    if (!isFrozen) {
      this.time += dt;
    }

    this.renderer.render(this.world, isFrozen ? 0 : dt);
    this.hud.update(this.world, this.time);

    this.rafId = requestAnimationFrame(this.loop);
  };

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.boundKeyPick);
    this.input.detach();
    this.world.destroy();
    this.renderer.destroy();
    this.element.remove();
  }
}
