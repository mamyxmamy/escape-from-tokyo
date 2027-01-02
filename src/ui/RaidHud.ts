import { soundManager } from '../audio/SoundManager';
import type { InputManager, StickVisualState } from '../core/InputManager';
import { viewportManager } from '../core/ViewportManager';
import type { RaidWorld } from '../game/RaidWorld';
import { TIER_META } from '../shared/constants';
import { INDIVIDUAL_EXTRACT_HOLD_SEC, SQUAD_SLOT_CSS } from '../shared/coopTypes';
import type { Vec2 } from '../shared/types';
import { BagModal } from './BagModal';
import { BuffSelectBar } from './BuffSelectBar';
import { DevPanel } from './DevPanel';
import { MinimapView } from './MinimapView';

export class RaidHud {
  readonly element: HTMLDivElement;
  readonly bagModal: BagModal;
  private minimap: MinimapView;
  private buffBar: BuffSelectBar;
  private devPanel: DevPanel;

  private hpNumEl: HTMLElement;
  private hpFillEl: HTMLElement;
  private ecgSvgEl: HTMLElement;
  private ammoEl: HTMLElement;
  private ammoSegsEl: HTMLElement;
  private ammoSegNodes: HTMLElement[];
  private reloadTrackEl: HTMLElement;
  private reloadFillEl: HTMLElement;
  private zoneEl: HTMLElement;
  private vestBtnEl: HTMLButtonElement;
  private buffBadgesEl: HTMLElement;
  private squadMetaEl: HTMLElement;
  private squadBoxEl: HTMLElement;
  private timerPillEl: HTMLElement;
  private timerPhaseEl: HTMLElement;
  private timerClockEl: HTMLElement;
  private announcementEl: HTMLElement;
  private subBadgeEl: HTMLElement;
  private bagBadgeEl: HTMLElement;
  private bagSubLabelEl: HTMLElement;
  private downedCtaEl: HTMLElement;
  private downedTimerEl: HTMLElement;
  private shockwaveBtnEl: HTMLButtonElement;
  private reviveHudEl: HTMLElement;
  private reviveArcEl: SVGCircleElement;
  private revivePctEl: HTMLElement;
  private reviveLabelEl: HTMLElement;
  private extractHudEl: HTMLElement;
  private extractLabelEl: HTMLElement;
  private extractFillEl: HTMLElement;
  private spectateBarEl: HTMLElement;
  private spectateLabelEl: HTMLElement;

  private movePuniconEl: HTMLElement;
  private moveKnobEl: HTMLElement;
  private moveStemEl: HTMLElement;
  private moveRestEl: HTMLElement;

  private aimPuniconEl: HTMLElement;
  private aimKnobEl: HTMLElement;
  private aimStemEl: HTMLElement;
  private aimRestEl: HTMLElement;
  private aimSubLabelEl: HTMLElement;

  private lastVestKey = '';
  private lastBuffBadgeKey = '';
  private lastAimSubHtml = '';
  private lastAmmoSegKey = '';
  private lastSquadKey = '';
  private trainBadgeEl: HTMLElement;

