import { soundManager } from '../audio/SoundManager';
import { viewportManager } from '../core/ViewportManager';
import { pwaInstallPrompt } from '../ui/PwaInstallPrompt';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

interface FogBand {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

export class TitleScene {
  readonly element: HTMLDivElement;
  private bgCanvas: HTMLCanvasElement;
  private fxCanvas: HTMLCanvasElement;
  private bgImg: HTMLImageElement;
  private rafId = 0;
  private time = 0;
  private lastTs = 0;
  private embers: EmberParticle[] = [];
  private fogs: FogBand[] = [];
  private customImageLoaded = false;
  private viewW = 1280;
  private viewH = 720;
  private unsubResize: (() => void) | null = null;

  constructor(private readonly onStart: () => void) {
    const initial = viewportManager.getSize();
    this.viewW = initial.width;
    this.viewH = initial.height;

    this.element = document.createElement('div');
    this.element.className = 'scene-layer title-scene';

    this.bgCanvas = document.createElement('canvas');
    this.bgCanvas.width = this.viewW;
    this.bgCanvas.height = this.viewH;
    this.bgCanvas.className = 'title-bg-canvas';

    this.bgImg = document.createElement('img');
    this.bgImg.className = 'title-bg-image';
    this.bgImg.alt = '荒廃した渋谷スクランブルスクエア';
    this.bgImg.onload = () => {
      if (this.bgImg.naturalWidth > 0) {
        this.customImageLoaded = true;
        this.bgImg.classList.add('is-loaded');
        this.bgCanvas.style.display = 'none';
      }
    };
    this.bgImg.onerror = () => {
      this.customImageLoaded = false;
    };
    this.bgImg.src = './assets/title_shibuya.webp';

    this.fxCanvas = document.createElement('canvas');
    this.fxCanvas.width = this.viewW;
    this.fxCanvas.height = this.viewH;
    this.fxCanvas.className = 'title-atmosphere-canvas';

    this.element.appendChild(this.bgCanvas);
    this.element.appendChild(this.bgImg);
    this.element.appendChild(this.fxCanvas);

    const scrim = document.createElement('div');
    scrim.className = 'title-scrim';
    this.element.appendChild(scrim);

    const vignette = document.createElement('div');
    vignette.className = 'film-vignette';
    this.element.appendChild(vignette);

    this.element.insertAdjacentHTML(
      'beforeend',
      `
      <div class="title-cad-frame" aria-hidden="true">
        <span class="title-reticle title-reticle--tl"></span>
        <span class="title-reticle title-reticle--tr"></span>
        <span class="title-reticle title-reticle--bl"></span>
        <span class="title-reticle title-reticle--br"></span>
      </div>
      <div class="title-top-bar">
        <div class="title-beacon-status">
          <span class="title-beacon-dot"></span>
          <span>SYS // EFT-8K // 7 SECTORS ACTIVE</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;pointer-events:auto">
          <button id="btn-title-pwa" class="fullscreen-toggle-btn title-cad-chip" type="button">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01"/></svg>
            <span>PWA</span>
          </button>
          <button id="btn-title-fullscreen" class="fullscreen-toggle-btn title-cad-chip" type="button">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
            <span>FULLSCREEN</span>
          </button>
        </div>
      </div>
      <div class="title-content">
        <div class="title-location-tag">35.6595° N, 139.7005° E // SHIBUYA SCRAMBLE SQUARE</div>
        <h1 class="title-logo">
          ESCAPE FROM TOKYO
          <span class="logo-sub">封鎖東京 — 脱出・回収作戦</span>
        </h1>
        <div class="title-actions">
          <button id="btn-game-start" class="tactical-btn tactical-btn--primary title-start-btn" type="button">
            GAME START
          </button>
          <div class="title-meta-note">
            1〜3人 CO-OP想定 // 8000x8000 OPEN-WORLD<br />
            タップで音響アンロック・全画面接続・拠点作戦室へ
          </div>
        </div>
      </div>
      <div class="title-footer-bar">BUILD EFT-V21 // SIGNAL: ACTIVE // STAND BY</div>
      `
    );

    this.element.querySelector('#btn-title-pwa')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      pwaInstallPrompt.open();
    });

    this.element.querySelector('#btn-title-fullscreen')?.addEventListener('click', () => {
      soundManager.unlock();
      viewportManager.toggleFullscreen();
    });

