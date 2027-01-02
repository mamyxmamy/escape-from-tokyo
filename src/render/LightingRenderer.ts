import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import type { RaidWorld } from '../game/RaidWorld';
import { computeLightConePolygon, isPointInTacticalLight } from '../game/RaycastVisibility';
import { PERSONAL_HALO_RADIUS, RADIO_PING_META, TIER_META } from '../shared/constants';

const LIGHT_SCALE = 0.5;
const MAX_THREAT_MARKERS = 16;

export class LightingRenderer {
  readonly darknessSprite: Sprite;
  readonly overLightContainer = new Container();

  private viewW: number;
  private viewH: number;
  private lightW: number;
  private lightH: number;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private overFx = new Graphics();
  private screenOptics = new Graphics();
  private screenWaypoints = new Graphics();
  private floatingTextNodes: Text[] = [];
  private waypointLabelNodes: Text[] = [];
  private extractWorldLabelNodes: Text[] = [];
  private redMarkerAngles = new Float32Array(MAX_THREAT_MARKERS);
  private orangeMarkerAngles = new Float32Array(MAX_THREAT_MARKERS);

  constructor(viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.lightW = Math.max(320, Math.round(viewW * LIGHT_SCALE));
    this.lightH = Math.max(180, Math.round(viewH * LIGHT_SCALE));

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.lightW;
    this.canvas.height = this.lightH;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to create 2D lighting context');
    this.ctx = ctx;

    const tex = Texture.from(this.canvas);
    this.darknessSprite = new Sprite(tex);
    this.darknessSprite.width = viewW;
    this.darknessSprite.height = viewH;
    this.darknessSprite.alpha = 1;

    this.overLightContainer.addChild(this.overFx);
    this.overLightContainer.addChild(this.screenOptics);
    this.overLightContainer.addChild(this.screenWaypoints);
  }

  resize(viewW: number, viewH: number): void {
    this.viewW = viewW;
    this.viewH = viewH;
    const nw = Math.max(320, Math.round(viewW * LIGHT_SCALE));
    const nh = Math.max(180, Math.round(viewH * LIGHT_SCALE));
    if (nw !== this.lightW || nh !== this.lightH) {
      this.lightW = nw;
      this.lightH = nh;
      this.canvas.width = nw;
      this.canvas.height = nh;
      this.darknessSprite.texture.source.resize(nw, nh);
    }
    this.darknessSprite.width = viewW;
    this.darknessSprite.height = viewH;
  }

  update(world: RaidWorld, camLeft: number, camTop: number, time: number): void {
    const ctx = this.ctx;
    const nvg = world.buffs.hasNightVision();
    const effLightRange = world.player.state.lightRange * world.buffs.getLightRangeMultiplier();
    const effLightHalfAngle = Math.min(
      1.28,
      world.player.state.lightHalfAngle * world.buffs.getLightAngleMultiplier()
    );

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.lightW, this.lightH);

    // Darker tactical night veil (0.72 default; dramatically brightened with NVG buff)
    ctx.fillStyle = nvg ? 'rgba(8, 22, 16, 0.34)' : 'rgba(5, 8, 15, 0.72)';
    ctx.fillRect(0, 0, this.lightW, this.lightH);

    ctx.globalCompositeOperation = 'destination-out';

    const p = world.player.state;
    const toLightX = (wx: number) => (wx - camLeft) * LIGHT_SCALE;
    const toLightY = (wy: number) => (wy - camTop) * LIGHT_SCALE;

