import { Application, Container } from 'pixi.js';
import { viewportManager } from '../core/ViewportManager';
import type { RaidWorld } from '../game/RaidWorld';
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
  private viewW = 1280;
  private viewH = 720;
  private unsubResize: (() => void) | null = null;

  constructor(private readonly hostEl: HTMLElement) {}

  async init(world: RaidWorld): Promise<void> {
    const initial = viewportManager.getSize();
    this.viewW = initial.width;
    this.viewH = initial.height;

    const app = new Application();
    await app.init({
      width: this.viewW,
      height: this.viewH,
      backgroundColor: 0x111824,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    this.app = app;
    this.hostEl.appendChild(app.canvas);

    this.mapRenderer = new MapRenderer(world.map);
    this.lightingRenderer = new LightingRenderer(this.viewW, this.viewH);

    this.worldContainer.addChild(this.mapRenderer.container);
    this.worldContainer.addChild(this.entityRenderer.container);

    app.stage.addChild(this.worldContainer);
    app.stage.addChild(this.lightingRenderer.darknessSprite);
    app.stage.addChild(this.lightingRenderer.overLightContainer);
    app.stage.addChild(this.fultonRenderer.container);

    this.unsubResize = viewportManager.onChange((sz) => {
      this.viewW = sz.width;
      this.viewH = sz.height;
      this.app?.renderer.resize(sz.width, sz.height);
      this.lightingRenderer?.resize(sz.width, sz.height);
    });

    this.render(world, 0);
  }

  screenToWorld(clientX: number, clientY: number): Vec2 {
    if (!this.app) return { x: 0, y: 0 };
    const rect = this.app.canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * this.viewW;
    const ly = ((clientY - rect.top) / rect.height) * this.viewH;
    return {
      x: lx + this.lastCamLeft,
      y: ly + this.lastCamTop,
    };
  }

  render(world: RaidWorld, dt: number): void {
    if (!this.app || !this.mapRenderer || !this.lightingRenderer) return;
    this.time += dt;

    const shakeX =
      dt > 0 && world.shakeAmount > 0.2 ? (Math.random() - 0.5) * world.shakeAmount * 2 : 0;
    const shakeY =
      dt > 0 && world.shakeAmount > 0.2 ? (Math.random() - 0.5) * world.shakeAmount * 2 : 0;

    const camLeft = Math.max(
      0,
      Math.min(Math.max(0, world.map.width - this.viewW), world.cameraPos.x - this.viewW / 2)
    );
    const camTop = Math.max(
      0,
      Math.min(Math.max(0, world.map.height - this.viewH), world.cameraPos.y - this.viewH / 2)
    );
    this.lastCamLeft = camLeft;
    this.lastCamTop = camTop;

    this.worldContainer.position.set(-camLeft + shakeX, -camTop + shakeY);

    this.mapRenderer.update(this.time);
    this.entityRenderer.update(world, this.time);
    this.lightingRenderer.update(world, camLeft - shakeX, camTop - shakeY, this.time);
    this.fultonRenderer.update(world, camLeft - shakeX, camTop - shakeY, this.viewW, this.viewH);
  }

  destroy(): void {
    this.unsubResize?.();
    this.unsubResize = null;
    this.mapRenderer?.destroy();
    this.mapRenderer = null;
    if (this.app) {
      try {
        this.app.destroy(true, { children: true, texture: true });
      } catch {
        // Ignore teardown warnings
      }
      this.app = null;
    }
  }
}
