import { soundManager } from '../audio/SoundManager';
import type { InputManager } from '../core/InputManager';
import { viewportManager } from '../core/ViewportManager';
import type { RaidWorld } from '../game/RaidWorld';
import { MAGAZINE_SIZE, RELOAD_TIME_SEC } from '../shared/constants';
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
  private ammoEl: HTMLElement;
  private reloadTrackEl: HTMLElement;
  private reloadFillEl: HTMLElement;
  private zoneEl: HTMLElement;
  private buffBadgesEl: HTMLElement;
  private squadBoxEl: HTMLElement;
  private timerPillEl: HTMLElement;
  private timerPhaseEl: HTMLElement;
  private timerClockEl: HTMLElement;
  private announcementEl: HTMLElement;
  private subBadgeEl: HTMLElement;
  private bagBadgeEl: HTMLElement;
  private moveKnobEl: HTMLElement;
  private aimKnobEl: HTMLElement;
  private downedCtaEl: HTMLElement;
  private downedTimerEl: HTMLElement;
  private shockwaveBtnEl: HTMLButtonElement;

  constructor(
    private readonly getWorld: () => RaidWorld,
    input: InputManager
  ) {
    this.element = document.createElement('div');
    this.element.className = 'raid-hud-layer';

    this.element.innerHTML = `
      <!-- Top Left: HP, Squad toggle, Ammo, Reload, Buff Chips -->
      <div class="hud-top-left" data-ui-block="true">
        <div class="hud-panel">
          <div class="hud-row-between">
            <span class="hud-label">OPERATOR HP</span>
            <span class="hud-hp-num" id="hud-hp-num">100 / 100</span>
          </div>
          <div class="hud-hp-bar">
            <div class="hud-hp-fill" id="hud-hp-fill"></div>
          </div>
          <div class="hud-ammo-row">
            <span class="hud-label">MG FULL-AUTO</span>
            <span class="hud-ammo-num" id="hud-ammo-num">${MAGAZINE_SIZE}<span class="hud-ammo-inf">/ ∞</span></span>
          </div>
          <div class="hud-reload-track" id="hud-reload-track">
            <div class="hud-reload-fill" id="hud-reload-fill"></div>
          </div>
          <div class="hud-zone-line" id="hud-zone-line">靖国通り・一番街ゲート</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button id="btn-squad-toggle" data-interactive="true" type="button"
            style="font-size:9px;padding:3px 7px;border:1px solid rgba(148,163,184,.3);border-radius:2px;background:rgba(10,14,20,.78);color:#94a3b8">
            SQUAD枠表示
          </button>
          <span style="font-size:9px;color:rgba(148,163,184,.65)">ソロ出撃（味方Botなし）</span>
        </div>
        <div class="hud-squad-box" id="hud-squad-box">
          <div class="hud-squad-slot">ALLY 2: 空枠</div>
          <div class="hud-squad-slot">ALLY 3: 空枠</div>
        </div>
        <div class="hud-buff-badges" id="hud-buff-badges"></div>
      </div>

      <!-- Top Center: Timer + DEV + Fullscreen + Announcement -->
      <div class="hud-top-center">
        <div class="hud-timer-row">
          <div class="hud-timer-pill" id="hud-timer-pill">
            <span class="hud-timer-phase" id="hud-timer-phase">探索フェーズ</span>
            <span class="hud-timer-clock" id="hud-timer-clock">03:00</span>
          </div>
          <div id="hud-dev-slot"></div>
          <button id="btn-raid-fullscreen" class="fullscreen-toggle-btn" data-interactive="true" data-ui-block="true" type="button" title="全画面表示切替">
            ⛶
          </button>
        </div>
        <div class="hud-announcement" id="hud-announcement"></div>
      </div>

      <!-- Downed CTA -->
      <div class="downed-overlay-cta" id="downed-cta" data-interactive="true" data-ui-block="true">
        <div class="downed-title" id="downed-timer-label">DOWNED — 出血残り 10.0s</div>
        <button id="btn-shockwave-revive" class="tactical-btn tactical-btn--extract" type="button"
          style="display:none;padding:8px 18px;font-size:12px">
          衝撃波で自己復帰（1回）
        </button>
      </div>

      <!-- Bottom Left: Virtual Move Stick -->
      <div class="stick-zone stick-zone--move" id="stick-move" data-interactive="true" data-ui-block="true">
        <div class="stick-knob" id="stick-move-knob"></div>
        <span class="stick-caption">MOVE / WASD</span>
      </div>

      <!-- Bottom Right: Spaced Action Buttons (SUB / RELOAD / BAG) -->
      <div class="hud-action-cluster" data-ui-block="true">
        <button id="btn-hud-sub" class="hud-circle-btn hud-circle-btn--sub" data-interactive="true" type="button">
          <span style="font-size:12px">GL</span>
          <span style="font-size:9px;opacity:.85">SUB</span>
          <span class="hud-btn-badge" id="hud-sub-badge">3</span>
        </button>
        <button id="btn-hud-reload" class="hud-circle-btn" data-interactive="true" type="button">
          <span style="font-size:13px">↻</span>
          <span style="font-size:9px">RLD</span>
        </button>
        <button id="btn-hud-bag" class="hud-circle-btn hud-circle-btn--bag" data-interactive="true" type="button">
          <span style="font-size:12px">BAG</span>
          <span style="font-size:9px;opacity:.85">20+2</span>
          <span class="hud-btn-badge hud-btn-badge--blue" id="hud-bag-badge">0</span>
        </button>
      </div>

      <!-- Bottom Right: Virtual Aim & Full-Auto Fire Stick -->
      <div class="stick-zone stick-zone--aim" id="stick-aim" data-interactive="true" data-ui-block="true">
        <div class="stick-knob" id="stick-aim-knob"></div>
        <span class="stick-caption">AIM & FIRE</span>
      </div>
    `;

    // Query HUD elements
    this.hpNumEl = this.element.querySelector('#hud-hp-num') as HTMLElement;
    this.hpFillEl = this.element.querySelector('#hud-hp-fill') as HTMLElement;
    this.ammoEl = this.element.querySelector('#hud-ammo-num') as HTMLElement;
    this.reloadTrackEl = this.element.querySelector('#hud-reload-track') as HTMLElement;
    this.reloadFillEl = this.element.querySelector('#hud-reload-fill') as HTMLElement;
    this.zoneEl = this.element.querySelector('#hud-zone-line') as HTMLElement;
    this.buffBadgesEl = this.element.querySelector('#hud-buff-badges') as HTMLElement;
    this.squadBoxEl = this.element.querySelector('#hud-squad-box') as HTMLElement;
    this.timerPillEl = this.element.querySelector('#hud-timer-pill') as HTMLElement;
    this.timerPhaseEl = this.element.querySelector('#hud-timer-phase') as HTMLElement;
    this.timerClockEl = this.element.querySelector('#hud-timer-clock') as HTMLElement;
    this.announcementEl = this.element.querySelector('#hud-announcement') as HTMLElement;
    this.subBadgeEl = this.element.querySelector('#hud-sub-badge') as HTMLElement;
    this.bagBadgeEl = this.element.querySelector('#hud-bag-badge') as HTMLElement;
    this.moveKnobEl = this.element.querySelector('#stick-move-knob') as HTMLElement;
    this.aimKnobEl = this.element.querySelector('#stick-aim-knob') as HTMLElement;
    this.downedCtaEl = this.element.querySelector('#downed-cta') as HTMLElement;
    this.downedTimerEl = this.element.querySelector('#downed-timer-label') as HTMLElement;
    this.shockwaveBtnEl = this.element.querySelector('#btn-shockwave-revive') as HTMLButtonElement;

    // Compose child UI components
    this.minimap = new MinimapView((type) => this.getWorld().sendRadioPing(type));
    this.element.appendChild(this.minimap.element);

    this.devPanel = new DevPanel({
      skipToExtraction: () => this.getWorld().devSkipToExtraction(),
      forceBuff: () => this.getWorld().devForceBuffOffer(),
      spawnHighTierCrate: () => this.getWorld().devSpawnHighTierCrate(),
      forceDown: () => this.getWorld().devForceDown(),
    });
    this.element.querySelector('#hud-dev-slot')?.appendChild(this.devPanel.element);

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

    // Bind sticks & action buttons
    input.bindMoveStickZone(this.element.querySelector('#stick-move') as HTMLElement);
    input.bindAimStickZone(this.element.querySelector('#stick-aim') as HTMLElement);

    this.element.querySelector('#btn-hud-sub')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundManager.unlock();
      input.queueSubWeapon();
    });

    this.element.querySelector('#btn-hud-reload')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundManager.unlock();
      input.queueReload();
    });

    this.element.querySelector('#btn-hud-bag')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      soundManager.unlock();
      soundManager.playUiClick();
      this.bagModal.toggle();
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

  updateStickVisuals(moveDx: number, moveDy: number, aimDx: number, aimDy: number): void {
    this.moveKnobEl.style.transform = `translate(${moveDx}px, ${moveDy}px)`;
    this.aimKnobEl.style.transform = `translate(${aimDx}px, ${aimDy}px)`;
  }

  update(world: RaidWorld, time: number): void {
    const p = world.player.state;

    // HP
    const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    this.hpNumEl.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    this.hpFillEl.style.width = `${hpPct}%`;
    this.hpFillEl.classList.toggle('is-low', hpPct <= 35);

    // Ammo & Reload
    this.ammoEl.innerHTML = p.reloading
      ? `<span style="font-size:13px;color:#fbbf24">RELOAD...</span>`
      : `${p.ammo}<span class="hud-ammo-inf">/ ∞</span>`;
    this.reloadTrackEl.classList.toggle('is-active', p.reloading);
    if (p.reloading) {
      const pct = Math.max(0, Math.min(100, (1 - p.reloadTimer / RELOAD_TIME_SEC) * 100));
      this.reloadFillEl.style.width = `${pct}%`;
    }

    this.zoneEl.textContent = world.getCurrentZoneName();
    this.subBadgeEl.textContent = String(p.subAmmo);
    this.bagBadgeEl.textContent = String(world.loot.getAllUnidentifiedCount());

    // Active buff chips
    const badges = world.buffs.getActiveBadges();
    this.buffBadgesEl.innerHTML = badges
      .map(
        (b) =>
          `<span class="hud-buff-chip ${b.rare ? 'is-rare' : ''}">${b.name}${b.count > 1 ? ` ×${b.count}` : ''}</span>`
      )
      .join('');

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
      this.timerPhaseEl.textContent = '回収カウント';
      this.timerClockEl.textContent = this.formatClock(world.phaseTimerSec);
    } else {
      this.timerPhaseEl.textContent = '探索フェーズ';
      this.timerClockEl.textContent = this.formatClock(world.phaseTimerSec);
    }

    // Announcement banner
    if (world.announcement) {
      this.announcementEl.textContent = world.announcement.text;
      this.announcementEl.className = `hud-announcement is-visible tone-${world.announcement.tone}`;
    } else {
      this.announcementEl.className = 'hud-announcement';
    }

    // Downed CTA
    const showDowned = world.phase === 'downed';
    this.downedCtaEl.classList.toggle('is-visible', showDowned);
    if (showDowned) {
      this.downedTimerEl.textContent = `DOWNED — 出血残り ${p.bleedoutTimer.toFixed(1)}s`;
      this.shockwaveBtnEl.style.display = world.buffs.hasShockwaveRevive() ? 'inline-flex' : 'none';
    }

    // 3-choice centered 5-second upgrade modal
    if (world.isTimeFrozen()) {
      this.timerPhaseEl.textContent = '時間停止';
    }
    this.buffBar.update(world.buffs.getPendingChoices(), world.buffs.getSelectionTimer());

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