  constructor(
    private readonly getWorld: () => RaidWorld,
    input: InputManager,
    stageRoot: HTMLElement,
    onToggleRoofBlend?: () => boolean
  ) {
    const world = getWorld();
    const initStats = world.loadoutStats;

    this.element = document.createElement('div');
    this.element.className = 'raid-hud-layer';

    this.element.innerHTML = `
      <!-- Dedicated lower layer for full-half floating Punicon swipe catchers -->
      <div class="punicon-layer">
        <div class="punicon-zone punicon-zone--left" id="punicon-left-zone" data-interactive="true">
          <div class="punicon-rest-guide punicon-rest-guide--move" id="punicon-move-rest">
            <div class="punicon-rest-dot"></div>
            <span>MOVE ぷにコン<br /><small>左半分どこでも</small></span>
          </div>
        </div>
        <div class="punicon-zone punicon-zone--right" id="punicon-right-zone" data-interactive="true">
          <div class="punicon-rest-guide punicon-rest-guide--aim" id="punicon-aim-rest">
            <div class="punicon-rest-dot punicon-rest-dot--aim"></div>
            <span>AIM&amp;FIRE ぷにコン<br /><small id="punicon-aim-sub">ドラッグ射撃<br />タップでリロード</small></span>
          </div>
        </div>

        <!-- Active Floating Punicon Elastic Visuals -->
        <div class="punicon-active punicon-active--move" id="punicon-move-visual">
          <div class="punicon-anchor-ring"></div>
          <div class="punicon-stem" id="punicon-move-stem"></div>
          <div class="punicon-thumb" id="punicon-move-knob"></div>
        </div>
        <div class="punicon-active punicon-active--aim" id="punicon-aim-visual">
          <div class="punicon-anchor-ring"></div>
          <div class="punicon-stem" id="punicon-aim-stem"></div>
          <div class="punicon-thumb" id="punicon-aim-knob"></div>
        </div>
      </div>

      <!-- Dedicated upper layer for interactive HUD controls (always above Punicon) -->
      <div class="hud-chrome-layer" id="hud-chrome-layer">
        <!-- Top Left: HP + ECG, Safety Vest Indicator, Squad toggle, Ammo + Segments, Reload, Buff Chips -->
        <div class="hud-top-left" data-ui-block="true">
          <div class="hud-panel">
            <div class="hud-row-between">
              <span class="hud-label hud-ecg-label">
                <svg class="hud-ecg-svg" id="hud-ecg-svg" width="46" height="14" viewBox="0 0 46 14" fill="none" aria-hidden="true">
                  <polyline class="hud-ecg-line" points="0,7 9,7 12,3 15,11 19,1 23,13 26,7 46,7" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                </svg>
                <span>OPERATOR HP</span>
              </span>
              <span class="hud-hp-num" id="hud-hp-num">100 / 100</span>
            </div>
            <div class="hud-hp-bar">
              <div class="hud-hp-fill" id="hud-hp-fill"></div>
            </div>
            <div class="hud-ammo-row">
              <span class="hud-label">TYPE-89C // FULL-AUTO</span>
              <span class="hud-ammo-num" id="hud-ammo-num">${initStats.magazineSize}<span class="hud-ammo-inf">/ ∞</span></span>
            </div>
            <div class="hud-ammo-segs" id="hud-ammo-segs" aria-hidden="true"></div>
            <div class="hud-reload-track" id="hud-reload-track">
              <div class="hud-reload-fill" id="hud-reload-fill"></div>
            </div>
            <div class="hud-zone-line" id="hud-zone-line">${world.getCurrentZoneName()} · 探索 ${world.discoveredZones.size}/${world.map.zones.length}</div>
          </div>

          <button id="hud-vest-status" class="hud-vest-badge" data-interactive="true" data-ui-block="true" type="button" title="タップでバッグ・安全ポケット管理を開く"></button>

          <div style="display:flex;align-items:center;gap:6px">
            <button id="btn-squad-toggle" data-interactive="true" type="button"
              style="font-family:var(--font-mono);font-size:10px;padding:4px 8px;border:1px solid rgba(148,163,184,.35);border-radius:1px;background:rgba(10,14,20,.88);color:#cbd5e1;letter-spacing:.08em">
              SQUAD
            </button>
            <span id="hud-squad-meta" style="font-family:var(--font-mono);font-size:9px;color:rgba(203,213,225,.85)">SOLO // NO BOT</span>
          </div>
          <div class="hud-squad-box" id="hud-squad-box"></div>
          <div class="hud-buff-badges" id="hud-buff-badges"></div>
        </div>

        <!-- Top Center: Timer + DEV + Fullscreen -->
        <div class="hud-top-center" data-ui-block="true">
          <div class="hud-timer-row">
            <div class="hud-timer-pill" id="hud-timer-pill">
              <span class="hud-timer-phase" id="hud-timer-phase">探索フェーズ</span>
              <span class="hud-timer-clock" id="hud-timer-clock">04:00</span>
            </div>
            <div id="hud-dev-slot"></div>
            <button id="btn-raid-fullscreen" class="fullscreen-toggle-btn hud-icon-btn" data-interactive="true" data-ui-block="true" type="button" title="全画面表示切替" aria-label="全画面表示切替">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
            </button>
          </div>
          <div class="hud-train-badge" id="hud-train-badge">TRAIN PASSING // 銃声減衰中</div>
        </div>

        <!-- Bottom Center Announcement (keeps red neon Kabukicho arch unobstructed!) -->
        <div class="hud-announcement" id="hud-announcement"></div>

        <!-- Co-op Individual Extraction Progress Bar -->
        <div class="coop-extract-hud" id="coop-extract-hud">
          <div class="coop-extract-label" id="coop-extract-label">個別脱出中 0.0 / 3.0s</div>
          <div class="coop-extract-track"><div class="coop-extract-fill" id="coop-extract-fill"></div></div>
        </div>

        <!-- Co-op Revive Progress Ring -->
        <div class="coop-revive-hud" id="coop-revive-hud">
          <div class="coop-revive-ring-wrap">
            <svg width="68" height="68" viewBox="0 0 68 68">
              <circle cx="34" cy="34" r="28" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="6" />
              <circle id="coop-revive-arc" cx="34" cy="34" r="28" fill="none" stroke="#4ade80" stroke-width="6"
                stroke-linecap="round" stroke-dasharray="175.93" stroke-dashoffset="175.93" transform="rotate(-90 34 34)" />
            </svg>
            <span class="coop-revive-pct" id="coop-revive-pct">0%</span>
          </div>
          <div class="coop-revive-label" id="coop-revive-label">蘇生中...</div>
        </div>

        <!-- Co-op Spectate Controls -->
        <div class="coop-spectate-bar" id="coop-spectate-bar" data-interactive="true" data-ui-block="true">
          <span class="coop-spectate-label" id="coop-spectate-label">SPECTATING: P2</span>
          <button id="btn-spectate-next" class="coop-spectate-btn" type="button">対象切替</button>
          <button id="btn-spectate-exit" class="coop-spectate-btn coop-spectate-btn--exit" type="button">リザルト／ロビーへ戻る</button>
        </div>

        <!-- Downed CTA -->
        <div class="downed-overlay-cta" id="downed-cta" data-interactive="true" data-ui-block="true">
          <div class="downed-title" id="downed-timer-label">DOWNED — 出血残り 10.0s</div>
          <button id="btn-shockwave-revive" class="tactical-btn tactical-btn--extract" type="button"
            style="display:none;padding:10px 22px;font-size:13px">
            衝撃波で自己復帰（1回）
          </button>
        </div>

        <!-- Bottom Right: Enlarged Action Buttons (BAG & GL SUB only; reload is tap on right Punicon!) -->
        <div class="hud-action-cluster" data-ui-block="true">
          <button id="btn-hud-bag" class="hud-circle-btn hud-circle-btn--bag" data-interactive="true" data-ui-block="true" type="button">
            <span class="hud-btn-main">BAG</span>
            <span class="hud-btn-sub" id="hud-bag-sub-label">20+${initStats.safetyPocketCapacity}</span>
            <span class="hud-btn-badge hud-btn-badge--blue" id="hud-bag-badge">0</span>
          </button>
          <button id="btn-hud-sub" class="hud-circle-btn hud-circle-btn--sub" data-interactive="true" data-ui-block="true" type="button">
            <span class="hud-btn-main hud-btn-main--lg">GL</span>
            <span class="hud-btn-sub">SUB</span>
            <span class="hud-btn-badge" id="hud-sub-badge">${initStats.initialSubAmmo}</span>
          </button>
        </div>
      </div>
    `;

    // Query HUD elements
    this.hpNumEl = this.element.querySelector('#hud-hp-num') as HTMLElement;
    this.hpFillEl = this.element.querySelector('#hud-hp-fill') as HTMLElement;
    this.ecgSvgEl = this.element.querySelector('#hud-ecg-svg') as HTMLElement;
    this.ammoEl = this.element.querySelector('#hud-ammo-num') as HTMLElement;
    this.ammoSegsEl = this.element.querySelector('#hud-ammo-segs') as HTMLElement;
    this.ammoSegsEl.innerHTML = Array.from({ length: 16 }, () => '<span class="hud-ammo-seg is-filled"></span>').join('');
    this.ammoSegNodes = Array.from(this.ammoSegsEl.querySelectorAll('.hud-ammo-seg'));
    this.reloadTrackEl = this.element.querySelector('#hud-reload-track') as HTMLElement;
    this.reloadFillEl = this.element.querySelector('#hud-reload-fill') as HTMLElement;
    this.zoneEl = this.element.querySelector('#hud-zone-line') as HTMLElement;
    this.vestBtnEl = this.element.querySelector('#hud-vest-status') as HTMLButtonElement;
    this.buffBadgesEl = this.element.querySelector('#hud-buff-badges') as HTMLElement;
    this.squadMetaEl = this.element.querySelector('#hud-squad-meta') as HTMLElement;
    this.squadBoxEl = this.element.querySelector('#hud-squad-box') as HTMLElement;
    this.timerPillEl = this.element.querySelector('#hud-timer-pill') as HTMLElement;
    this.timerPhaseEl = this.element.querySelector('#hud-timer-phase') as HTMLElement;
    this.timerClockEl = this.element.querySelector('#hud-timer-clock') as HTMLElement;
    this.announcementEl = this.element.querySelector('#hud-announcement') as HTMLElement;
    this.subBadgeEl = this.element.querySelector('#hud-sub-badge') as HTMLElement;
    this.bagBadgeEl = this.element.querySelector('#hud-bag-badge') as HTMLElement;
    this.bagSubLabelEl = this.element.querySelector('#hud-bag-sub-label') as HTMLElement;
    this.downedCtaEl = this.element.querySelector('#downed-cta') as HTMLElement;
    this.downedTimerEl = this.element.querySelector('#downed-timer-label') as HTMLElement;
    this.shockwaveBtnEl = this.element.querySelector('#btn-shockwave-revive') as HTMLButtonElement;
    this.reviveHudEl = this.element.querySelector('#coop-revive-hud') as HTMLElement;
    this.reviveArcEl = this.element.querySelector('#coop-revive-arc') as unknown as SVGCircleElement;
    this.revivePctEl = this.element.querySelector('#coop-revive-pct') as HTMLElement;
    this.reviveLabelEl = this.element.querySelector('#coop-revive-label') as HTMLElement;
    this.extractHudEl = this.element.querySelector('#coop-extract-hud') as HTMLElement;
    this.extractLabelEl = this.element.querySelector('#coop-extract-label') as HTMLElement;
    this.extractFillEl = this.element.querySelector('#coop-extract-fill') as HTMLElement;
    this.spectateBarEl = this.element.querySelector('#coop-spectate-bar') as HTMLElement;
    this.spectateLabelEl = this.element.querySelector('#coop-spectate-label') as HTMLElement;

    this.element.querySelector('#btn-spectate-next')?.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlock();
      this.getWorld().cycleSpectateTarget();
    });
    this.element.querySelector('#btn-spectate-exit')?.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlock();
      soundManager.playUiClick();
      this.getWorld().leaveSpectateToResult();
    });

    this.movePuniconEl = this.element.querySelector('#punicon-move-visual') as HTMLElement;
    this.moveKnobEl = this.element.querySelector('#punicon-move-knob') as HTMLElement;
    this.moveStemEl = this.element.querySelector('#punicon-move-stem') as HTMLElement;
    this.moveRestEl = this.element.querySelector('#punicon-move-rest') as HTMLElement;

    this.aimPuniconEl = this.element.querySelector('#punicon-aim-visual') as HTMLElement;
    this.aimKnobEl = this.element.querySelector('#punicon-aim-knob') as HTMLElement;
    this.aimStemEl = this.element.querySelector('#punicon-aim-stem') as HTMLElement;
    this.aimRestEl = this.element.querySelector('#punicon-aim-rest') as HTMLElement;
    this.aimSubLabelEl = this.element.querySelector('#punicon-aim-sub') as HTMLElement;

    // Compose child UI components inside upper HUD chrome layer
    const chromeLayer = this.element.querySelector('#hud-chrome-layer') as HTMLElement;
    this.minimap = new MinimapView((type) => this.getWorld().sendRadioPing(type));
    chromeLayer.appendChild(this.minimap.element);

    this.trainBadgeEl = this.element.querySelector('#hud-train-badge') as HTMLElement;
    this.devPanel = new DevPanel({
      skipToExtraction: () => this.getWorld().devSkipToExtraction(),
      forceBuff: () => this.getWorld().devForceBuffOffer(),
      spawnHighTierCrate: () => this.getWorld().devSpawnHighTierCrate(),
      spawnLungeTest: () => this.getWorld().devSpawnLungeTest(),
      triggerTrainPass: () => this.getWorld().devTriggerTrainPass(),
      toggleRoofBlend: () => (onToggleRoofBlend ? onToggleRoofBlend() : false),
      initialRoofBlend: Boolean(world.map.geoOverlay),
      forceDown: () => this.getWorld().devForceDown(),
    });
    this.element.querySelector('#hud-dev-slot')?.appendChild(this.devPanel.element);

    this.element.querySelector('#btn-raid-fullscreen')?.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.element.querySelector('#btn-raid-fullscreen')?.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlock();
      viewportManager.toggleFullscreen();
    });

    // Centered 5-second upgrade modal mounted at HUD root
    this.buffBar = new BuffSelectBar((buffId) => this.getWorld().pickBuff(buffId));
    this.element.appendChild(this.buffBar.element);

    this.bagModal = new BagModal(getWorld, (open) => {
      this.getWorld().setPausedForBag(open);
    });
    this.element.appendChild(this.bagModal.element);

    // Coordinate converter from client pixels to logical stage coordinates
    const toLogical = (clientX: number, clientY: number): Vec2 => {
      const rect = stageRoot.getBoundingClientRect();
      const sz = viewportManager.getSize();
      return {
        x: ((clientX - rect.left) / rect.width) * sz.width,
        y: ((clientY - rect.top) / rect.height) * sz.height,
      };
    };

    // Bind full-half floating Punicon zones
    input.bindFloatingPuniconZone(
      this.element.querySelector('#punicon-left-zone') as HTMLElement,
      'move',
      toLogical
    );
    input.bindFloatingPuniconZone(
      this.element.querySelector('#punicon-right-zone') as HTMLElement,
      'aim',
      toLogical
    );

    // Fallback click handler for stationary taps/clicks on the right Aim&Fire Punicon guide
    this.aimRestEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (input.wasRecentAimDrag()) return;
      soundManager.unlock();
      input.queueReload();
    });

    // Stop pointerdown propagation on interactive HUD buttons so Punicon never activates beneath them
    this.vestBtnEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundManager.unlock();
      soundManager.playUiClick();
      this.bagModal.toggle();
    });

    this.element.querySelector('#btn-hud-sub')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundManager.unlock();
      input.queueSubWeapon();
    });

    this.element.querySelector('#btn-hud-bag')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundManager.unlock();
      soundManager.playUiClick();
      this.bagModal.toggle();
    });

    this.element.querySelector('#btn-squad-toggle')?.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.element.querySelector('#btn-squad-toggle')?.addEventListener('click', () => {
      soundManager.playUiClick();
      this.squadBoxEl.classList.toggle('is-visible');
    });

    this.shockwaveBtnEl.addEventListener('click', () => {
      soundManager.unlock();
      this.getWorld().triggerShockwaveRevive();
    });
  }

  toggleMinimapMode(): void {
    this.minimap.toggleMode();
  }

  updatePuniconVisuals(move: StickVisualState, aim: StickVisualState): void {
    this.applyPuniconVisual(move, this.movePuniconEl, this.moveKnobEl, this.moveStemEl, this.moveRestEl);
    this.applyPuniconVisual(aim, this.aimPuniconEl, this.aimKnobEl, this.aimStemEl, this.aimRestEl);
  }

  private applyPuniconVisual(
    stick: StickVisualState,
    containerEl: HTMLElement,
    knobEl: HTMLElement,
    stemEl: HTMLElement,
    restEl: HTMLElement
  ): void {
    const len = Math.hypot(stick.dx, stick.dy);
    if (!stick.active || len <= 8) {
      containerEl.classList.remove('is-active');
      restEl.classList.remove('is-hidden');
      return;
    }

    restEl.classList.add('is-hidden');
    containerEl.classList.add('is-active');
    containerEl.style.left = `${stick.originX}px`;
    containerEl.style.top = `${stick.originY}px`;
    knobEl.style.transform = `translate(${stick.dx}px, ${stick.dy}px)`;

    const angleDeg = (Math.atan2(stick.dy, stick.dx) * 180) / Math.PI;
    stemEl.style.width = `${len}px`;
    stemEl.style.transform = `rotate(${angleDeg}deg)`;
    stemEl.style.opacity = len > 4 ? '1' : '0';
  }

  update(world: RaidWorld, time: number): void {
    const p = world.player.state;

    // HP + animated ECG waveform
    const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    this.hpNumEl.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    this.hpFillEl.style.width = `${hpPct}%`;
    this.hpFillEl.classList.toggle('is-low', hpPct <= 35);
    this.ecgSvgEl.classList.toggle('is-danger', hpPct <= 35 || p.downed);

    // Ammo, 16-segment bar & Reload
    this.ammoEl.innerHTML = p.reloading
      ? `<span style="font-size:12px;color:#fbbf24">RELOAD...</span>`
      : `${p.ammo}<span class="hud-ammo-inf">/ ∞</span>`;
    const filledSegs = p.reloading
      ? 0
      : Math.max(0, Math.min(16, Math.ceil((p.ammo / Math.max(1, p.maxAmmo)) * 16)));
    const isLowAmmo = !p.reloading && p.ammo / Math.max(1, p.maxAmmo) <= 0.25;
    const ammoSegKey = `${filledSegs}|${isLowAmmo ? 1 : 0}`;
    if (ammoSegKey !== this.lastAmmoSegKey) {
      this.lastAmmoSegKey = ammoSegKey;
      for (let i = 0; i < this.ammoSegNodes.length; i++) {
        const node = this.ammoSegNodes[i];
        const on = i < filledSegs;
        node.classList.toggle('is-filled', on && !isLowAmmo);
        node.classList.toggle('is-low', on && isLowAmmo);
      }
    }
    this.reloadTrackEl.classList.toggle('is-active', p.reloading);
    if (p.reloading) {
      const pct = Math.max(0, Math.min(100, (1 - p.reloadTimer / p.reloadDurationSec) * 100));
      this.reloadFillEl.style.width = `${pct}%`;
    }

    // Reflect reload state directly on the right Aim&Fire Punicon guide
    this.aimRestEl.classList.toggle('is-reloading', p.reloading);
    const nextSubHtml = p.reloading ? 'RELOADING...' : 'ドラッグ射撃<br />タップでリロード';
    if (this.lastAimSubHtml !== nextSubHtml) {
      this.lastAimSubHtml = nextSubHtml;
      this.aimSubLabelEl.innerHTML = nextSubHtml;
    }

    // Safety Vest Status Badge with CAD SVG icon & live pocket slot pips
    const cap = world.loot.safetyPocketCapacity;
    const pocket = world.loot.safetyPocket;
    const vestKey = `${cap}|${pocket.map((i) => i.tier).join(',')}`;
    if (vestKey !== this.lastVestKey) {
      this.lastVestKey = vestKey;
      this.vestBtnEl.classList.toggle('is-equipped', cap > 0);
      this.vestBtnEl.classList.toggle('is-missing', cap === 0);
      if (cap > 0) {
        const pips = Array.from({ length: cap }, (_, i) => {
          const item = pocket[i];
          if (item) {
            const col = TIER_META[item.tier].css;
            return `<span class="vest-pip is-filled" style="background:${col};box-shadow:0 0 6px ${col}"></span>`;
          }
          return `<span class="vest-pip"></span>`;
        }).join('');
        this.vestBtnEl.innerHTML = `
          <span class="vest-status-text">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            安全ベスト着用中
          </span>
          <span class="vest-pips-row">${pips}<span class="vest-cap-text">${pocket.length}/${cap}</span></span>
        `;
      } else {
        this.vestBtnEl.innerHTML = `
          <span class="vest-status-text">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            安全ベスト未装着
          </span>
          <span class="vest-cap-text">全ロスト</span>
        `;
      }
    }

    this.zoneEl.textContent = `${world.getCurrentZoneName()} · 探索 ${world.discoveredZones.size}/${world.map.zones.length}`;
    this.subBadgeEl.textContent = String(p.subAmmo);
    this.bagBadgeEl.textContent = String(world.loot.getAllUnidentifiedCount());
    this.bagSubLabelEl.textContent = `20+${cap}`;

    // Active buff chips (only re-render DOM when changed)
    const badges = world.buffs.getActiveBadges();
    const badgeKey = badges.map((b) => `${b.id}:${b.count}`).join('|');
    if (badgeKey !== this.lastBuffBadgeKey) {
      this.lastBuffBadgeKey = badgeKey;
      this.buffBadgesEl.innerHTML = badges
        .map(
          (b) =>
            `<span class="hud-buff-chip ${b.rare ? 'is-rare' : ''} ${b.unique ? 'is-unique' : ''}">${b.name}${!b.unique && b.count > 1 ? ` ×${b.count}` : ''}</span>`
        )
        .join('');
    }

    // Phase timer pill
    this.timerPillEl.classList.toggle('is-extract', world.phase === 'extraction');
    this.timerPillEl.classList.toggle(
      'is-downed',
      world.phase === 'downed' || world.phase === 'fulton_launch'
    );

    if (world.phase === 'fulton_launch') {
      this.timerPhaseEl.textContent = '緊急射出中';
      this.timerClockEl.textContent = 'FULTON';
    } else if (world.phase === 'downed') {
      this.timerPhaseEl.textContent = '出血ダウン';
      this.timerClockEl.textContent = `${p.bleedoutTimer.toFixed(1)}s`;
    } else if (world.phase === 'extraction') {
      this.timerPhaseEl.textContent = `回収 (${world.extractionPoints.length}箇所)`;
      this.timerClockEl.textContent = this.formatClock(world.phaseTimerSec);
    } else {
      this.timerPhaseEl.textContent = world.isTimeFrozen() ? '時間停止' : '探索フェーズ';
      this.timerClockEl.textContent = this.formatClock(world.phaseTimerSec);
    }

    // Train passing roar stealth indicator
    const activeTrain = world.trains.activeEvent;
    this.trainBadgeEl.classList.toggle('is-visible', Boolean(activeTrain));
    if (activeTrain) {
      const stealth = world.trains.isStealthActive;
      this.trainBadgeEl.classList.toggle('is-stealth', stealth);
      const nextText = stealth
        ? 'TRAIN PASSING // 銃声減衰中 -50%'
        : `TRAIN PASSING // ${activeTrain.corridor.label}`;
      if (this.trainBadgeEl.textContent !== nextText) {
        this.trainBadgeEl.textContent = nextText;
      }
    }

    // Announcement banner
    if (world.announcement) {
      this.announcementEl.textContent = world.announcement.text;
      this.announcementEl.className = `hud-announcement is-visible tone-${world.announcement.tone}`;
    } else {
      this.announcementEl.className = 'hud-announcement';
    }

    // Dynamic SQUAD header + up to 4 real player slots (NO BOT slots)
    const room = world.coopClient?.getRoom() ?? null;
    if (room) {
      const connectedMembers = room.members
        .filter((m) => m.connected)
        .sort((a, b) => a.slotIndex - b.slotIndex);
      const aliveCount = connectedMembers.filter((m) => {
        if (m.id === world.localPlayerId) return !p.downed && !world.localExtracted && !world.localKia;
        const a = world.remoteAllies.get(m.id);
        return a ? !a.downed && a.aliveStatus === 'alive' : m.aliveStatus === 'alive';
      }).length;
      const metaText = `SQUAD ${connectedMembers.length}/4 // ROOM: ${room.roomCode}`;
      if (this.squadMetaEl.textContent !== metaText) {
        this.squadMetaEl.textContent = metaText;
      }
      const sqKey = connectedMembers
        .map((m) => {
          if (m.id === world.localPlayerId) {
            return `${m.label}:Y:${Math.ceil(p.hp)}:${world.localExtracted ? 'EX' : world.localKia ? 'KIA' : p.downed ? 'DN' : 'OK'}`;
          }
          const a = world.remoteAllies.get(m.id);
          const hpVal = Math.ceil(a?.hp ?? m.hp);
          const st = a?.aliveStatus ?? m.aliveStatus;
          return `${m.label}:A:${hpVal}:${st}`;
        })
        .join('|') + `|${aliveCount}`;
      if (sqKey !== this.lastSquadKey) {
        this.lastSquadKey = sqKey;
        this.squadBoxEl.innerHTML = connectedMembers
          .map((m) => {
            const css = SQUAD_SLOT_CSS[(m.slotIndex - 1) % SQUAD_SLOT_CSS.length];
            const isSelf = m.id === world.localPlayerId;
            const ally = isSelf ? null : world.remoteAllies.get(m.id);
            const hpVal = isSelf ? Math.ceil(p.hp) : Math.ceil(ally?.hp ?? m.hp);
            const status = isSelf
              ? world.localExtracted
                ? 'EXTRACTED'
                : world.localKia
                  ? 'KIA'
                  : p.downed
                    ? 'DOWNED'
                    : `${hpVal}HP`
              : ally?.aliveStatus === 'extracted'
                ? 'EXTRACTED'
                : ally?.aliveStatus === 'kia'
                  ? 'KIA'
                  : ally?.downed
                    ? 'SOS'
                    : `${hpVal}HP`;
            const statusCol =
              status === 'DOWNED' || status === 'SOS' || status === 'KIA'
                ? '#fca5a5'
                : status === 'EXTRACTED'
                  ? '#6ee7b7'
                  : '#e2e8f0';
            return `<div class="hud-squad-slot" style="border-left:2px solid ${css};display:flex;justify-content:space-between">
              <span style="color:${css};font-weight:700">${m.label}${isSelf ? ' (YOU)' : ''}</span>
              <span style="color:${statusCol}">${status}</span>
            </div>`;
          })
          .join('');
      }
    } else if (this.lastSquadKey !== 'solo') {
      this.lastSquadKey = 'solo';
      this.squadMetaEl.textContent = 'SOLO // NO BOT';
      this.squadBoxEl.innerHTML = '<div class="hud-squad-slot">SOLO 出撃（BOTなし）</div>';
    }

    // Revive progress ring (reviving ally or being revived)
    const revProg = world.revivingTargetId
      ? world.revivingProgress
      : p.downed && world.localReviveProgress > 0.01
        ? world.localReviveProgress
        : 0;
    const showRevive = revProg > 0.01 && !world.localExtracted && !world.localKia;
    this.reviveHudEl.classList.toggle('is-visible', showRevive);
    if (showRevive) {
      const pct = Math.round(revProg * 100);
      const circ = 175.93;
      this.reviveArcEl.setAttribute('stroke-dashoffset', String(circ * (1 - revProg)));
      this.revivePctEl.textContent = `${pct}%`;
      if (world.revivingTargetId) {
        const target = world.remoteAllies.get(world.revivingTargetId);
        this.reviveLabelEl.textContent = `${target?.label ?? '味方'} を蘇生中...`;
      } else {
        this.reviveLabelEl.textContent = '味方が蘇生中...';
      }
    }

    // Individual extraction progress bar (co-op)
    const showExt = world.isCoop() && world.extractHoldSec > 0.02 && !world.localExtracted && !world.localKia;
    this.extractHudEl.classList.toggle('is-visible', showExt);
    if (showExt) {
      this.extractLabelEl.textContent = `個別脱出中 ${world.extractHoldSec.toFixed(1)} / ${INDIVIDUAL_EXTRACT_HOLD_SEC.toFixed(1)}s`;
      this.extractFillEl.style.width = `${Math.min(100, (world.extractHoldSec / INDIVIDUAL_EXTRACT_HOLD_SEC) * 100)}%`;
    }

    // Spectate overlay bar (after individual extraction or bleedout while allies live)
    const showSpec = world.isSpectating();
    this.spectateBarEl.classList.toggle('is-visible', showSpec);
    if (showSpec && world.spectatingTargetId) {
      const specAlly = world.remoteAllies.get(world.spectatingTargetId);
      const prefix = world.localExtracted ? '脱出完了 · 観戦中:' : '離脱 · 観戦中:';
      this.spectateLabelEl.textContent = `${prefix} ${specAlly?.label ?? 'ALLY'}`;
    }

    // Downed CTA
    const showDowned = world.phase === 'downed' && !world.localKia && !world.localExtracted;
    this.downedCtaEl.classList.toggle('is-visible', showDowned);
    if (showDowned) {
      this.downedTimerEl.textContent = `DOWNED — 出血残り ${p.bleedoutTimer.toFixed(1)}s`;
      this.shockwaveBtnEl.style.display = world.buffs.hasShockwaveRevive() ? 'inline-flex' : 'none';
    }

    // Centered 5-second upgrade modal
    this.buffBar.update(world.buffs.getPendingChoices(), world.buffs.getSelectionTimer(), world.buffs);

    // Minimap
    this.minimap.update(world, time);
  }

  private formatClock(sec: number): string {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
}
