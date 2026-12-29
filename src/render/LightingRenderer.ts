import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import type { RaidWorld } from '../game/RaidWorld';
import { computeLightConePolygon } from '../game/RaycastVisibility';
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PERSONAL_HALO_RADIUS,
  RADIO_PING_META,
  TIER_META,
} from '../shared/constants';

const LIGHT_SCALE = 0.5;
const LIGHT_W = Math.round(LOGICAL_WIDTH * LIGHT_SCALE);
const LIGHT_H = Math.round(LOGICAL_HEIGHT * LIGHT_SCALE);

export class LightingRenderer {
  readonly darknessSprite: Sprite;
  readonly overLightContainer = new Container();

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private overFx = new Graphics();
  private floatingTextNodes: Text[] = [];

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = LIGHT_W;
    this.canvas.height = LIGHT_H;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to create 2D lighting context');
    this.ctx = ctx;

    const tex = Texture.from(this.canvas);
    this.darknessSprite = new Sprite(tex);
    this.darknessSprite.width = LOGICAL_WIDTH;
    this.darknessSprite.height = LOGICAL_HEIGHT;
    this.darknessSprite.alpha = 1;

    this.overLightContainer.addChild(this.overFx);
  }

  update(world: RaidWorld, camLeft: number, camTop: number, time: number): void {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, LIGHT_W, LIGHT_H);

    // Hardcore dark ambient veil over Kabukicho
    ctx.fillStyle = 'rgba(3, 5, 9, 0.90)';
    ctx.fillRect(0, 0, LIGHT_W, LIGHT_H);

    ctx.globalCompositeOperation = 'destination-out';

    const p = world.player.state;
    const toLightX = (wx: number) => (wx - camLeft) * LIGHT_SCALE;
    const toLightY = (wy: number) => (wy - camTop) * LIGHT_SCALE;

    // 1. Raycast wall-occluded tactical flashlight cone
    if (!p.downed && world.phase !== 'fulton_launch') {
      const origin = world.player.getMuzzleWorldPos();
      const poly = computeLightConePolygon(
        origin,
        p.aimAngle,
        p.lightHalfAngle,
        p.lightRange,
        world.map.obstacles
      );
      if (poly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(toLightX(poly[0].x), toLightY(poly[0].y));
        for (let i = 1; i < poly.length; i++) {
          ctx.lineTo(toLightX(poly[i].x), toLightY(poly[i].y));
        }
        ctx.closePath();
        const lx = toLightX(origin.x);
        const ly = toLightY(origin.y);
        const rad = p.lightRange * LIGHT_SCALE;
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.58, 'rgba(255,255,255,0.88)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Tight close-quarters personal awareness halo
    const px = toLightX(p.pos.x);
    const py = toLightY(p.pos.y);
    const hr = PERSONAL_HALO_RADIUS * LIGHT_SCALE;
    const hg = ctx.createRadialGradient(px, py, 6, px, py, hr);
    hg.addColorStop(0, 'rgba(255,255,255,0.92)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(px, py, hr, 0, Math.PI * 2);
    ctx.fill();

    // 3. Muzzle flash punch-through illumination
    if (p.muzzleFlashTimer > 0) {
      const m = world.player.getMuzzleWorldPos();
      const mx = toLightX(m.x);
      const my = toLightY(m.y);
      const mr = 140 * LIGHT_SCALE;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(0, 'rgba(255,255,255,0.95)');
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Kabukicho Ichiban-gai red neon ambient cutout
    const archX = toLightX(world.map.neonArch.x + world.map.neonArch.w / 2);
    const archY = toLightY(world.map.neonArch.y + 12);
    const archR = 230 * LIGHT_SCALE;
    const ag = ctx.createRadialGradient(archX, archY, 10, archX, archY, archR);
    ag.addColorStop(0, 'rgba(255,255,255,0.72)');
    ag.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(archX, archY, archR, 0, Math.PI * 2);
    ctx.fill();

    // 5. Explosions light up the dark street
    for (const ex of world.explosions) {
      const prog = ex.age / ex.maxAge;
      const er = ex.radius * 1.9 * LIGHT_SCALE;
      const eg = ctx.createRadialGradient(toLightX(ex.x), toLightY(ex.y), 4, toLightX(ex.x), toLightY(ex.y), er);
      eg.addColorStop(0, `rgba(255,255,255,${Math.max(0, 1 - prog)})`);
      eg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(toLightX(ex.x), toLightY(ex.y), er, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Extraction zone beacon cutout
    if (world.extractionPoint) {
      const exX = toLightX(world.extractionPoint.x);
      const exY = toLightY(world.extractionPoint.y);
      const exR = (world.extractionRadius + 100) * LIGHT_SCALE;
      const exg = ctx.createRadialGradient(exX, exY, 12, exX, exY, exR);
      exg.addColorStop(0, 'rgba(255,255,255,0.88)');
      exg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = exg;
      ctx.beginPath();
      ctx.arc(exX, exY, exR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Soft pinpoint glow around drops so 5-tier auras stand out unmistakably
    for (const d of world.loot.drops) {
      const dx = toLightX(d.x);
      const dy = toLightY(d.y);
      const dr = 56 * LIGHT_SCALE;
      const dg = ctx.createRadialGradient(dx, dy, 2, dx, dy, dr);
      dg.addColorStop(0, 'rgba(255,255,255,0.72)');
      dg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }

    this.darknessSprite.texture.source.update();

    // Update over-light FX (screen-aligned relative to world camera)
    const fx = this.overFx;
    fx.clear();
    fx.position.set(-camLeft, -camTop);

    // Subtle warm tint on neon arch
    const archFlicker = Math.sin(time * 8.2) > -0.78 ? 0.16 : 0.05;
    fx.circle(
      world.map.neonArch.x + world.map.neonArch.w / 2,
      world.map.neonArch.y + 12,
      190
    ).fill({ color: 0xef4444, alpha: archFlicker });

    // Extraction Zone pulsing phosphor green circle
    if (world.extractionPoint) {
      const ep = world.extractionPoint;
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      fx.circle(ep.x, ep.y, world.extractionRadius).fill({ color: 0x10b981, alpha: 0.12 + pulse * 0.08 });
      fx.circle(ep.x, ep.y, world.extractionRadius).stroke({
        width: 4,
        color: 0x34d399,
        alpha: 0.72 + pulse * 0.28,
      });
      fx.circle(ep.x, ep.y, world.extractionRadius * (0.4 + 0.6 * ((time * 0.7) % 1))).stroke({
        width: 2,
        color: 0x6ee7b7,
        alpha: 0.48,
      });
    }

    // High-tier detector crate ring highlight
    if (world.detectedCrateId) {
      const dc = world.loot.crates.find((c) => c.id === world.detectedCrateId && !c.broken);
      if (dc) {
        const dp = 0.5 + 0.5 * Math.sin(time * 6);
        fx.circle(dc.x, dc.y, 32 + dp * 12).stroke({ width: 2.5, color: 0xf59e0b, alpha: 0.85 });
      }
    }

    // Red Laser Sight (stops cleanly at walls!)
    if (!p.downed && world.phase !== 'fulton_launch') {
      const m = world.player.getMuzzleWorldPos();
      fx.moveTo(m.x, m.y)
        .lineTo(world.laserHitPoint.x, world.laserHitPoint.y)
        .stroke({ width: 1.6, color: 0xef4444, alpha: 0.78 });
      fx.circle(world.laserHitPoint.x, world.laserHitPoint.y, 3.6).fill({
        color: 0xff4444,
        alpha: 0.95,
      });
    }

    // 5-tier unidentified loot auras, green-cross medkits, enhancement syringes
    for (const d of world.loot.drops) {
      const pulse = 0.72 + 0.28 * Math.sin(d.pulsePhase);
      if (d.kind === 'medkit') {
        fx.circle(d.x, d.y, 16 * pulse).fill({ color: 0x10b981, alpha: 0.26 });
        fx.circle(d.x, d.y, 10).fill({ color: 0xecfdf5 });
        fx.rect(d.x - 2.5, d.y - 6.5, 5, 13).fill({ color: 0x10b981 });
        fx.rect(d.x - 6.5, d.y - 2.5, 13, 5).fill({ color: 0x10b981 });
      } else if (d.kind === 'syringe') {
        fx.circle(d.x, d.y, 20 * pulse).fill({ color: 0x38bdf8, alpha: 0.28 });
        fx.circle(d.x, d.y, 12).stroke({ width: 2, color: 0x7dd3fc, alpha: 0.95 });
        fx.rect(d.x - 3, d.y - 8, 6, 16).fill({ color: 0xe0f2fe });
      } else if (d.kind === 'unidentified' && d.loot) {
        const meta = TIER_META[d.loot.tier];
        fx.circle(d.x, d.y, 22 * pulse).fill({ color: meta.hex, alpha: 0.24 });
        fx.circle(d.x, d.y, 13).fill({ color: meta.hex, alpha: 0.58 });
        fx.circle(d.x, d.y, 15 * pulse).stroke({ width: 2.2, color: meta.hex, alpha: 0.95 });
        fx.circle(d.x, d.y, 5).fill({ color: 0xffffff, alpha: 0.92 });
      }
    }

    // Radio ping ripples
    for (const ping of world.pings) {
      const meta = RADIO_PING_META[ping.type];
      const prog = ping.age / ping.maxAge;
      const r = 18 + (prog * 140) % 120;
      const alpha = Math.max(0, 1 - prog);
      fx.circle(ping.x, ping.y, r).stroke({ width: 3, color: meta.hex, alpha });
      fx.circle(ping.x, ping.y, 7).fill({ color: meta.hex, alpha });
    }

    // Sync floating texts over darkness
    this.syncFloatingTexts(world, camLeft, camTop);
  }

  private syncFloatingTexts(world: RaidWorld, camLeft: number, camTop: number): void {
    const needed = world.floatingTexts.length;
    while (this.floatingTextNodes.length < needed) {
      const node = new Text({
        text: '',
        style: {
          fontFamily: '"Noto Sans JP", sans-serif',
          fontSize: 13,
          fontWeight: '700',
          fill: 0xffffff,
          stroke: { color: 0x05070a, width: 3 },
        },
      });
      node.anchor.set(0.5);
      this.floatingTextNodes.push(node);
      this.overLightContainer.addChild(node);
    }
    for (let i = 0; i < this.floatingTextNodes.length; i++) {
      const node = this.floatingTextNodes[i];
      if (i < needed) {
        const ft = world.floatingTexts[i];
        node.visible = true;
        node.text = ft.text;
        node.style.fill = ft.color;
        node.alpha = Math.max(0, 1 - ft.age / ft.maxAge);
        node.position.set(ft.x - camLeft, ft.y - camTop);
      } else {
        node.visible = false;
      }
    }
  }
}
