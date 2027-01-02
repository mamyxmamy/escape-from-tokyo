import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { soundManager } from '../audio/SoundManager';
import { profileStore } from '../core/ProfileStore';
import { viewportManager } from '../core/ViewportManager';
import type { CoopClient } from '../net/CoopClient';
import {
  TOKYO_AREAS,
  TOKYO_MAP_CENTER,
  TOKYO_MAP_DEFAULT_ZOOM,
  TOKYO_VECTOR_GEOGRAPHY,
} from '../shared/areas';
import { PLAYER_MAX_HP } from '../shared/constants';
import { VEST_CATALOG, WEAPON_MOD_SLOTS } from '../shared/gunsmith';
import type { AreaDefinition } from '../shared/types';
import { RoomLobbyPanel } from '../ui/RoomLobbyPanel';

type MapLayerMode = 'dark' | 'street' | 'vector';

const SELECTED_AREA_STORAGE_KEY = 'eft_selected_area_id';

function readStoredArea(): AreaDefinition {
  try {
    const id = window.sessionStorage.getItem(SELECTED_AREA_STORAGE_KEY);
    if (id) {
      const found = TOKYO_AREAS.find((a) => a.id === id && a.unlocked);
      if (found) return found;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return TOKYO_AREAS[0];
}

function saveStoredArea(id: string): void {
  try {
    window.sessionStorage.setItem(SELECTED_AREA_STORAGE_KEY, id);
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export class TokyoMapScene {
  readonly element: HTMLDivElement;
  private map: L.Map | null = null;
  private darkTiles: L.TileLayer | null = null;
  private streetTiles: L.TileLayer | null = null;
  private vectorBackdropGroup: L.LayerGroup | null = null;
  private markers = new Map<string, L.Marker>();
  private selectedArea: AreaDefinition;
  private currentMode: MapLayerMode = 'dark';
  private tileErrorCount = 0;
  private offlineNoticeEl: HTMLDivElement;
  private briefingEl: HTMLElement;
  private briefingContentEl: HTMLDivElement;
  private briefingFooterEl: HTMLDivElement;
  private lobbyPanel: RoomLobbyPanel;
  private unsubResize: (() => void) | null = null;

  constructor(
    private readonly onDeploy: (area: AreaDefinition, coopClient?: CoopClient | null) => void,
    private readonly onBackToBase: () => void,
    initialJoinCode?: string | null
  ) {
    this.selectedArea = readStoredArea();
    this.lobbyPanel = new RoomLobbyPanel(
      {
        getSelectedArea: () => this.selectedArea,
        getMaxHp: () => PLAYER_MAX_HP,
        onSyncArea: (area) => this.selectArea(area, true),
        onDeploySolo: (area) => {
          viewportManager.tryRequestFullscreen();
          this.onDeploy(area, null);
        },
        onDeployCoop: (area, client) => {
          viewportManager.tryRequestFullscreen();
          this.onDeploy(area, client);
        },
      },
      initialJoinCode
    );

    this.element = document.createElement('div');
    this.element.className = 'scene-layer tokyo-map-scene';

    const mapDiv = document.createElement('div');
    mapDiv.className = 'tokyo-leaflet-container';
    mapDiv.id = 'tokyo-leaflet-map';
    this.element.appendChild(mapDiv);

    this.element.insertAdjacentHTML(
      'beforeend',
      `
      <div class="map-topbar">
        <div class="map-title-block">
          <button id="btn-map-back" class="map-back-btn" type="button">← 拠点メニュー</button>
          <div>
            <h2>TOKYO TACTICAL MAP</h2>
            <div class="map-sub">東京近郊 封鎖区域マップ — 出撃先ピンを選択</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;pointer-events:auto">
          <div class="map-layer-switcher" role="tablist" aria-label="地図モード切替">
            <button class="map-layer-btn is-active" data-mode="dark" type="button">ダーク戦術</button>
            <button class="map-layer-btn" data-mode="street" type="button">標準道路図</button>
            <button class="map-layer-btn" data-mode="vector" type="button">ベクター図</button>
          </div>
          <button id="btn-map-fullscreen" class="fullscreen-toggle-btn" type="button">⛶ 全画面</button>
        </div>
      </div>
      <div class="map-quick-sectors" id="map-quick-sectors" aria-label="出撃可能エリア">
        ${TOKYO_AREAS.filter((a) => a.unlocked)
          .map(
            (a) =>
              `<button class="map-sector-chip ${a.id === this.selectedArea.id ? 'is-active' : ''}" data-quick-area="${a.id}" type="button">
                <span class="dot"></span>${a.shortName}
              </button>`
          )
          .join('')}
      </div>
      <div class="map-offline-notice" id="map-offline-notice" style="display:none">
        タイル読込不可のため高精度東京ベクター地図を表示中
      </div>
      <div class="map-hint-bar">ドラッグ移動・ホイール／ピンチ拡大縮小で東京都内を確認可能</div>
      `
    );

    this.offlineNoticeEl = this.element.querySelector('#map-offline-notice') as HTMLDivElement;
    this.briefingEl = document.createElement('aside');
    this.briefingEl.className = 'area-briefing-card';
    this.briefingEl.id = 'area-briefing-card';
    this.briefingContentEl = document.createElement('div');
    this.briefingContentEl.className = 'briefing-content';
    this.briefingFooterEl = document.createElement('div');
    this.briefingFooterEl.className = 'briefing-footer';
    this.briefingFooterEl.id = 'briefing-footer';
    this.briefingEl.appendChild(this.briefingContentEl);
    this.briefingEl.appendChild(this.briefingFooterEl);
    this.element.appendChild(this.briefingEl);

    const backBtn = this.element.querySelector('#btn-map-back') as HTMLButtonElement;
    backBtn.addEventListener('click', () => {
      soundManager.playUiClick();
      this.onBackToBase();
    });

    this.element.querySelector('#btn-map-fullscreen')?.addEventListener('click', () => {
      soundManager.unlock();
      viewportManager.toggleFullscreen();
    });

    this.element.querySelectorAll<HTMLButtonElement>('[data-quick-area]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = TOKYO_AREAS.find((a) => a.id === btn.dataset.quickArea);
        if (!target) return;
        soundManager.playUiClick();
        this.selectArea(target);
      });
    });

    this.element.querySelectorAll<HTMLButtonElement>('.map-layer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const mode = btn.dataset.mode as MapLayerMode;
        this.switchLayer(mode);
      });
    });

    this.unsubResize = viewportManager.onChange(() => {
      setTimeout(() => this.map?.invalidateSize(), 60);
    });

    requestAnimationFrame(() => this.initLeafletMap(mapDiv));
    this.renderBriefing();
  }

  private initLeafletMap(container: HTMLElement): void {
    const map = L.map(container, {
      center: TOKYO_MAP_CENTER,
      zoom: TOKYO_MAP_DEFAULT_ZOOM,
      minZoom: 10,
      maxZoom: 16,
      zoomControl: false,
      attributionControl: true,
      renderer: L.svg({ padding: 1.5 }),
    });
    this.map = map;

    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    // Keyless OpenStreetMap tiles (styled dark via CSS filter to avoid paid/API-keyed CARTO watermarks)
    this.darkTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
      className: 'osm-dark-tiles',
    });

    this.streetTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    });

    const handleTileError = () => {
      this.tileErrorCount += 1;
      if (this.tileErrorCount >= 3 && this.currentMode !== 'vector') {
        this.offlineNoticeEl.style.display = 'block';
        this.vectorBackdropGroup?.eachLayer((layer) => {
          if (layer instanceof L.Path) {
            layer.setStyle({ opacity: 0.92, fillOpacity: 0.85 });
          }
        });
      }
    };

    this.darkTiles.on('tileerror', handleTileError);
    this.streetTiles.on('tileerror', handleTileError);

    // Build authentic vector Greater Tokyo geography (always rendered as overlay/fallback)
    this.vectorBackdropGroup = this.buildVectorGeography();
    this.vectorBackdropGroup.addTo(map);

    this.darkTiles.addTo(map);

    // Add all 11 real-world area pins
    this.buildAreaPins(map);

    const syncZoomClass = () => {
      container.classList.toggle('is-zoom-overview', map.getZoom() <= 11);
    };
    map.on('zoomend', syncZoomClass);
    syncZoomClass();

    // Ensure accurate size inside scaled container
    setTimeout(() => map.invalidateSize(), 120);
  }

  private buildVectorGeography(): L.LayerGroup {
    const group = L.layerGroup();

    // Tokyo Bay water
    L.polygon(TOKYO_VECTOR_GEOGRAPHY.tokyoBayWater, {
      color: '#254a6b',
      weight: 1.5,
      fillColor: '#091f35',
      fillOpacity: 0.65,
      interactive: false,
    }).addTo(group);

    // Reclaimed bayside islands (Toyosu / Tsukishima / Odaiba)
    for (const island of TOKYO_VECTOR_GEOGRAPHY.baysideIslands) {
      L.polygon(island, {
        color: '#475569',
        weight: 1.2,
        fillColor: '#1a2432',
        fillOpacity: 0.72,
        interactive: false,
      }).addTo(group);
    }

    // Green parks
    for (const park of TOKYO_VECTOR_GEOGRAPHY.greenParks) {
      L.polygon(park, {
        color: '#1e4b3a',
        weight: 1,
        fillColor: '#102d24',
        fillOpacity: 0.62,
        interactive: false,
      }).addTo(group);
    }

    // Imperial Palace moat
    L.polygon(TOKYO_VECTOR_GEOGRAPHY.imperialPalace, {
      color: '#2c6f82',
      weight: 2.2,
      fillColor: '#133128',
      fillOpacity: 0.72,
      interactive: false,
    }).addTo(group);

    // Rivers
    L.polyline(TOKYO_VECTOR_GEOGRAPHY.sumidaRiver, {
      color: '#1d4f73',
      weight: 7,
      opacity: 0.68,
      interactive: false,
    }).addTo(group);

    L.polyline(TOKYO_VECTOR_GEOGRAPHY.arakawaRiver, {
      color: '#1d4f73',
      weight: 9,
      opacity: 0.55,
      interactive: false,
    }).addTo(group);

    L.polyline(TOKYO_VECTOR_GEOGRAPHY.kandaRiver, {
      color: '#1d4f73',
      weight: 2.8,
      opacity: 0.65,
      interactive: false,
    }).addTo(group);

    // Major arterial highways
    for (const road of TOKYO_VECTOR_GEOGRAPHY.arterialRoads) {
      L.polyline(road, {
        color: '#64748b',
        weight: 2,
        opacity: 0.55,
        interactive: false,
      }).addTo(group);
    }

    // JR Chuo Line
    L.polyline(TOKYO_VECTOR_GEOGRAPHY.chuoLine, {
      color: '#ea580c',
      weight: 2.4,
      opacity: 0.58,
      dashArray: '6 5',
      interactive: false,
    }).addTo(group);

    // JR Yamanote Line loop
    L.polyline(TOKYO_VECTOR_GEOGRAPHY.yamanoteLine, {
      color: '#22c55e',
      weight: 3,
      opacity: 0.7,
      dashArray: '8 4',
      interactive: false,
    }).addTo(group);

    // Subtle district reference labels
    for (const label of TOKYO_VECTOR_GEOGRAPHY.districtLabels) {
      L.marker([label.lat, label.lng], {
        interactive: false,
        icon: L.divIcon({
          className: 'tokyo-pin-wrapper',
          html: `<div class="vector-district-label">${label.name}</div>`,
          iconSize: [0, 0],
        }),
      }).addTo(group);
    }

    return group;
  }

  private buildAreaPins(map: L.Map): void {
    for (const area of TOKYO_AREAS) {
      const isSelected = area.id === this.selectedArea.id;
      const marker = L.marker([area.lat, area.lng], {
        icon: this.createPinIcon(area, isSelected),
        zIndexOffset: isSelected ? 1000 : area.unlocked ? 200 : 0,
      }).addTo(map);

      marker.on('click', () => {
        soundManager.playUiClick();
        this.selectArea(area);
      });

      this.markers.set(area.id, marker);
    }
  }

  private createPinIcon(area: AreaDefinition, selected: boolean): L.DivIcon {
    const classes = [
      'tokyo-pin',
      `tokyo-pin--${area.id}`,
      area.unlocked ? 'is-unlocked' : 'is-locked',
      selected ? 'is-selected' : '',
    ]
      .filter(Boolean)
      .join(' ');
    const compactName = area.shortName.split('・')[0].replace(/駅$/, '');
    const badge = area.unlocked ? '● ACTIVE' : '🔒';
    return L.divIcon({
      className: 'tokyo-pin-wrapper',
      html: `
        <div class="${classes}" id="pin-${area.id}" data-area-id="${area.id}">
          <div class="tokyo-pin-label">
            <span class="tokyo-pin-name-full">${area.shortName}</span>
            <span class="tokyo-pin-name-compact">${compactName}</span>
            <span class="tokyo-pin-badge">${badge}</span>
          </div>
          ${area.unlocked ? '<div class="tokyo-pin-pulse"></div>' : ''}
          <div class="tokyo-pin-head"></div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }

  private selectArea(area: AreaDefinition, fromSync = false): void {
    this.selectedArea = area;
    if (area.unlocked) {
      saveStoredArea(area.id);
    }
    for (const a of TOKYO_AREAS) {
      const m = this.markers.get(a.id);
      const isSelected = a.id === area.id;
      m?.setIcon(this.createPinIcon(a, isSelected));
      m?.setZIndexOffset(isSelected ? 1000 : a.unlocked ? 200 : 0);
    }
    this.element.querySelectorAll<HTMLButtonElement>('[data-quick-area]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.quickArea === area.id);
    });
    this.map?.panTo([area.lat, area.lng], { animate: true, duration: 0.4 });
    if (area.unlocked) {
      this.lobbyPanel.notifySelectedAreaChanged(area, !fromSync);
    }
    this.renderBriefing();
  }

  private switchLayer(mode: MapLayerMode): void {
    this.currentMode = mode;
    this.element.querySelectorAll<HTMLButtonElement>('.map-layer-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mode === mode);
    });
    if (!this.map) return;

    if (this.darkTiles && this.map.hasLayer(this.darkTiles)) this.map.removeLayer(this.darkTiles);
    if (this.streetTiles && this.map.hasLayer(this.streetTiles)) {
      this.map.removeLayer(this.streetTiles);
    }

    if (mode === 'dark' && this.darkTiles) {
      this.darkTiles.addTo(this.map);
      this.offlineNoticeEl.style.display = this.tileErrorCount >= 3 ? 'block' : 'none';
    } else if (mode === 'street' && this.streetTiles) {
      this.streetTiles.addTo(this.map);
      this.offlineNoticeEl.style.display = this.tileErrorCount >= 3 ? 'block' : 'none';
    } else {
      this.offlineNoticeEl.style.display = 'none';
    }
  }

  private renderBriefing(): void {
    const a = this.selectedArea;
    this.briefingContentEl.innerHTML = `
      <div class="briefing-header">
        <div class="briefing-status-row">
          <span class="briefing-badge ${a.unlocked ? 'briefing-badge--active' : 'briefing-badge--locked'}">
            ${a.unlocked ? 'ACTIVE SECTOR' : 'LOCKED'}
          </span>
          <span class="briefing-tier">${a.dangerLabel}</span>
        </div>
        <h3 class="briefing-title">${a.name}</h3>
        <div class="briefing-subtitle">${a.subtitle}</div>
      </div>
      <div class="briefing-body">
        <p class="briefing-desc">${a.description}</p>
        <div class="briefing-kv">
          <div class="briefing-kv-row">
            <span class="briefing-kv-label">想定残存物資レアリティ</span>
            <span class="briefing-kv-value">${a.expectedLoot}</span>
          </div>
          <div class="briefing-kv-row">
            <span class="briefing-kv-label">主なドロップ傾向</span>
            <span class="briefing-kv-value">${a.dropTendency}</span>
          </div>
          <div class="briefing-kv-row">
            <span class="briefing-kv-label">解放状況</span>
            <span class="briefing-kv-value">${a.unlockCondition}</span>
          </div>
        </div>
        ${
          a.unlocked
            ? (() => {
                const profile = profileStore.getProfile();
                const st = profileStore.getComputedStats();
                const modCount = WEAPON_MOD_SLOTS.filter((s) => profile.equippedMods[s]).length;
                const vest = VEST_CATALOG[profile.equippedVest];
                return `
          <div class="briefing-loadout" style="${profile.equippedVest === 'none' ? 'border-color:rgba(239,68,68,.65)' : ''}">
            <div class="briefing-loadout-title">CURRENT LOADOUT // 拠点装備連動</div>
            <ul class="briefing-loadout-list">
              <li>・保証フルオートMG（${st.magazineSize}発 / 威力${st.damage} / 改造${modCount}/5枠）</li>
              <li>・サブ: グレネード（${st.initialSubAmmo}発 / 爆風${st.grenadeBlastRadius}）</li>
              <li>
                <div class="briefing-vest-pill ${profile.equippedVest === 'none' ? 'is-missing' : 'is-equipped'}">
                  ${
                    profile.equippedVest === 'none'
                      ? '⚠ 安全ベスト未装着（死亡時全ロスト / 安全枠0）'
                      : `🦺 着用中：${vest.name}`
                  }
                </div>
              </li>
              <li>・バッグ: 大容量 20枠（紫以上自動格納ON）</li>
            </ul>
          </div>
        `;
              })()
            : `
          <div class="briefing-loadout" style="border-color: rgba(148,163,184,0.28)">
            <div class="briefing-loadout-title" style="color:#94a3b8">ACCESS RESTRICTED // 予告エリア</div>
            <ul class="briefing-loadout-list" style="color:#94a3b8">
              <li>・このエリアは Phase 2 のタスク達成により解放予定です。</li>
              <li>・現在は解放済みの7駅（新宿・渋谷・東京・銀座・吉祥寺・調布・八王子）から出撃できます。</li>
            </ul>
          </div>
        `
        }
      </div>
    `;

    if (a.unlocked) {
      if (this.lobbyPanel.element.parentElement !== this.briefingFooterEl) {
        this.briefingFooterEl.innerHTML = '';
        this.briefingFooterEl.appendChild(this.lobbyPanel.element);
      }
    } else {
      if (this.lobbyPanel.element.parentElement === this.briefingFooterEl) {
        this.lobbyPanel.element.remove();
      }
      this.briefingFooterEl.innerHTML = `
        <button class="tactical-btn briefing-deploy-btn" type="button" disabled>
          LOCKED（タスク達成で解放）
        </button>
        <button id="btn-focus-shinjuku" class="tactical-btn" type="button" style="padding:8px 12px;font-size:11px">
          新宿・歌舞伎町を選択
        </button>
      `;
      const focusBtn = this.briefingFooterEl.querySelector(
        '#btn-focus-shinjuku'
      ) as HTMLButtonElement | null;
      focusBtn?.addEventListener('click', () => {
        soundManager.playUiClick();
        this.selectArea(TOKYO_AREAS[0]);
      });
    }
  }

  destroy(): void {
    this.lobbyPanel.destroy();
    this.unsubResize?.();
    this.unsubResize = null;
    this.map?.remove();
    this.map = null;
    this.element.remove();
  }
}
