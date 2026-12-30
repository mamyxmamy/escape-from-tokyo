import { Texture } from 'pixi.js';

let cachedAsphalt: Texture | null = null;
let cachedPlazaTile: Texture | null = null;
let cachedWaterRipple: Texture | null = null;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a cached seamless 256x256 urban asphalt grain texture with micro-cracks.
 */
export function getAsphaltTexture(): Texture {
  if (cachedAsphalt) return cachedAsphalt;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Texture.WHITE;

  const rng = mulberry32(42191);
  ctx.fillStyle = '#1b2028';
  ctx.fillRect(0, 0, size, size);

  // Subtle patchy wear spots
  for (let i = 0; i < 42; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 14 + rng() * 34;
    const dark = rng() > 0.45;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, dark ? 'rgba(8, 11, 16, 0.28)' : 'rgba(62, 74, 92, 0.20)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral aggregate noise
  for (let i = 0; i < 2600; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    const lum = Math.floor(20 + rng() * 54);
    const alpha = 0.08 + rng() * 0.22;
    ctx.fillStyle = `rgba(${lum}, ${lum + 4}, ${lum + 10}, ${alpha.toFixed(2)})`;
    ctx.fillRect(x, y, rng() > 0.85 ? 2 : 1, 1);
  }

  // Subtle hairline asphalt cracks (wrapped cleanly inside tile)
  ctx.strokeStyle = 'rgba(6, 9, 14, 0.45)';
  ctx.lineWidth = 1;
  for (let c = 0; c < 6; c++) {
    let cx = 24 + rng() * (size - 48);
    let cy = 24 + rng() * (size - 48);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rng() - 0.5) * 26;
      cy += (rng() - 0.5) * 26;
      ctx.lineTo(Math.max(2, Math.min(size - 2, cx)), Math.max(2, Math.min(size - 2, cy)));
    }
    ctx.stroke();
  }

  cachedAsphalt = Texture.from(canvas);
  return cachedAsphalt;
}

/**
 * Generates a cached seamless 256x256 weathered stone plaza tile texture.
 */
export function getPlazaTileTexture(): Texture {
  if (cachedPlazaTile) return cachedPlazaTile;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Texture.WHITE;

  const rng = mulberry32(91377);
  ctx.fillStyle = '#252e3a';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let ty = 0; ty < size; ty += step) {
    for (let tx = 0; tx < size; tx += step) {
      const shade = Math.floor((rng() - 0.5) * 14);
      ctx.fillStyle = `rgb(${39 + shade}, ${47 + shade}, ${59 + shade})`;
      ctx.fillRect(tx + 1, ty + 1, step - 2, step - 2);
      ctx.strokeStyle = 'rgba(10, 14, 20, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx + 0.5, ty + 0.5, step - 1, step - 1);
    }
  }

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(rng() * 0.05).toFixed(3)})`;
    ctx.fillRect(rng() * size, rng() * size, 2, 1);
  }

  cachedPlazaTile = Texture.from(canvas);
  return cachedPlazaTile;
}

/**
 * Generates a cached seamless 256x256 dark urban water caustic ripple texture.
 */
export function getWaterRippleTexture(): Texture {
  if (cachedWaterRipple) return cachedWaterRipple;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Texture.WHITE;

  const rng = mulberry32(77123);
  ctx.fillStyle = '#092233';
  ctx.fillRect(0, 0, size, size);

  for (let y = 8; y < size; y += 16) {
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wy = y + Math.sin((x / size) * Math.PI * 4 + y * 0.1) * 2.8;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.08 + rng() * 0.12).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  for (let i = 0; i < 36; i++) {
    ctx.strokeStyle = `rgba(186, 230, 253, ${(0.06 + rng() * 0.10).toFixed(2)})`;
    ctx.lineWidth = 1;
    const rx = rng() * (size - 24);
    const ry = rng() * size;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 10 + rng() * 20, ry);
    ctx.stroke();
  }

  cachedWaterRipple = Texture.from(canvas);
  return cachedWaterRipple;
}
