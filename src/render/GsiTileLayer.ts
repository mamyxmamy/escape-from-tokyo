import { Container, Sprite, Texture } from 'pixi.js';
import type { GeoOverlayConfig } from '../game/KabukichoMap';

interface TileEntry {
  state: 'loading' | 'loaded' | 'failed';
  sprite?: Sprite;
  texture?: Texture;
}

const DEFAULT_METERS_PER_DEG_LAT = 110952;
const DEFAULT_METERS_PER_DEG_LON = 90163;
const GSI_SEAMLESS_PHOTO = 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto';

function latLonToTileFloat(lat: number, lon: number, zoom: number): { tx: number; ty: number } {
  const n = 2 ** zoom;
  const tx = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const ty = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { tx, ty };
}

function tileToLatLon(tx: number, ty: number, zoom: number): { lat: number; lon: number } {
  const n = 2 ** zoom;
  const lon = (tx / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lat, lon };
}

/**
 * Lazy viewport-culled aerial photo tile layer powered by Geospatial Information Authority
 * of Japan (国土地理院 地理院タイル / seamlessphoto).
 * Zero API key required; gracefully degrades to procedural ground layers when offline.
 * Attribution: 出典：国土地理院（地理院タイル）
 */
export class GsiTileLayer {
  readonly container = new Container();
  private readonly cfg: GeoOverlayConfig;
  private readonly zoom: number;
  private readonly mLat: number;
  private readonly mLon: number;
  private readonly tint: number;
  private readonly baseAlpha: number;
  private readonly tiles = new Map<string, TileEntry>();
  private destroyed = false;
  private enabled = true;
  private maxConcurrent = 6;
  private activeLoads = 0;
  private loadedTileCount = 0;
  private lastKeyRange = '';

  constructor(cfg: GeoOverlayConfig) {
    this.cfg = cfg;
    this.zoom = cfg.zoom ?? 18;
    this.mLat = cfg.metersPerDegLat ?? DEFAULT_METERS_PER_DEG_LAT;
    this.mLon = cfg.metersPerDegLon ?? DEFAULT_METERS_PER_DEG_LON;
    this.tint = cfg.tint ?? 0x7c90a8;
    this.baseAlpha = cfg.alpha ?? 0.42;
    this.container.alpha = this.baseAlpha;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.container.visible = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setAlpha(alpha: number): void {
    this.container.alpha = Math.max(0, Math.min(1, alpha));
  }

  hasLoadedTiles(): boolean {
    return this.loadedTileCount > 0;
  }

  private worldToLatLon(wx: number, wy: number): { lat: number; lon: number } {
    const e = (wx - this.cfg.anchorX) / this.cfg.pixelsPerMeter;
    const n = (this.cfg.anchorY - wy) / this.cfg.pixelsPerMeter;
    return {
      lat: this.cfg.anchorLat + n / this.mLat,
      lon: this.cfg.anchorLon + e / this.mLon,
    };
  }

  private latLonToWorld(lat: number, lon: number): { x: number; y: number } {
    const e = (lon - this.cfg.anchorLon) * this.mLon;
    const n = (lat - this.cfg.anchorLat) * this.mLat;
    return {
      x: this.cfg.anchorX + e * this.cfg.pixelsPerMeter,
      y: this.cfg.anchorY - n * this.cfg.pixelsPerMeter,
    };
  }

  update(camLeft: number, camTop: number, viewW: number, viewH: number): void {
    if (this.destroyed || !this.enabled) return;

    // Include 1-tile margin around camera viewport
    const nw = this.worldToLatLon(camLeft - 140, camTop - 140);
    const se = this.worldToLatLon(camLeft + viewW + 140, camTop + viewH + 140);
    const tNW = latLonToTileFloat(nw.lat, nw.lon, this.zoom);
    const tSE = latLonToTileFloat(se.lat, se.lon, this.zoom);

    const minX = Math.floor(Math.min(tNW.tx, tSE.tx));
    const maxX = Math.floor(Math.max(tNW.tx, tSE.tx));
    const minY = Math.floor(Math.min(tNW.ty, tSE.ty));
    const maxY = Math.floor(Math.max(tNW.ty, tSE.ty));

    const rangeKey = `${minX}:${maxX}:${minY}:${maxY}`;
    if (rangeKey === this.lastKeyRange && this.activeLoads === 0) {
      return;
    }
    this.lastKeyRange = rangeKey;

    // Toggle visibility of already-loaded tiles so offscreen tiles don't waste draw calls
    for (const [key, entry] of this.tiles) {
      if (!entry.sprite) continue;
      const [xs, ys] = key.split('/');
      const tx = Number(xs);
      const ty = Number(ys);
      entry.sprite.visible = tx >= minX && tx <= maxX && ty >= minY && ty <= maxY;
    }

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (this.activeLoads >= this.maxConcurrent) return;
        const key = `${tx}/${ty}`;
        if (this.tiles.has(key)) continue;
        this.loadTile(tx, ty, key);
      }
    }
  }

  private loadTile(tx: number, ty: number, key: string): void {
    const entry: TileEntry = { state: 'loading' };
    this.tiles.set(key, entry);
    this.activeLoads += 1;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    const finish = () => {
      this.activeLoads = Math.max(0, this.activeLoads - 1);
      // Force retry check on next frame if more tiles remain in viewport
      this.lastKeyRange = '';
    };

    img.onload = () => {
      finish();
      if (this.destroyed) return;
      try {
        const tex = Texture.from(img);
        const sprite = new Sprite(tex);
        const nwLL = tileToLatLon(tx, ty, this.zoom);
        const seLL = tileToLatLon(tx + 1, ty + 1, this.zoom);
        const pNW = this.latLonToWorld(nwLL.lat, nwLL.lon);
        const pSE = this.latLonToWorld(seLL.lat, seLL.lon);
        sprite.x = pNW.x;
        sprite.y = pNW.y;
        sprite.width = pSE.x - pNW.x + 0.5;
        sprite.height = pSE.y - pNW.y + 0.5;
        sprite.tint = this.tint;
        entry.state = 'loaded';
        entry.texture = tex;
        entry.sprite = sprite;
        this.loadedTileCount += 1;
        this.container.addChild(sprite);
      } catch {
        entry.state = 'failed';
      }
    };

    img.onerror = () => {
      finish();
      entry.state = 'failed';
    };

    img.src = `${GSI_SEAMLESS_PHOTO}/${this.zoom}/${tx}/${ty}.jpg`;
  }

  destroy(): void {
    this.destroyed = true;
    for (const entry of this.tiles.values()) {
      try {
        entry.texture?.destroy(true);
      } catch {
        // Ignore teardown issues
      }
    }
    this.tiles.clear();
  }
}
