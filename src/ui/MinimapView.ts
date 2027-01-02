import { soundManager } from '../audio/SoundManager';
import type { RaidWorld } from '../game/RaidWorld';
import { RADIO_PING_META } from '../shared/constants';
import type { RadioPingType } from '../shared/types';

type MinimapMode = 'radar' | 'full';

const CANVAS_SIZE = 196;
const RADAR_WINDOW_WORLD = 3600;

export class MinimapView {
  readonly element: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private staticCanvas: HTMLCanvasElement;
  private staticBaked = false;
  private bakedWorldRef: RaidWorld | null = null;
  private mode: MinimapMode = 'radar';
  private autoSwitchedExtraction = false;

  constructor(private readonly onPing: (type: RadioPingType) => void) {
    this.element = document.createElement('div');
    this.element.className = 'hud-top-right';
    this.element.setAttribute('data-interactive', 'true');
    this.element.setAttribute('data-ui-block', 'true');

    this.element.innerHTML = `
      <div class="minimap-frame" title="タップ / Mキーで周辺レーダー ↔ 全域8K 切替">
        <canvas class="minimap-canvas" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}"></canvas>
      </div>
      <div class="radio-ping-row">
        <button class="radio-ping-btn radio-ping-btn--rally" data-ping="rally" type="button">集合</button>
        <button class="radio-ping-btn radio-ping-btn--help" data-ping="help" type="button">ヘルプ</button>
        <button class="radio-ping-btn radio-ping-btn--retreat" data-ping="retreat" type="button">退却</button>
      </div>
    `;

    this.canvas = this.element.querySelector('canvas') as HTMLCanvasElement;
    this.canvas.style.cursor = 'pointer';
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Minimap 2D context failed');
    this.ctx = ctx;

    this.staticCanvas = document.createElement('canvas');
    this.staticCanvas.width = 560;
    this.staticCanvas.height = 560;

    this.canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.canvas.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlock();
      this.toggleMode();
    });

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

  toggleMode(): void {
    soundManager.playUiClick();
    this.mode = this.mode === 'radar' ? 'full' : 'radar';
  }

  private bakeStaticMap(world: RaidWorld): void {
    const mapW = world.map.width;
    const mapH = world.map.height;
    const maxSide = 560;
    const bakeW = mapW >= mapH ? maxSide : Math.max(180, Math.round((maxSide * mapW) / mapH));
    const bakeH = mapH >= mapW ? maxSide : Math.max(180, Math.round((maxSide * mapH) / mapW));
    this.staticCanvas.width = bakeW;
    this.staticCanvas.height = bakeH;

    const sctx = this.staticCanvas.getContext('2d');
    if (!sctx) return;

    const W = bakeW;
    const H = bakeH;
    const sx = W / mapW;
    const sy = H / mapH;

    sctx.clearRect(0, 0, W, H);
    sctx.fillStyle = '#0b1118';
    sctx.fillRect(0, 0, W, H);

    // Subtle open-world sector grid
    sctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    sctx.lineWidth = 1;
    const step = 1000;
    for (let gx = step; gx < mapW; gx += step) {
      sctx.beginPath();
      sctx.moveTo(gx * sx, 0);
      sctx.lineTo(gx * sx, H);
      sctx.stroke();
    }
    for (let gy = step; gy < mapH; gy += step) {
      sctx.beginPath();
      sctx.moveTo(0, gy * sy);
      sctx.lineTo(W, gy * sy);
      sctx.stroke();
    }

    // Dynamic parks, roads, plazas, sidewalks, interiors, diagonal avenues & covered arcades
    const theme = world.map.visualTheme;
    if (theme) {
      if (theme.parks) {
        for (const pk of theme.parks) {
          if (pk.points.length < 6) continue;
          sctx.fillStyle = pk.color ? `#${pk.color.toString(16).padStart(6, '0')}` : '#12271e';
          sctx.beginPath();
          sctx.moveTo(pk.points[0] * sx, pk.points[1] * sy);
          for (let i = 2; i < pk.points.length; i += 2) {
            sctx.lineTo(pk.points[i] * sx, pk.points[i + 1] * sy);
          }
          sctx.closePath();
          sctx.fill();
        }
      }
      sctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      for (const p of theme.plazas) {
        if (p.points && p.points.length >= 6) {
          sctx.beginPath();
          sctx.moveTo(p.points[0] * sx, p.points[1] * sy);
          for (let i = 2; i < p.points.length; i += 2) {
            sctx.lineTo(p.points[i] * sx, p.points[i + 1] * sy);
          }
          sctx.closePath();
          sctx.fill();
        } else {
          sctx.fillRect(p.rect.x * sx, p.rect.y * sy, p.rect.w * sx, p.rect.h * sy);
        }
      }
      for (const r of theme.roads) {
        sctx.fillRect(r.rect.x * sx, r.rect.y * sy, r.rect.w * sx, r.rect.h * sy);
      }
      if (theme.polyRoads) {
        for (const pr of theme.polyRoads) {
          if (pr.points.length < 6) continue;
          sctx.beginPath();
          sctx.moveTo(pr.points[0] * sx, pr.points[1] * sy);
          for (let i = 2; i < pr.points.length; i += 2) {
            sctx.lineTo(pr.points[i] * sx, pr.points[i + 1] * sy);
          }
          sctx.closePath();
          sctx.fill();
        }
      }
      if (theme.sidewalks) {
        sctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
        for (const sw of theme.sidewalks) {
          if (sw.points && sw.points.length >= 6) {
            sctx.beginPath();
            sctx.moveTo(sw.points[0] * sx, sw.points[1] * sy);
            for (let i = 2; i < sw.points.length; i += 2) {
              sctx.lineTo(sw.points[i] * sx, sw.points[i + 1] * sy);
            }
            sctx.closePath();
            sctx.fill();
          } else if (sw.rect) {
            sctx.fillRect(sw.rect.x * sx, sw.rect.y * sy, sw.rect.w * sx, sw.rect.h * sy);
          }
        }
      }
      if (theme.interiors) {
        for (const iz of theme.interiors) {
          sctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          sctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
          sctx.lineWidth = 0.8;
          if (iz.points && iz.points.length >= 6) {
            sctx.beginPath();
            sctx.moveTo(iz.points[0] * sx, iz.points[1] * sy);
            for (let i = 2; i < iz.points.length; i += 2) {
              sctx.lineTo(iz.points[i] * sx, iz.points[i + 1] * sy);
            }
            sctx.closePath();
            sctx.fill();
            sctx.stroke();
          } else {
            sctx.fillRect(iz.rect.x * sx, iz.rect.y * sy, iz.rect.w * sx, iz.rect.h * sy);
            sctx.strokeRect(iz.rect.x * sx, iz.rect.y * sy, iz.rect.w * sx, iz.rect.h * sy);
          }
        }
      }
      if (theme.overheadTrackCanopies) {
        sctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        sctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
        sctx.lineWidth = 0.9;
        for (const oc of theme.overheadTrackCanopies) {
          if (oc.points.length < 6) continue;
          sctx.beginPath();
          sctx.moveTo(oc.points[0] * sx, oc.points[1] * sy);
          for (let i = 2; i < oc.points.length; i += 2) {
            sctx.lineTo(oc.points[i] * sx, oc.points[i + 1] * sy);
          }
          sctx.closePath();
          sctx.fill();
          sctx.stroke();
        }
      }
      if (theme.arcades) {
        sctx.fillStyle = 'rgba(45, 212, 191, 0.24)';
        for (const ac of theme.arcades) {
          sctx.fillRect(ac.rect.x * sx, ac.rect.y * sy, ac.rect.w * sx, ac.rect.h * sy);
        }
      }
      if (theme.polyArcades) {
        sctx.fillStyle = 'rgba(45, 212, 191, 0.26)';
        for (const ac of theme.polyArcades) {
          if (ac.points.length < 6) continue;
          sctx.beginPath();
          sctx.moveTo(ac.points[0] * sx, ac.points[1] * sy);
          for (let i = 2; i < ac.points.length; i += 2) {
            sctx.lineTo(ac.points[i] * sx, ac.points[i + 1] * sy);
          }
          sctx.closePath();
          sctx.fill();
        }
      }
    }

    // Obstacles colored by architectural kind (polygon-aware)
    for (const o of world.map.obstacles) {
      if (o.kind === 'cylinder_tower') {
        sctx.fillStyle = '#475569';
        const rad = Math.max(2.2, (Math.min(o.w, o.h) / 2) * sx);
        sctx.beginPath();
        sctx.arc((o.x + o.w / 2) * sx, (o.y + o.h / 2) * sy, rad, 0, Math.PI * 2);
        sctx.fill();
        continue;
      }
      if (o.kind === 'water') sctx.fillStyle = '#0c4a6e';
      else if (o.kind === 'rail_viaduct') sctx.fillStyle = '#64748b';
      else if (o.kind === 'red_brick' || o.kind === 'shrine') sctx.fillStyle = '#7f1d1d';
      else if (o.kind === 'riot_van') sctx.fillStyle = '#3b82f6';
      else if (o.kind === 'bus') sctx.fillStyle = '#10b981';
      else if (o.kind === 'counter') sctx.fillStyle = '#38bdf8';
      else if (o.kind === 'pillar') sctx.fillStyle = '#94a3b8';
      else if (o.kind === 'building' || o.kind === 'wall') sctx.fillStyle = '#2c394a';
      else sctx.fillStyle = '#475569';

      if (o.poly && o.poly.length >= 6) {
        sctx.beginPath();
        sctx.moveTo(o.poly[0] * sx, o.poly[1] * sy);
        for (let i = 2; i < o.poly.length; i += 2) {
          sctx.lineTo(o.poly[i] * sx, o.poly[i + 1] * sy);
        }
        sctx.closePath();
        sctx.fill();
      } else {
        sctx.fillRect(o.x * sx, o.y * sy, Math.max(1.2, o.w * sx), Math.max(1.2, o.h * sy));
      }
    }

    // Highlight central station core perimeter subtly only on legacy 8000x8000 maps
    if (mapW === 8000 && mapH === 8000) {
      sctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      sctx.lineWidth = 1;
      sctx.setLineDash([4, 4]);
      sctx.strokeRect(2000 * sx, 2000 * sy, 4000 * sx, 4000 * sy);
      sctx.setLineDash([]);
    }

    // Station neon arch marker
    const a = world.map.neonArch;
    sctx.fillStyle = theme
      ? `#${theme.archGlowColor.toString(16).padStart(6, '0')}`
      : 'rgba(239, 68, 68, 0.85)';
    sctx.fillRect(a.x * sx, a.y * sy, Math.max(4, a.w * sx), Math.max(2.5, a.h * sy));

    this.staticBaked = true;
    this.bakedWorldRef = world;
  }

  private drawEdgeChevron(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    color: string,
    label?: string
  ): void {
    const pad = 12;
    const cx = Math.max(pad, Math.min(CANVAS_SIZE - pad, x));
    let cy = Math.max(pad, Math.min(CANVAS_SIZE - pad, y));
    if (cx < 68 && cy < 28) cy = 28;
    if (cx > CANVAS_SIZE - 52 && cy > CANVAS_SIZE - 26) cy = CANVAS_SIZE - 26;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (label) {
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#05090f';
      ctx.fillText(label, cx, cy + 0.5);
    }
  }

  update(world: RaidWorld, time: number): void {
    if (!this.staticBaked || this.bakedWorldRef !== world) {
      this.bakeStaticMap(world);
      this.autoSwitchedExtraction = false;
    }

    // Automatically show full 8K overview once when extraction opens so all 3 EX points appear immediately
    if (world.phase === 'extraction' && !this.autoSwitchedExtraction) {
      this.autoSwitchedExtraction = true;
      this.mode = 'full';
    }

    const ctx = this.ctx;
    const W = CANVAS_SIZE;
    const H = CANVAS_SIZE;
    const p = world.player.state;

    // Determine visible world window (uniform scale in full mode so portrait maps never distort!)
    let viewX = 0;
    let viewY = 0;
    let viewW = world.map.width;
    let viewH = world.map.height;
    const radarWin = world.map.raidConfig?.radarWindowWorld ?? RADAR_WINDOW_WORLD;
    if (this.mode === 'radar') {
      viewW = Math.min(world.map.width, radarWin);
      viewH = Math.min(world.map.height, radarWin);
      viewX = Math.max(0, Math.min(world.map.width - viewW, p.pos.x - viewW / 2));
      viewY = Math.max(0, Math.min(world.map.height - viewH, p.pos.y - viewH / 2));
    }

    const s = this.mode === 'full' ? Math.min(W / viewW, H / viewH) : W / viewW;
    const drawW = viewW * s;
    const drawH = viewH * s;
    const offX = (W - drawW) / 2;
    const offY = (H - drawH) / 2;
    const toX = (wx: number) => offX + (wx - viewX) * s;
    const toY = (wy: number) => offY + (wy - viewY) * s;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, W, H);

    // Draw pre-baked static slice (< 0.05ms per frame)
    const bakeSx = this.staticCanvas.width / world.map.width;
    const bakeSy = this.staticCanvas.height / world.map.height;
    ctx.drawImage(
      this.staticCanvas,
      viewX * bakeSx,
      viewY * bakeSy,
      viewW * bakeSx,
      viewH * bakeSy,
      offX,
      offY,
      drawW,
      drawH
    );

    if (this.mode === 'full') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(offX, offY, drawW, drawH);
    }

    // Detected High-Tier Crate (clamp to radar edge if off-window)
    if (world.detectedCrateId) {
      const dc = world.loot.crates.find((c) => c.id === world.detectedCrateId && !c.broken);
      if (dc) {
        const dx = toX(dc.x);
        const dy = toY(dc.y);
        if (dx >= 4 && dx <= W - 4 && dy >= 4 && dy <= H - 4) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 7);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(dx, dy, 4 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          this.drawEdgeChevron(ctx, dx, dy, Math.atan2(dc.y - p.pos.y, dc.x - p.pos.x), '#fde047');
        }
      }
    }

    // All active extraction points (EX-A / EX-B / EX-C)
    const nearest = world.getNearestExtractionPoint();
    for (const ep of world.extractionPoints) {
      const ex = toX(ep.x);
      const ey = toY(ep.y);
      const isNearest = nearest?.id === ep.id;
      const inView = ex >= 4 && ex <= W - 4 && ey >= 4 && ey <= H - 4;

      if (inView) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 6);
        const rad = Math.max(isNearest ? 7.5 : 6, world.extractionRadius * s);
        ctx.fillStyle = isNearest ? 'rgba(16, 185, 129, 0.48)' : 'rgba(16, 185, 129, 0.30)';
        ctx.beginPath();
        ctx.arc(ex, ey, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isNearest ? '#6ee7b7' : '#34d399';
        ctx.lineWidth = isNearest ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, rad + pulse * 4.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ecfdf5';
        ctx.fillText(ep.id, ex, ey + 0.5);
      } else {
        this.drawEdgeChevron(
          ctx,
          ex,
          ey,
          Math.atan2(ep.y - p.pos.y, ep.x - p.pos.x),
          isNearest ? '#6ee7b7' : '#34d399',
          ep.id
        );
      }
    }

    // Radio ping ripples on minimap
    for (const ping of world.pings) {
      const meta = RADIO_PING_META[ping.type];
      const prog = ping.age / ping.maxAge;
      const px0 = toX(ping.x);
      const py0 = toY(ping.y);
      if (px0 < -20 || px0 > W + 20 || py0 < -20 || py0 > H + 20) continue;
      ctx.strokeStyle = meta.color;
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px0, py0, 4 + ((prog * 28) % 24), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Remote co-op squadmates on minimap
    for (const ally of world.remoteAllies.values()) {
      if (!ally.connected || ally.aliveStatus === 'extracted' || ally.aliveStatus === 'kia') {
        continue;
      }
      const ax = toX(ally.pos.x);
      const ay = toY(ally.pos.y);
      if (ax < -12 || ax > W + 12 || ay < -12 || ay > H + 12) continue;
      const hex = `#${ally.colorHex.toString(16).padStart(6, '0')}`;
      if (ally.downed) {
        const pulse = (Math.sin(time * 12) + 1) * 0.5;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ax, ay, 5 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = ally.downed ? '#ef4444' : hex;
      ctx.beginPath();
      ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#05090f';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = ally.downed ? '#fecaca' : hex;
      ctx.fillText(ally.label, ax, ay - 5);
    }

    // Player heading cone & dot
    const px = toX(p.pos.x);
    const py = toY(p.pos.y);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, this.mode === 'radar' ? 24 : 16, p.aimAngle - 0.52, p.aimAngle + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.downed ? '#ef4444' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#05090f';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Compact mode badge at top-left corner of minimap
    const badgeText =
      this.mode === 'radar'
        ? world.map.raidConfig?.pixelsPerMeter
          ? '周辺 1:14'
          : '周辺 ×2.2'
        : world.map.raidConfig?.pixelsPerMeter
          ? '全域 GIS'
          : '全域 8K';
    ctx.fillStyle = 'rgba(7, 11, 16, 0.84)';
    ctx.fillRect(4, 4, 58, 15);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(4, 4, 58, 15);
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.mode === 'full' ? '#6ee7b7' : '#e2e8f0';
    ctx.fillText(badgeText, 8, 11.5);

    ctx.fillStyle = 'rgba(7, 11, 16, 0.72)';
    ctx.fillRect(W - 44, H - 16, 40, 13);
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('TAP切替', W - 7, H - 9.5);
  }
}