    const startBtn = this.element.querySelector('#btn-game-start') as HTMLButtonElement;
    startBtn.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      pwaInstallPrompt.hideCard();
      viewportManager.tryRequestFullscreen();
      this.onStart();
    });

    this.unsubResize = viewportManager.onChange((sz) => {
      this.viewW = sz.width;
      this.viewH = sz.height;
      this.bgCanvas.width = sz.width;
      this.bgCanvas.height = sz.height;
      this.fxCanvas.width = sz.width;
      this.fxCanvas.height = sz.height;
      if (!this.customImageLoaded) {
        this.drawShibuyaBackdrop(this.time);
      }
    });

    this.seedAtmosphere();
    this.drawShibuyaBackdrop(0);
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private seedAtmosphere(): void {
    this.embers = Array.from({ length: 58 }, () => ({
      x: Math.random() * this.viewW,
      y: Math.random() * this.viewH,
      vx: -14 + Math.random() * 28,
      vy: -(24 + Math.random() * 48),
      size: 1 + Math.random() * 2.6,
      life: Math.random(),
      maxLife: 0.7 + Math.random() * 1.1,
    }));

    this.fogs = Array.from({ length: 8 }, (_, i) => ({
      x: ((i * 220) % (this.viewW + 300)) - 150,
      y: this.viewH * 0.4 + (i % 4) * 90,
      w: 360 + Math.random() * 260,
      h: 70 + Math.random() * 55,
      speed: 8 + Math.random() * 12,
      alpha: 0.035 + Math.random() * 0.03,
    }));
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.time += dt;

    if (!this.customImageLoaded) {
      this.drawShibuyaBackdrop(this.time);
    }
    this.drawAtmosphere(dt, this.time);

    this.rafId = requestAnimationFrame(this.loop);
  };

  private drawShibuyaBackdrop(t: number): void {
    const ctx = this.bgCanvas.getContext('2d');
    if (!ctx) return;

    const W = this.viewW;
    const H = this.viewH;
    const sx = W / 1280;
    const sy = H / 720;
    ctx.save();
    ctx.scale(sx, sy);

    // Stormy ruined night sky with distant ember glow
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#040609');
    sky.addColorStop(0.45, '#0d1118');
    sky.addColorStop(0.72, '#1d1414');
    sky.addColorStop(1, '#090b0f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Subtle orange smoke haze behind skyline
    const haze = ctx.createRadialGradient(W * 0.65, H * 0.52, 20, W * 0.65, H * 0.52, 460);
    haze.addColorStop(0, 'rgba(185, 68, 28, 0.22)');
    haze.addColorStop(0.6, 'rgba(92, 26, 22, 0.09)');
    haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, W, H);

    // Far skyline silhouettes
    ctx.fillStyle = '#070a0f';
    const farTowers = [
      [40, 220, 90, 320],
      [140, 180, 75, 360],
      [230, 250, 110, 290],
      [350, 160, 88, 380],
      [490, 210, 120, 330],
      [640, 240, 95, 300],
      [1010, 190, 105, 350],
      [1130, 230, 140, 310],
    ];
    for (const [x, y, w, h] of farTowers) {
      ctx.fillRect(x, y, w, h);
    }

    // Broken Q-FRONT / Shibuya Vision Tower (left-center)
    ctx.fillStyle = '#0d121a';
    ctx.fillRect(245, 195, 195, 345);
    // Jagged damaged top corner
    ctx.beginPath();
    ctx.moveTo(245, 195);
    ctx.lineTo(295, 168);
    ctx.lineTo(340, 185);
    ctx.lineTo(395, 160);
    ctx.lineTo(440, 195);
    ctx.closePath();
    ctx.fill();

    // Cracked dead/flickering giant outdoor vision screen
    const screenFlicker = Math.sin(t * 9.5) > 0.72 || Math.sin(t * 23) > 0.9 ? 0.55 : 0.22;
    const screenGrad = ctx.createLinearGradient(262, 235, 422, 345);
    screenGrad.addColorStop(0, `rgba(180, 32, 32, ${screenFlicker})`);
    screenGrad.addColorStop(0.5, `rgba(40, 16, 20, 0.9)`);
    screenGrad.addColorStop(1, `rgba(217, 119, 6, ${screenFlicker * 0.6})`);
    ctx.fillStyle = screenGrad;
    ctx.fillRect(262, 235, 160, 108);

    // Cracks across the giant screen
    ctx.strokeStyle = '#05070a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(270, 240);
    ctx.lineTo(328, 286);
    ctx.lineTo(368, 266);
    ctx.lineTo(418, 338);
    ctx.moveTo(328, 286);
    ctx.lineTo(304, 343);
    ctx.stroke();

    // Warning text faintly blinking on broken vision
    if (screenFlicker > 0.35) {
      ctx.fillStyle = 'rgba(254, 202, 202, 0.65)';
      ctx.font = '700 13px "Share Tech Mono", monospace';
      ctx.fillText('QUARANTINE', 292, 278);
      ctx.fillText('AREA CLOSED', 288, 300);
    }

    // Center-right iconic towering landmark: Ruined SHIBUYA SCRAMBLE SQUARE
    ctx.fillStyle = '#090d13';
    ctx.beginPath();
    ctx.moveTo(770, 560);
    ctx.lineTo(770, 58);
    ctx.lineTo(832, 42);
    ctx.lineTo(895, 68);
    ctx.lineTo(918, 92);
    ctx.lineTo(942, 74);
    ctx.lineTo(968, 88);
    ctx.lineTo(968, 560);
    ctx.closePath();
    ctx.fill();

    // Architectural vertical glass ribs & structural damage band
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    for (let rx = 786; rx < 960; rx += 18) {
      ctx.beginPath();
      ctx.moveTo(rx, 66);
      ctx.lineTo(rx, 540);
      ctx.stroke();
    }
    // Horizontal floor bands with occasional dark emergency glow windows
    for (let fy = 95; fy < 515; fy += 18) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(775, fy, 188, 2);
      if ((fy * 13) % 7 === 0) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
        ctx.fillRect(790 + ((fy * 7) % 120), fy - 9, 14, 6);
      }
      if ((fy * 17) % 11 === 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.fillRect(830 + ((fy * 5) % 90), fy - 9, 12, 6);
      }
    }

    // Smoke breach / gouge inside upper Scramble Square
    const fireGlow = 0.28 + 0.12 * Math.sin(t * 5.2);
    const breach = ctx.createRadialGradient(892, 185, 6, 892, 185, 76);
    breach.addColorStop(0, `rgba(251, 146, 60, ${fireGlow})`);
    breach.addColorStop(0.5, `rgba(185, 28, 28, ${fireGlow * 0.65})`);
    breach.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = breach;
    ctx.fillRect(810, 110, 170, 150);

    // Rooftop red aviation / emergency beacons
    const beaconAlpha = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 3.1)), 3);
    const beaconPositions = [
      [832, 42],
      [964, 88],
      [295, 168],
      [395, 160],
      [1138, 232],
    ];
    for (const [bx, by] of beaconPositions) {
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, 34);
      g.addColorStop(0, `rgba(255, 80, 80, ${beaconAlpha})`);
      g.addColorStop(0.35, `rgba(239, 68, 68, ${beaconAlpha * 0.4})`);
      g.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 200, 200, ${beaconAlpha})`;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left foreground tower silhouette (Shibuya 109-like cylindrical spire)
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(30, 160, 130, 420);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.fillRect(62, 185, 64, 48);

    // Ground plane: Shibuya Scramble Crossing in dramatic perspective
    const groundY = 515;
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, H);
    roadGrad.addColorStop(0, '#141922');
    roadGrad.addColorStop(0.5, '#0c1016');
    roadGrad.addColorStop(1, '#06080b');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY, W, H - groundY);

    // Diagonal Scramble Crossing zebra stripes
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, groundY, W, H - groundY);
    ctx.clip();

    ctx.fillStyle = 'rgba(203, 213, 225, 0.16)';
    for (let i = -4; i < 16; i++) {
      const startX = 160 + i * 74;
      ctx.beginPath();
      ctx.moveTo(startX, groundY + 12);
      ctx.lineTo(startX + 34, groundY + 12);
      ctx.lineTo(startX - 180, H + 10);
      ctx.lineTo(startX - 245, H + 10);
      ctx.closePath();
      ctx.fill();
    }

    // Crossing center diagonal bars
    ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
    for (let i = 0; i < 9; i++) {
      const bx = 380 + i * 72;
      ctx.beginPath();
      ctx.moveTo(bx, groundY + 28);
      ctx.lineTo(bx + 26, groundY + 28);
      ctx.lineTo(bx + 180, H);
      ctx.lineTo(bx + 125, H);
      ctx.closePath();
      ctx.fill();
    }

    // Abandoned vehicles & hazard lights on the crossing
    this.drawAbandonedCar(ctx, 560, 562, 1.15, true, t);
    this.drawAbandonedCar(ctx, 790, 595, 1.35, false, t);
    this.drawAbandonedCar(ctx, 1020, 578, 1.2, true, t + 0.5);
    this.drawAbandonedBus(ctx, 210, 545);
    ctx.restore();

    // Red emergency ground bounce
    const groundRed = ctx.createRadialGradient(890, 590, 10, 890, 590, 260);
    groundRed.addColorStop(0, `rgba(239, 68, 68, ${0.14 * beaconAlpha})`);
    groundRed.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = groundRed;
    ctx.fillRect(580, groundY, 640, 720 - groundY);
    ctx.restore();
  }

  private drawAbandonedBus(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#07090d';
    ctx.fillRect(0, 0, 185, 58);
    ctx.fillStyle = '#141a24';
    ctx.fillRect(10, 10, 28, 22);
    ctx.fillRect(44, 10, 32, 22);
    ctx.fillRect(82, 10, 32, 22);
    ctx.fillRect(120, 10, 32, 22);
    ctx.fillRect(158, 10, 18, 22);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fillRect(178, 36, 7, 10);
    ctx.restore();
  }

  private drawAbandonedCar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    hazardOn: boolean,
    t: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(0.06);
    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.beginPath();
    ctx.ellipse(42, 34, 48, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body silhouette
    ctx.fillStyle = '#090c11';
    ctx.beginPath();
    ctx.roundRect(0, 12, 82, 22, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, 12);
    ctx.lineTo(28, 0);
    ctx.lineTo(58, 0);
    ctx.lineTo(68, 12);
    ctx.closePath();
    ctx.fill();
    // Faint hazard amber blink
    if (hazardOn && Math.sin(t * 4.5) > 0.2) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
      ctx.beginPath();
      ctx.arc(3, 21, 3.5, 0, Math.PI * 2);
      ctx.arc(79, 21, 3.5, 0, Math.PI * 2);
      ctx.fill();
      const hg = ctx.createRadialGradient(3, 21, 1, 3, 21, 26);
      hg.addColorStop(0, 'rgba(245, 158, 11, 0.4)');
      hg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(3, 21, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAtmosphere(dt: number, t: number): void {
    const ctx = this.fxCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Drifting dark fog bands
    for (const f of this.fogs) {
      f.x += f.speed * dt;
      if (f.x > this.viewW + 200) f.x = -f.w - 60;
      const g = ctx.createRadialGradient(
        f.x + f.w / 2,
        f.y + f.h / 2,
        10,
        f.x + f.w / 2,
        f.y + f.h / 2,
        f.w / 2
      );
      g.addColorStop(0, `rgba(180, 195, 210, ${f.alpha})`);
      g.addColorStop(1, 'rgba(180, 195, 210, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x, f.y, f.w, f.h);
    }

    // Diagonal night drizzle streaks matching in-game Tokyo weather
    ctx.strokeStyle = 'rgba(186, 214, 240, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 97 + t * 145) % (this.viewW + 120)) - 60;
      const ry = ((i * 173 + t * 620) % (this.viewH + 120)) - 60;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 28);
    }
    ctx.stroke();

    // Rising fire embers / ash sparks
    for (const e of this.embers) {
      e.x += (e.vx + Math.sin(t * 2 + e.y * 0.02) * 12) * dt;
      e.y += e.vy * dt;
      e.life += dt * 0.45;
      if (e.y < -10 || e.life >= e.maxLife) {
        e.x = Math.random() * this.viewW;
        e.y = this.viewH + 8;
        e.life = 0;
        e.vy = -(26 + Math.random() * 54);
      }
      const alpha = Math.max(0, 1 - e.life / e.maxLife) * 0.85;
      ctx.fillStyle = e.size > 2.2 ? `rgba(251, 146, 60, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubResize?.();
    this.unsubResize = null;
    this.element.remove();
  }
}
