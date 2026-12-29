import { soundManager } from '../audio/SoundManager';
import type { RaidWorld } from '../game/RaidWorld';
import { RADIO_PING_META } from '../shared/constants';
import type { RadioPingType } from '../shared/types';

export class MinimapView {
  readonly element: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(private readonly onPing: (type: RadioPingType) => void) {
    this.element = document.createElement('div');
    this.element.className = 'hud-top-right';
    this.element.setAttribute('data-interactive', 'true');
    this.element.setAttribute('data-ui-block', 'true');

    this.element.innerHTML = `
      <div class="minimap-frame">
        <canvas class="minimap-canvas" width="196" height="196"></canvas>
      </div>
      <div class="radio-ping-row">
        <button class="radio-ping-btn radio-ping-btn--rally" data-ping="rally" type="button">集合</button>
        <button class="radio-ping-btn radio-ping-btn--help" data-ping="help" type="button">ヘルプ</button>
        <button class="radio-ping-btn radio-ping-btn--retreat" data-ping="retreat" type="button">退却</button>
      </div>
    `;

    this.canvas = this.element.querySelector('canvas') as HTMLCanvasElement;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Minimap 2D context failed');
    this.ctx = ctx;

    this.element.querySelectorAll<HTMLButtonElement>('.radio-ping-btn').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btn.addEventListener('click', () => {
        soundManager.unlock();
        const type = btn.dataset.ping as RadioPingType;
        this.onPing(type);
      });
    });
  }

  update(world: RaidWorld, time: number): void {
    const ctx = this.ctx;
    const W = 196;
    const H = 196;
    const sx = W / world.map.width;
    const sy = H / world.map.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b1118';
    ctx.fillRect(0, 0, W, H);

    // District subtle background
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(44 * sx, 2340 * sy, (world.map.width - 88) * sx, 360 * sy);
    ctx.fillRect(940 * sx, 1080 * sy, 920 * sx, 560 * sy);

    // Map obstacles
    for (const o of world.map.obstacles) {
      if (o.kind === 'building' || o.kind === 'wall') {
        ctx.fillStyle = '#2c394a';
      } else if (o.kind === 'riot_van') {
        ctx.fillStyle = '#3b82f6';
      } else {
        ctx.fillStyle = '#475569';
      }
      ctx.fillRect(o.x * sx, o.y * sy, Math.max(1.5, o.w * sx), Math.max(1.5, o.h * sy));
    }

    // Ichiban-gai arch red hint
    const a = world.map.neonArch;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.fillRect(a.x * sx, a.y * sy, a.w * sx, Math.max(2, a.h * sy));

    // Detected High-Tier Crate (1 crate only from detector buff / DEV)
    if (world.detectedCrateId) {
      const dc = world.loot.crates.find((c) => c.id === world.detectedCrateId && !c.broken);
      if (dc) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 7);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dc.x * sx, dc.y * sy, 4 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(dc.x * sx, dc.y * sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Extraction point circle & pulsing ring
    if (world.extractionPoint) {
      const ex = world.extractionPoint.x * sx;
      const ey = world.extractionPoint.y * sy;
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(6, world.extractionRadius * sx), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, 6 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radio ping ripples on minimap
    for (const ping of world.pings) {
      const meta = RADIO_PING_META[ping.type];
      const prog = ping.age / ping.maxAge;
      ctx.strokeStyle = meta.color;
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ping.x * sx, ping.y * sy, 4 + ((prog * 28) % 24), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Player heading cone & dot
    const p = world.player.state;
    const px = p.pos.x * sx;
    const py = p.pos.y * sy;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 20, p.aimAngle - 0.52, p.aimAngle + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.downed ? '#ef4444' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
