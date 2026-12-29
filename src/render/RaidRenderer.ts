import { Application, Container } from 'pixi.js';
import type { RaidWorld } from '../game/RaidWorld';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../shared/constants';
import type { Vec2 } from '../shared/types';
import { EntityRenderer } from './EntityRenderer';
import { FultonRenderer } from './FultonRenderer';
import { LightingRenderer } from './LightingRenderer';
import { MapRenderer } from './MapRenderer';

export class RaidRenderer {
  private app: Application | null = null;
  private worldContainer = new Container();
  private mapRenderer: MapRenderer | null = null;
  private entityRenderer = new EntityRenderer();
  private lightingRenderer: LightingRenderer | null = null;
  private fultonRenderer = new FultonRenderer();
  private time = 0;
  private lastCamLeft = 0;
  private lastCamTop = 0;
  private hostEl: HTMLElement;

  constructor(hostEl: HTMLElement) {
    this.hostEl = hostEl;
  }

  async init(world: RaidWorld): Promise<void> {
    const app = new Application();
    await app.init({
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      backgroundColor: 0x06080b,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    this.app = app;
    this.hostEl.appendChild(app.canvas);

    this.mapRenderer = new MapRenderer(world.map);
    this.lightingRenderer = new LightingRenderer();

    this.worldContainer.addChild(this.mapRenderer.container);
    this.worldContainer.addChild(this.entityRenderer.container);

    app.stage.addChild(this.worldContainer);
    app.stage.addChild(this.lightingRenderer.darknessSprite);
    app.stage.addChild(this.lightingRenderer.overLightContainer);
    app.stage.addChild(this.fultonRenderer.container);

    this.render(world, 0);
  }

  screenToWorld(clientX: number, clientY: number): Vec2 {
    if (!this.app) return { x: 0, y: 0 };
    const rect = this.app.canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const ly = ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    return {
      x: lx + this.lastCamLeft,
      y: ly + this.lastCamTop,
    };
  }

  render(world: RaidWorld, dt: number): void {
    if (!this.app || !this.mapRenderer || !this.lightingRenderer) return;
    this.time += dt;

    const shakeX = world.shakeAmount > 0.2 ? (Math.random() - 0.5) * world.shakeAmount * 2 : 0;
    const shakeY = world.shakeAmount > 0.2 ? (Math.random() - 0.5) * world.shakeAmount * 2 : 0;

    const camLeft = Math.max(
      0,
      Math.min(world.map.width - LOGICAL_WIDTH, world.cameraPos.x - LOGICAL_WIDTH / 2)
    );
    const camTop = Math.max(
      0,
      Math.min(world.map.height - LOGICAL_HEIGHT, world.cameraPos.y - LOGICAL_HEIGHT / 2)
    );
    this.lastCamLeft = camLeft;
    this.lastCamTop = camTop;

    this.worldContainer.position.set(-camLeft + shakeX, -camTop + shakeY);

    this.mapRenderer.update(this.time);
    this.entityRenderer.update(world, this.time);
    this.lightingRenderer.update(world, camLeft - shakeX, camTop - shakeY, this.time);
    this.fultonRenderer.update(world, camLeft - shakeX, camTop - shakeY);
  }

  destroy(): void {
    if (this.app) {
      try {
        this.app.destroy(true, { children: true, texture: true });
      } catch {
        // Ignore Pixi teardown warnings on rapid scene swap
      }
      this.app = null;
    }
  }
}
