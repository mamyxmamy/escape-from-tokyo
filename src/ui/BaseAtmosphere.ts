import { viewportManager } from '../core/ViewportManager';

interface AshMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  warm: boolean;
}

/**
 * Diegetic rooftop atmosphere layer beneath BaseScene UI:
 * - Renders blinking red aviation beacons on the left radio tower and subtle drifting ash motes
 * - Draws a moody architectural rooftop silhouette fallback whenever base_rooftop.webp has not loaded
 */
export class BaseAtmosphere {
  readonly element: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private motes: AshMote[] = [];
  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private w = 1280;
  private h = 720;
  private unsubResize: (() => void) | null = null;

  constructor(private readonly bgImage: HTMLImageElement) {
    this.element = document.createElement('canvas');
    this.element.className = 'base-atmo-canvas';
    this.ctx = this.element.getContext('2d');

    const sz = viewportManager.getSize();
    this.resize(sz.width, sz.height);
    this.seedMotes();

    this.unsubResize = viewportManager.onChange((next) => {
      this.resize(next.width, next.height);
    });

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private resize(w: number, h: number): void {
    this.w = Math.max(320, w);
    this.h = Math.max(200, h);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.element.width = Math.round(this.w * dpr);
    this.element.height = Math.round(this.h * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  private seedMotes(): void {
    this.motes = Array.from({ length: 30 }, (_, i) => {
      const warm = i >= 18;
      return {
        x: warm ? this.w * (0.48 + Math.random() * 0.42) : Math.random() * this.w,
        y: Math.random() * this.h,
        vx: -8 + Math.random() * 16,
        vy: warm ? -(6 + Math.random() * 12) : -(10 + Math.random() * 18),
        size: 1 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.28,
        warm,
      };
    });
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.time += dt;
    this.draw(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private draw(dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = this.w;
    const H = this.h;
    ctx.clearRect(0, 0, W, H);

    const imageLoaded = this.bgImage.complete && this.bgImage.naturalWidth > 0;
    if (!imageLoaded) {
      this.drawRooftopFallback(ctx, W, H);
    }

    // Pulsing red aviation warning beacons aligned to radio tower antenna mast
    const pulse = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(this.time * 2.4)), 3);
    const beacons = imageLoaded
      ? [
          [W * 0.214, H * 0.228],
          [W * 0.244, H * 0.19],
          [W * 0.273, H * 0.268],
        ]
      : [
          [W * 0.22, H * 0.24],
          [W * 0.255, H * 0.19],
        ];

    for (const [bx, by] of beacons) {
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, 34);
      g.addColorStop(0, `rgba(255, 76, 54, ${0.85 * pulse})`);
      g.addColorStop(0.35, `rgba(255, 52, 36, ${0.32 * pulse})`);
      g.addColorStop(1, 'rgba(255, 52, 36, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 224, 212, ${pulse})`;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drifting rooftop ash & warm tungsten workbench dust
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.time * 1.4 + m.y * 0.02) * 8) * dt;
      m.y += m.vy * dt;
      if (m.y < -8 || m.x < -12 || m.x > W + 12) {
        m.x = m.warm ? W * (0.48 + Math.random() * 0.42) : Math.random() * W;
        m.y = H + 6;
      }
      ctx.fillStyle = m.warm
        ? `rgba(242, 194, 118, ${m.alpha})`
        : `rgba(218, 214, 206, ${m.alpha * 0.72})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawRooftopFallback(ctx: CanvasRenderingContext2D, W: number, H: number): void {
    // Moody Shinjuku night sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0f1318');
    sky.addColorStop(0.45, '#192028');
    sky.addColorStop(0.75, '#1d1c1d');
    sky.addColorStop(1, '#101215');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm tungsten ambient glow over the workbench zone (right)
    const lampGlow = ctx.createRadialGradient(W * 0.68, H * 0.56, 12, W * 0.68, H * 0.56, W * 0.34);
    lampGlow.addColorStop(0, 'rgba(242, 169, 0, 0.22)');
    lampGlow.addColorStop(0.45, 'rgba(180, 96, 26, 0.08)');
    lampGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, W, H);

    // Far skyline silhouettes
    ctx.fillStyle = '#0d1015';
    const towers = [
      [0.02, 0.32, 0.07],
      [0.10, 0.25, 0.06],
      [0.29, 0.22, 0.08],
      [0.39, 0.30, 0.07],
      [0.49, 0.20, 0.09],
      [0.61, 0.28, 0.08],
      [0.72, 0.24, 0.07],
      [0.82, 0.18, 0.10],
      [0.93, 0.29, 0.08],
    ];
    for (const [tx, ty, tw] of towers) {
      ctx.fillRect(tx * W, ty * H, tw * W, H * 0.55);
    }

    // Steel radio tower truss (left-center)
    ctx.strokeStyle = 'rgba(242, 237, 228, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.19, H * 0.64);
    ctx.lineTo(W * 0.235, H * 0.2);
    ctx.lineTo(W * 0.28, H * 0.64);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      const y = H * (0.24 + t * 0.38);
      const half = W * (0.008 + t * 0.036);
      ctx.beginPath();
      ctx.moveTo(W * 0.235 - half, y);
      ctx.lineTo(W * 0.235 + half, y);
      ctx.stroke();
    }

    // Concrete rooftop parapet & wet deck plane
    ctx.fillStyle = '#15181d';
    ctx.fillRect(0, H * 0.64, W, H * 0.36);
    ctx.fillStyle = '#262930';
    ctx.fillRect(0, H * 0.635, W, 5);

    // Subtle Fulton extraction pad markings on deck
    ctx.strokeStyle = 'rgba(242, 169, 0, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.2, H * 0.8);
    ctx.lineTo(W * 0.32, H * 0.7);
    ctx.lineTo(W * 0.44, H * 0.8);
    ctx.lineTo(W * 0.32, H * 0.9);
    ctx.closePath();
    ctx.stroke();
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubResize?.();
    this.unsubResize = null;
    this.element.remove();
  }
}