    // 1. Raycast wall-occluded tactical flashlight cone
    let lightPoly: { x: number; y: number }[] = [];
    if (!p.downed && world.phase !== 'fulton_launch') {
      const origin = world.player.getMuzzleWorldPos();
      lightPoly = computeLightConePolygon(
        origin,
        p.aimAngle,
        effLightHalfAngle,
        effLightRange,
        world.map.obstacles
      );
      if (lightPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(toLightX(lightPoly[0].x), toLightY(lightPoly[0].y));
        for (let i = 1; i < lightPoly.length; i++) {
          ctx.lineTo(toLightX(lightPoly[i].x), toLightY(lightPoly[i].y));
        }
        ctx.closePath();
        const lx = toLightX(origin.x);
        const ly = toLightY(origin.y);
        const rad = effLightRange * LIGHT_SCALE;
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.68, 'rgba(255,255,255,0.92)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. 360-degree personal awareness halo (expanded under NVG)
    const px = toLightX(p.pos.x);
    const py = toLightY(p.pos.y);
    const haloBase = world.map.raidConfig?.personalHaloRadius ?? PERSONAL_HALO_RADIUS;
    const hr = haloBase * (nvg ? 1.65 : 1) * LIGHT_SCALE;
    const hg = ctx.createRadialGradient(px, py, 10, px, py, hr);
    hg.addColorStop(0, 'rgba(255,255,255,0.90)');
    hg.addColorStop(0.62, 'rgba(255,255,255,0.42)');
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(px, py, hr, 0, Math.PI * 2);
    ctx.fill();

    // 2b. Remote co-op ally awareness halos (so allies are visible in darkness)
    for (const ally of world.remoteAllies.values()) {
      if (!ally.connected || ally.aliveStatus === 'extracted' || ally.aliveStatus === 'kia') {
        continue;
      }
      const ax = toLightX(ally.pos.x);
      const ay = toLightY(ally.pos.y);
      const ar = (ally.downed ? 95 : 135) * LIGHT_SCALE;
      const ag = ctx.createRadialGradient(ax, ay, 8, ax, ay, ar);
      ag.addColorStop(0, 'rgba(255,255,255,0.88)');
      ag.addColorStop(0.65, 'rgba(255,255,255,0.40)');
      ag.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Surviving Kabukicho streetlamps & neon ambient pools
    const camRight = camLeft + this.viewW;
    const camBottom = camTop + this.viewH;
    for (const sl of world.map.streetLights) {
      if (
        sl.x + sl.radius < camLeft ||
        sl.x - sl.radius > camRight ||
        sl.y + sl.radius < camTop ||
        sl.y - sl.radius > camBottom
      ) {
        continue;
      }
      const sx = toLightX(sl.x);
      const sy = toLightY(sl.y);
      const sr = sl.radius * LIGHT_SCALE;
      const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, sr);
      sg.addColorStop(0, 'rgba(255,255,255,0.60)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3b. Police riot van strobe cutouts
    const strobe = Math.sin(time * 11) > 0;
    for (const o of world.map.obstacles) {
      if (o.kind !== 'riot_van') continue;
      if (
        o.x + o.w + 150 < camLeft ||
        o.x - 150 > camRight ||
        o.y + o.h + 150 < camTop ||
        o.y - 150 > camBottom
      ) {
        continue;
      }
      const vx = toLightX(o.x + o.w / 2);
      const vy = toLightY(o.y + o.h / 2);
      const vr = 145 * LIGHT_SCALE;
      const vg = ctx.createRadialGradient(vx, vy, 4, vx, vy, vr);
      vg.addColorStop(0, 'rgba(255,255,255,0.68)');
      vg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(vx, vy, vr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Muzzle flash punch-through illumination
    if (p.muzzleFlashTimer > 0) {
      const m = world.player.getMuzzleWorldPos();
      const mx = toLightX(m.x);
      const my = toLightY(m.y);
      const mr = 170 * LIGHT_SCALE;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(0, 'rgba(255,255,255,0.95)');
      mg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Explosions light up the street
    for (const ex of world.explosions) {
      const prog = ex.age / ex.maxAge;
      const er = ex.radius * 2.1 * LIGHT_SCALE;
      const eg = ctx.createRadialGradient(
        toLightX(ex.x),
        toLightY(ex.y),
        4,
        toLightX(ex.x),
        toLightY(ex.y),
        er
      );
      eg.addColorStop(0, `rgba(255,255,255,${Math.max(0, 1 - prog)})`);
      eg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(toLightX(ex.x), toLightY(ex.y), er, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Extraction zone beacon cutouts (all active EX-A / EX-B / EX-C)
    const exPad = world.extractionRadius + 150;
    for (const ep of world.extractionPoints) {
      if (
        ep.x + exPad < camLeft ||
        ep.x - exPad > camRight ||
        ep.y + exPad < camTop ||
        ep.y - exPad > camBottom
      ) {
        continue;
      }
      const exX = toLightX(ep.x);
      const exY = toLightY(ep.y);
      const exR = (world.extractionRadius + 130) * LIGHT_SCALE;
      const exg = ctx.createRadialGradient(exX, exY, 16, exX, exY, exR);
      exg.addColorStop(0, 'rgba(255,255,255,0.92)');
      exg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = exg;
      ctx.beginPath();
      ctx.arc(exX, exY, exR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Soft pinpoint glow around visible drops
    for (const d of world.loot.drops) {
      if (d.x + 80 < camLeft || d.x - 80 > camRight || d.y + 80 < camTop || d.y - 80 > camBottom) {
        continue;
      }
      const dx = toLightX(d.x);
      const dy = toLightY(d.y);
      const dr = 68 * LIGHT_SCALE;
      const dg = ctx.createRadialGradient(dx, dy, 2, dx, dy, dr);
      dg.addColorStop(0, 'rgba(255,255,255,0.82)');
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

    // Dual-layer volumetric flashlight beam tint + floating illuminated dust motes
    if (lightPoly.length >= 3) {
      const flat = lightPoly.flatMap((pt) => [pt.x, pt.y]);
      fx.poly(flat).fill({
        color: nvg ? 0x86efac : 0xfffbeb,
        alpha: nvg ? 0.05 : 0.085,
      });
      const origin = world.player.getMuzzleWorldPos();
      for (let i = 0; i < 14; i++) {
        const angOff = Math.sin(time * 0.7 + i * 2.13) * effLightHalfAngle * 0.78;
        const dist = 65 + ((i * 53 + time * 24) % Math.max(80, effLightRange * 0.78));
        const mx = origin.x + Math.cos(p.aimAngle + angOff) * dist;
        const my = origin.y + Math.sin(p.aimAngle + angOff) * dist;
        const flicker = 0.25 + 0.35 * Math.sin(time * 3.1 + i * 1.7);
        fx.circle(mx, my, 1.4 + (i % 2) * 0.8).fill({
          color: nvg ? 0xd1fae5 : 0xfef9c3,
          alpha: flicker * 0.55,
        });
      }
    }

    // Subtle warm/colored pool tint on visible streetlamps
    for (const sl of world.map.streetLights) {
      if (
        sl.x + sl.radius < camLeft ||
        sl.x - sl.radius > camRight ||
        sl.y + sl.radius < camTop ||
        sl.y - sl.radius > camBottom
      ) {
        continue;
      }
      fx.circle(sl.x, sl.y, sl.radius * 0.65).fill({ color: sl.color, alpha: 0.055 });
    }

    // Alternating red/blue floor wash around visible riot police vans
    for (const o of world.map.obstacles) {
      if (o.kind !== 'riot_van') continue;
      if (
        o.x + o.w + 150 < camLeft ||
        o.x - 150 > camRight ||
        o.y + o.h + 150 < camTop ||
        o.y - 150 > camBottom
      ) {
        continue;
      }
      const vcx = o.x + o.w / 2;
      const vcy = o.y + o.h / 2;
      fx.circle(vcx - (strobe ? 16 : -16), vcy, 118).fill({
        color: strobe ? 0xef4444 : 0x3b82f6,
        alpha: 0.095,
      });
    }

    // Subtle neon glow around station arch (culled when off-screen)
    const archCx = world.map.neonArch.x + world.map.neonArch.w / 2;
    const archCy = world.map.neonArch.y + 13;
    if (
      archCx + 260 >= camLeft &&
      archCx - 260 <= camRight &&
      archCy + 260 >= camTop &&
      archCy - 260 <= camBottom
    ) {
      const archGlow = world.map.visualTheme?.archGlowColor ?? 0xef4444;
      const archFlicker = Math.sin(time * 8.2) > -0.78 ? 0.16 : 0.06;
      fx.circle(archCx, archCy, 240).fill({ color: archGlow, alpha: archFlicker });
    }

    // Extraction Zones: pulsing phosphor green circles + heli searchlights & landing flares
    for (let ei = 0; ei < world.extractionPoints.length; ei++) {
      const ep = world.extractionPoints[ei];
      if (
        ep.x + exPad < camLeft ||
        ep.x - exPad > camRight ||
        ep.y + exPad < camTop ||
        ep.y - exPad > camBottom
      ) {
        continue;
      }
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      const R = world.extractionRadius;
      fx.circle(ep.x, ep.y, R).fill({
        color: 0x10b981,
        alpha: 0.14 + pulse * 0.08,
      });
      fx.circle(ep.x, ep.y, R).stroke({
        width: 4,
        color: 0x34d399,
        alpha: 0.78 + pulse * 0.22,
      });
      fx.circle(ep.x, ep.y, R * (0.4 + 0.6 * ((time * 0.7) % 1))).stroke({
        width: 2,
        color: 0x6ee7b7,
        alpha: 0.52,
      });

      // Swirling rotor downwash wind rings
      for (let ri = 0; ri < 2; ri++) {
        const angBase = time * (2.6 + ri * 0.9) + ei * 1.4 + ri * Math.PI;
        const rr = R * (0.58 + ri * 0.24);
        fx.arc(ep.x, ep.y, rr, angBase, angBase + 1.35).stroke({
          width: 3.2 - ri,
          color: 0xd1fae5,
          alpha: 0.28 - ri * 0.08,
        });
      }

      // Rotating twin helicopter searchlight beams sweeping the LZ
      const beamRot = time * 0.85 + ei * 2.1;
      for (let bi = 0; bi < 2; bi++) {
        const ang = beamRot + bi * Math.PI;
        const bLen = R * 1.32;
        const spread = 0.26;
        fx.moveTo(ep.x, ep.y)
          .lineTo(ep.x + Math.cos(ang - spread) * bLen, ep.y + Math.sin(ang - spread) * bLen)
          .lineTo(ep.x + Math.cos(ang + spread) * bLen, ep.y + Math.sin(ang + spread) * bLen)
          .closePath()
          .fill({ color: 0xecfdf5, alpha: 0.11 });
      }
      // Subtle circling heli shadow cross passing overhead
      const hAng = time * 0.55 + ei;
      const hx = ep.x + Math.cos(hAng) * (R * 0.42);
      const hy = ep.y + Math.sin(hAng) * (R * 0.25);
      const bladeA = time * 18;
      fx.moveTo(hx - Math.cos(bladeA) * 58, hy - Math.sin(bladeA) * 58)
        .lineTo(hx + Math.cos(bladeA) * 58, hy + Math.sin(bladeA) * 58)
        .stroke({ width: 5, color: 0x05070a, alpha: 0.2 });
      fx.moveTo(hx + Math.sin(bladeA) * 58, hy - Math.cos(bladeA) * 58)
        .lineTo(hx - Math.sin(bladeA) * 58, hy + Math.cos(bladeA) * 58)
        .stroke({ width: 5, color: 0x05070a, alpha: 0.2 });

      // 4 perimeter landing strobe flares
      for (let fi = 0; fi < 4; fi++) {
        const fa = fi * (Math.PI / 2) + Math.PI / 4;
        const flX = ep.x + Math.cos(fa) * (R - 6);
        const flY = ep.y + Math.sin(fa) * (R - 6);
        const fStrobe = 0.55 + 0.45 * Math.sin(time * 9.5 + fi * 1.6);
        fx.circle(flX, flY, 13 * fStrobe).fill({ color: 0x34d399, alpha: 0.3 });
        fx.circle(flX, flY, 4.5).fill({ color: 0xffffff, alpha: fStrobe });
      }
    }

    // High-tier detector crate ring highlight
    if (world.detectedCrateId) {
      const dc = world.loot.crates.find((c) => c.id === world.detectedCrateId && !c.broken);
      if (dc && dc.x + 50 >= camLeft && dc.x - 50 <= camRight && dc.y + 50 >= camTop && dc.y - 50 <= camBottom) {
        const dp = 0.5 + 0.5 * Math.sin(time * 6);
        fx.circle(dc.x, dc.y, 26 + dp * 12).stroke({ width: 2.5, color: 0xf59e0b, alpha: 0.9 });
      }
    }

    // Red Laser Sight (stops cleanly at walls!)
    if (!p.downed && world.phase !== 'fulton_launch') {
      const m = world.player.getMuzzleWorldPos();
      fx.moveTo(m.x, m.y)
        .lineTo(world.laserHitPoint.x, world.laserHitPoint.y)
        .stroke({ width: 1.6, color: 0xef4444, alpha: 0.85 });
      fx.circle(world.laserHitPoint.x, world.laserHitPoint.y, 3.4).fill({
        color: 0xff4444,
        alpha: 0.95,
      });
    }

    // 5-tier unidentified loot auras, green-cross medkits, enhancement syringes (culled)
    for (const d of world.loot.drops) {
      if (d.x + 40 < camLeft || d.x - 40 > camRight || d.y + 40 < camTop || d.y - 40 > camBottom) {
        continue;
      }
      const pulse = 0.75 + 0.25 * Math.sin(d.pulsePhase);
      if (d.kind === 'medkit') {
        fx.circle(d.x, d.y, 15 * pulse).fill({ color: 0x10b981, alpha: 0.3 });
        fx.circle(d.x, d.y, 9).fill({ color: 0xecfdf5 });
        fx.rect(d.x - 2.2, d.y - 6, 4.4, 12).fill({ color: 0x10b981 });
        fx.rect(d.x - 6, d.y - 2.2, 12, 4.4).fill({ color: 0x10b981 });
      } else if (d.kind === 'syringe') {
        fx.circle(d.x, d.y, 19 * pulse).fill({ color: 0x38bdf8, alpha: 0.32 });
        fx.circle(d.x, d.y, 11).stroke({ width: 2, color: 0x7dd3fc, alpha: 0.95 });
        fx.rect(d.x - 2.8, d.y - 7.5, 5.6, 15).fill({ color: 0xe0f2fe });
      } else if (d.kind === 'unidentified' && d.loot) {
        const meta = TIER_META[d.loot.tier];
        fx.circle(d.x, d.y, 20 * pulse).fill({ color: meta.hex, alpha: 0.28 });
        fx.circle(d.x, d.y, 11.5).fill({ color: meta.hex, alpha: 0.65 });
        fx.circle(d.x, d.y, 14 * pulse).stroke({ width: 2.2, color: meta.hex, alpha: 0.98 });
        fx.circle(d.x, d.y, 4.5).fill({ color: 0xffffff, alpha: 0.95 });
      }
    }

    // Radio ping ripples
    for (const ping of world.pings) {
      const meta = RADIO_PING_META[ping.type];
      const prog = ping.age / ping.maxAge;
      const r = 18 + ((prog * 140) % 120);
      const alpha = Math.max(0, 1 - prog);
      fx.circle(ping.x, ping.y, r).stroke({ width: 3, color: meta.hex, alpha });
      fx.circle(ping.x, ping.y, 7).fill({ color: meta.hex, alpha });
    }

    this.syncScreenOptics(world, nvg, time, camLeft, camTop);
    this.syncExtractionLabelsAndWaypoints(world, camLeft, camTop, time);
    this.syncFloatingTexts(world, camLeft, camTop);
  }

  private drawThreatChevron(
    og: Graphics,
    cx: number,
    cy: number,
    ringR: number,
    angle: number,
    size: number,
    spread: number,
    color: number,
    alpha: number
  ): void {
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const px = -uy;
    const py = ux;
    const tipX = cx + ux * (ringR + size);
    const tipY = cy + uy * (ringR + size);
    const baseX = cx + ux * ringR;
    const baseY = cy + uy * ringR;
    const lx = baseX - px * spread;
    const ly = baseY - py * spread;
    const rx = baseX + px * spread;
    const ry = baseY + py * spread;
    og.poly([tipX, tipY, lx, ly, rx, ry]).fill({ color, alpha });
    og.poly([tipX, tipY, lx, ly, rx, ry]).stroke({
      width: 1.5,
      color: 0x05070a,
      alpha: Math.min(0.85, alpha),
    });
  }

  private syncScreenOptics(
    world: RaidWorld,
    nvg: boolean,
    time: number,
    camLeft: number,
    camTop: number
  ): void {
    const og = this.screenOptics;
    og.clear();
    const W = this.viewW;
    const H = this.viewH;
    const p = world.player.state;
    const playerScreenX = p.pos.x - camLeft;
    const playerScreenY = p.pos.y - camTop;

    // Subtle tactical edge vignette borders (lightweight 4-edge gradient bands)
    const edge = 76;
    og.rect(0, 0, W, edge).fill({ color: 0x03050a, alpha: 0.24 });
    og.rect(0, H - edge, W, edge).fill({ color: 0x03050a, alpha: 0.28 });
    og.rect(0, 0, edge, H).fill({ color: 0x03050a, alpha: 0.22 });
    og.rect(W - edge, 0, edge, H).fill({ color: 0x03050a, alpha: 0.22 });

    // Low HP / damage trauma crimson vignette pulse
    const hpRatio = p.hp / Math.max(1, p.maxHp);
    let bloodAlpha = 0;
    if (p.downed) {
      bloodAlpha = 0.28 + 0.14 * Math.sin(time * 8);
    } else if (hpRatio <= 0.38) {
      bloodAlpha = (1 - hpRatio / 0.38) * (0.2 + 0.1 * Math.sin(time * 6.5));
    }
    if (p.hitFlashTimer > 0) {
      bloodAlpha = Math.max(bloodAlpha, 0.3 * (p.hitFlashTimer / 0.18));
    }
    if (world.damageVignetteTimer > 0) {
      const dv = Math.min(1, world.damageVignetteTimer / 0.28);
      bloodAlpha = Math.max(bloodAlpha, 0.24 * dv);
      // Directional red edge emphasis showing where the slash came from
      const dirX = Math.cos(world.damageVignetteAngle);
      const dirY = Math.sin(world.damageVignetteAngle);
      const dThick = 84;
      if (dirX > 0.25) {
        og.rect(W - dThick, 0, dThick, H).fill({ color: 0xdc2626, alpha: 0.42 * dv * dirX });
      } else if (dirX < -0.25) {
        og.rect(0, 0, dThick, H).fill({ color: 0xdc2626, alpha: 0.42 * dv * -dirX });
      }
      if (dirY > 0.25) {
        og.rect(0, H - dThick, W, dThick).fill({ color: 0xdc2626, alpha: 0.42 * dv * dirY });
      } else if (dirY < -0.25) {
        og.rect(0, 0, W, dThick).fill({ color: 0xdc2626, alpha: 0.42 * dv * -dirY });
      }
    }
    if (bloodAlpha > 0.01) {
      const bThick = 58;
      og.rect(0, 0, W, bThick).fill({ color: 0x991b1b, alpha: bloodAlpha });
      og.rect(0, H - bThick, W, bThick).fill({ color: 0x991b1b, alpha: bloodAlpha });
      og.rect(0, 0, bThick, H).fill({ color: 0x991b1b, alpha: bloodAlpha });
      og.rect(W - bThick, 0, bThick, H).fill({ color: 0x991b1b, alpha: bloodAlpha });
    }

    // Center 360° threat warning ring (drawn strictly above darkness veil)
    if (!p.downed && !world.localExtracted && !world.localKia && world.phase !== 'fulton_launch') {
      const effLightRange = p.lightRange * world.buffs.getLightRangeMultiplier();
      const effLightHalfAngle = Math.min(1.28, p.lightHalfAngle * world.buffs.getLightAngleMultiplier());
      const muzzleOrigin = world.player.getMuzzleWorldPos();
      let redCount = 0;
      let orangeCount = 0;

      for (const z of world.zombies.zombies) {
        const dx = z.pos.x - p.pos.x;
        const dy = z.pos.y - p.pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 520 || dist < 1) continue;
        if (
          (z.targetPlayerId === world.localPlayerId || z.targetPlayerId === 'local') &&
          (z.attackState === 'windup' || z.attackState === 'lunge')
        ) {
          if (redCount < MAX_THREAT_MARKERS) {
            this.redMarkerAngles[redCount++] = Math.atan2(dy, dx);
          }
        } else if (
          (z.type === 'runner' || z.type === 'walker') &&
          z.attackState === 'chase' &&
          dist <= 126 && // 9m (1m = 14px)
          !isPointInTacticalLight(
            z.pos,
            muzzleOrigin,
            p.aimAngle,
            effLightHalfAngle,
            effLightRange,
            world.map.obstacles
          )
        ) {
          if (orangeCount < MAX_THREAT_MARKERS) {
            this.orangeMarkerAngles[orangeCount++] = Math.atan2(dy, dx);
          }
        }
      }

      const ringR = 88;
      if (redCount > 0 || orangeCount > 0) {
        og.circle(playerScreenX, playerScreenY, ringR).stroke({
          width: redCount > 0 ? 1.8 : 1.1,
          color: redCount > 0 ? 0xef4444 : 0xf97316,
          alpha: redCount > 0 ? 0.24 : 0.14,
        });
      }
      for (let i = 0; i < orangeCount; i++) {
        this.drawThreatChevron(
          og,
          playerScreenX,
          playerScreenY,
          ringR - 2,
          this.orangeMarkerAngles[i],
          10,
          6.5,
          0xf97316,
          0.46
        );
      }
      if (redCount > 0) {
        const pulse = 0.72 + 0.28 * Math.sin(time * 24);
        const sz = 14 + 3 * pulse;
        for (let i = 0; i < redCount; i++) {
          this.drawThreatChevron(
            og,
            playerScreenX,
            playerScreenY,
            ringR,
            this.redMarkerAngles[i],
            sz,
            9.5,
            0xff3b3b,
            pulse
          );
        }
      }

      // SOS / REVIVE directional chevron for downed co-op allies
      for (const ally of world.remoteAllies.values()) {
        if (!ally.connected || !ally.downed || ally.aliveStatus !== 'downed') continue;
        const dx = ally.pos.x - p.pos.x;
        const dy = ally.pos.y - p.pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 28) continue;
        const ang = Math.atan2(dy, dx);
        const sosPulse = 0.65 + 0.35 * Math.sin(time * 14);
        this.drawThreatChevron(
          og,
          playerScreenX,
          playerScreenY,
          ringR + 18,
          ang,
          14,
          9,
          0xef4444,
          sosPulse
        );
        const dotX = playerScreenX + Math.cos(ang) * (ringR + 14);
        const dotY = playerScreenY + Math.sin(ang) * (ringR + 14);
        og.circle(dotX, dotY, 4.5).fill({ color: 0xfef2f2, alpha: sosPulse });
      }

      // Quick communication ping directional chevrons (集合 / ヘルプ / 退却)
      for (const ping of world.pings) {
        const dx = ping.x - p.pos.x;
        const dy = ping.y - p.pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 42) continue;
        const ang = Math.atan2(dy, dx);
        const fade = Math.max(0, 1 - ping.age / ping.maxAge);
        const meta = RADIO_PING_META[ping.type];
        this.drawThreatChevron(
          og,
          playerScreenX,
          playerScreenY,
          ringR + 28,
          ang,
          12,
          8,
          meta.hex,
          fade * 0.9
        );
      }
    }

    // Directional 3-claw hit slash FX (0.22s fade)
    for (const sl of world.slashEffects) {
      const prog = Math.min(1, sl.age / Math.max(0.01, sl.maxAge));
      const fade = Math.max(0, 1 - prog);
      const drawT = Math.min(1, prog / 0.28);
      const dx = Math.cos(sl.angle);
      const dy = Math.sin(sl.angle);
      const px = -dy;
      const py = dx;
      const halfLen = sl.heavy ? 52 : 40;
      const spacing = sl.heavy ? 16 : 12;
      const coreW = (sl.heavy ? 3.8 : 2.6) * fade;
      const glowW = (sl.heavy ? 9.5 : 7.0) * fade;

      for (let c = -1; c <= 1; c++) {
        const off = c * spacing;
        const jitter = c === 0 ? 0 : -4;
        const sx = playerScreenX + px * off - dx * (halfLen - jitter);
        const sy = playerScreenY + py * off - dy * (halfLen - jitter);
        const ex = sx + dx * (halfLen * 2 - jitter * 2) * drawT;
        const ey = sy + dy * (halfLen * 2 - jitter * 2) * drawT;
        og.moveTo(sx, sy)
          .lineTo(ex, ey)
          .stroke({ width: glowW, color: 0xef4444, alpha: 0.58 * fade, cap: 'round' });
        og.moveTo(sx, sy)
          .lineTo(ex, ey)
          .stroke({ width: coreW, color: 0xfecaca, alpha: 0.96 * fade, cap: 'round' });
      }
    }

    // NVG phosphor-green scanlines & tactical corner brackets
    if (nvg) {
      for (let y = 0; y < H; y += 6) {
        og.rect(0, y, W, 1.5).fill({ color: 0x10b981, alpha: 0.055 });
      }
      og.rect(0, 0, W, H).fill({ color: 0x064e3b, alpha: 0.08 });
      const pad = 26;
      const len = 34;
      const col = 0x34d399;
      // Corner brackets
      og.moveTo(pad, pad + len).lineTo(pad, pad).lineTo(pad + len, pad).stroke({ width: 2, color: col, alpha: 0.5 });
      og.moveTo(W - pad - len, pad).lineTo(W - pad, pad).lineTo(W - pad, pad + len).stroke({ width: 2, color: col, alpha: 0.5 });
      og.moveTo(pad, H - pad - len).lineTo(pad, H - pad).lineTo(pad + len, H - pad).stroke({ width: 2, color: col, alpha: 0.5 });
      og.moveTo(W - pad - len, H - pad).lineTo(W - pad, H - pad).lineTo(W - pad, H - pad - len).stroke({ width: 2, color: col, alpha: 0.5 });
    }
  }

  private syncExtractionLabelsAndWaypoints(
    world: RaidWorld,
    camLeft: number,
    camTop: number,
    time: number
  ): void {
    const wg = this.screenWaypoints;
    wg.clear();

    const eps = world.extractionPoints;
    const p = world.player.state.pos;
    const nearest = world.getNearestExtractionPoint();
    const camRight = camLeft + this.viewW;
    const camBottom = camTop + this.viewH;

    // 1. In-world EX-A // name labels
    while (this.extractWorldLabelNodes.length < eps.length) {
      const node = new Text({
        text: '',
        style: {
          fontFamily: '"Chakra Petch", "Noto Sans JP", sans-serif',
          fontSize: 13,
          fontWeight: '700',
          fill: 0x6ee7b7,
          stroke: { color: 0x04120d, width: 3 },
          letterSpacing: 1,
        },
      });
      node.anchor.set(0.5);
      this.extractWorldLabelNodes.push(node);
      this.overLightContainer.addChild(node);
    }

    for (let i = 0; i < this.extractWorldLabelNodes.length; i++) {
      const node = this.extractWorldLabelNodes[i];
      const ep = eps[i];
      if (!ep || ep.x < camLeft - 120 || ep.x > camRight + 120 || ep.y < camTop - 120 || ep.y > camBottom + 120) {
        node.visible = false;
        continue;
      }
      node.visible = true;
      node.text = `${ep.code} // ${ep.name}`;
      node.position.set(ep.x - camLeft, ep.y - camTop - 22);
    }

    // 2. Elliptical screen-space compass waypoints during extraction phase
    while (this.waypointLabelNodes.length < eps.length) {
      const node = new Text({
        text: '',
        style: {
          fontFamily: '"Chakra Petch", "Noto Sans JP", sans-serif',
          fontSize: 11,
          fontWeight: '700',
          fill: 0xa7f3d0,
          stroke: { color: 0x05090f, width: 3 },
        },
      });
      node.anchor.set(0.5);
      this.waypointLabelNodes.push(node);
      this.overLightContainer.addChild(node);
    }

    const showWaypoints = world.phase === 'extraction' && eps.length > 0;
    const cx = this.viewW / 2;
    const cy = this.viewH / 2;
    const rx = Math.min(340, this.viewW * 0.28);
    const ry = Math.min(195, this.viewH * 0.28);

    for (let i = 0; i < this.waypointLabelNodes.length; i++) {
      const node = this.waypointLabelNodes[i];
      const ep = eps[i];
      if (!showWaypoints || !ep) {
        node.visible = false;
        continue;
      }
      const dist = Math.hypot(ep.x - p.x, ep.y - p.y);
      const onScreen =
        ep.x >= camLeft + 100 &&
        ep.x <= camRight - 100 &&
        ep.y >= camTop + 80 &&
        ep.y <= camBottom - 80;
      if (dist <= 380 && onScreen) {
        node.visible = false;
        continue;
      }

      const angle = Math.atan2(ep.y - p.y, ep.x - p.x);
      const wx = cx + Math.cos(angle) * rx;
      const wy = cy + Math.sin(angle) * ry;
      const isNearest = nearest?.id === ep.id;
      const pulse = isNearest ? 0.8 + 0.2 * Math.sin(time * 7) : 0.72;
      const col = isNearest ? 0x34d399 : 0x6ee7b7;

      // Chevron pointing outward toward extraction
      const tipX = wx + Math.cos(angle) * (isNearest ? 16 : 13);
      const tipY = wy + Math.sin(angle) * (isNearest ? 16 : 13);
      const backA = angle + Math.PI * 0.78;
      const backB = angle - Math.PI * 0.78;
      const sideR = isNearest ? 10 : 8;
      wg.poly([
        tipX,
        tipY,
        wx + Math.cos(backA) * sideR,
        wy + Math.sin(backA) * sideR,
        wx + Math.cos(backB) * sideR,
        wy + Math.sin(backB) * sideR,
      ]).fill({ color: col, alpha: pulse });
      wg.circle(wx, wy, isNearest ? 8 : 6).stroke({
        width: isNearest ? 2 : 1.4,
        color: 0x05090f,
        alpha: 0.85,
      });

      const ppm = world.map.raidConfig?.pixelsPerMeter ?? 26;
      const meters = Math.round(dist / ppm);
      const shortName = ep.name.split('・')[0].slice(0, 10);
      node.visible = true;
      node.text = isNearest ? `${ep.code} ${shortName} ${meters}m` : `${ep.code} ${meters}m`;
      node.style.fill = isNearest ? 0xd1fae5 : 0xa7f3d0;
      node.style.fontSize = isNearest ? 12 : 10.5;
      // Nudge label clearly inward from chevron so it never crosses the arrow tip
      node.position.set(wx - Math.cos(angle) * 44, wy - Math.sin(angle) * 28);
      node.alpha = isNearest ? 0.98 : 0.84;
    }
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
