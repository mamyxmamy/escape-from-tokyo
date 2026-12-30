import { soundManager } from '../audio/SoundManager';
import { profileStore } from '../core/ProfileStore';
import { viewportManager } from '../core/ViewportManager';
import {
  BASE_LIGHT_RANGE,
  BULLET_DAMAGE,
  BULLET_RANGE,
  BULLET_SPEED,
  CATEGORY_LABELS,
  FIRE_INTERVAL_SEC,
  GRENADE_DAMAGE,
  MAGAZINE_SIZE,
  RELOAD_TIME_SEC,
  TIER_META,
} from '../shared/constants';
import {
  DISMANTLE_SCRAP_BY_TIER,
  FACILITY_DEFS,
  SHOP_PART_OFFERS,
  TASK_DEFS,
  VEST_CATALOG,
  WEAPON_MOD_SLOTS,
  countClaimableTasks,
  getModEffectSummary,
  getShopTemplate,
  isWeaponModCategory,
} from '../shared/gunsmith';
import {
  formatAffix,
  getExpectedAffixRangeText,
  getQualityColor,
  getQualityLabel,
  getQualityRank,
  getRerollScrapCost,
} from '../shared/partAffixes';
import type {
  AppraisedItem,
  FacilityId,
  ItemTier,
  LootCategory,
  VestId,
  WeaponModSlot,
} from '../shared/types';
import { BaseAtmosphere } from '../ui/BaseAtmosphere';
import {
  UI_ICONS,
  renderCategoryIconSvg,
  renderFacilityIconSvg,
  renderVestSvg,
  renderWeaponSchematicSvg,
} from '../ui/BaseIcons';

type BaseTab = 'home' | 'gunsmith' | 'stash' | 'traders' | 'workshop';

const TAB_ORDER: BaseTab[] = ['home', 'gunsmith', 'stash', 'traders', 'workshop'];

const SLOT_CODES: Record<WeaponModSlot, string> = {
  muzzle: '01 MZL',
  sight: '02 OPT',
  magazine: '03 MAG',
  light: '04 TAC',
  subweapon: '05 UBL',
};

const CAT_SHORT: Record<'all' | LootCategory, string> = {
  all: 'ALL',
  muzzle: 'MZL',
  sight: 'OPT',
  magazine: 'MAG',
  light: 'TAC',
  subweapon: 'UBL',
  blueprint: 'DATA',
};

export class BaseScene {
  readonly element: HTMLDivElement;
  private activeTab: BaseTab = 'home';
  private selectedSlot: WeaponModSlot = 'muzzle';
  private stashFilter: 'all' | LootCategory = 'all';
  private selectedStashUid: string | null = null;

  private atmosphere: BaseAtmosphere;
  private bgImg: HTMLImageElement;
  private scrimEl: HTMLDivElement;
  private topbarEl: HTMLElement;
  private mainEl: HTMLElement;
  private footerEl: HTMLElement;
  private toastEl: HTMLDivElement;
  private toastTimer = 0;
  private boundKeyDown: (e: KeyboardEvent) => void;

  constructor(
    private readonly onDeployToMap: () => void,
    private readonly onBackToTitle: () => void
  ) {
    this.element = document.createElement('div');
    this.element.className = 'scene-layer base-scene';

    this.bgImg = document.createElement('img');
    this.bgImg.className = 'base-bg-image';
    this.bgImg.alt = '雑居ビル屋上・電波塔アジト';
    this.bgImg.onload = () => {
      if (this.bgImg.naturalWidth > 0) {
        this.bgImg.classList.add('is-loaded');
      }
    };
    this.bgImg.src = './assets/base_rooftop.webp';
    this.element.appendChild(this.bgImg);

    this.atmosphere = new BaseAtmosphere(this.bgImg);
    this.element.appendChild(this.atmosphere.element);

    this.scrimEl = document.createElement('div');
    this.scrimEl.className = 'base-bg-scrim';
    this.element.appendChild(this.scrimEl);

    this.topbarEl = document.createElement('header');
    this.topbarEl.className = 'base-topbar';
    this.element.appendChild(this.topbarEl);

    this.mainEl = document.createElement('main');
    this.mainEl.className = 'base-main';
    this.element.appendChild(this.mainEl);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'base-toast';
    this.element.appendChild(this.toastEl);

    this.footerEl = document.createElement('footer');
    this.footerEl.className = 'base-footer';
    this.element.appendChild(this.footerEl);

    this.boundKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyQ' || e.code === 'KeyE') {
        const idx = TAB_ORDER.indexOf(this.activeTab);
        const dir = e.code === 'KeyE' ? 1 : -1;
        const next = TAB_ORDER[(idx + dir + TAB_ORDER.length) % TAB_ORDER.length];
        this.switchTab(next);
      }
    };
    window.addEventListener('keydown', this.boundKeyDown);

    this.renderAll();
  }

  private showToast(msg: string, isError = false): void {
    this.toastEl.textContent = msg;
    this.toastEl.className = `base-toast is-visible ${isError ? 'is-error' : ''}`;
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
    }, 2400);
  }

  private switchTab(tab: BaseTab): void {
    soundManager.playUiClick();
    this.activeTab = tab;
    this.renderAll();
  }

  private getEquippedTierMap(): Record<WeaponModSlot, ItemTier | null> {
    const map = {} as Record<WeaponModSlot, ItemTier | null>;
    for (const slot of WEAPON_MOD_SLOTS) {
      map[slot] = profileStore.getEquippedItem(slot)?.tier ?? null;
    }
    return map;
  }

  private renderAll(): void {
    this.scrimEl.classList.toggle('is-heavy', this.activeTab !== 'home');
    this.renderTopbar();
    this.renderMain();
    this.renderFooter();
  }

  private renderTopbar(): void {
    const p = profileStore.getProfile();
    const maxStash = profileStore.getMaxStash();
    const vest = VEST_CATALOG[p.equippedVest];
    const hasVest = p.equippedVest !== 'none';
    const claimable = countClaimableTasks(p);

    this.topbarEl.innerHTML = `
      <div class="base-topbar-left">
        <button id="btn-base-back-title" class="ar-back-btn" type="button">
          ${UI_ICONS.chevronLeft}<span>TITLE</span>
        </button>
        <div class="ar-brand-stripes" aria-hidden="true">
          <span class="s1"></span><span class="s2"></span><span class="s3"></span>
        </div>
        <div class="base-title-group">
          <h2>OUTPOST // SHINJUKU-04</h2>
          <div class="base-sub">屋上電波塔アジト</div>
        </div>
      </div>

      <nav class="base-nav-tabs" aria-label="拠点メニュー">
        <button id="dock-tab-home" class="ar-nav-tab ${this.activeTab === 'home' ? 'is-active' : ''}" type="button">
          <span class="ar-nav-en">PLAY</span>
          <span class="ar-nav-jp">出撃準備</span>
        </button>
        <button id="dock-tab-gunsmith" class="ar-nav-tab ${this.activeTab === 'gunsmith' ? 'is-active' : ''}" type="button">
          <span class="ar-nav-en">GUNSMITH</span>
          <span class="ar-nav-jp">銃器改造</span>
        </button>
        <button id="dock-tab-stash" class="ar-nav-tab ${this.activeTab === 'stash' ? 'is-active' : ''}" type="button">
          <span class="ar-nav-en">STASH</span>
          <span class="ar-nav-jp">倉庫管理</span>
        </button>
        <button id="dock-tab-traders" class="ar-nav-tab ${this.activeTab === 'traders' ? 'is-active' : ''}" type="button">
          <span class="ar-nav-en">TRADERS</span>
          <span class="ar-nav-jp">闇市・契約</span>
          ${claimable > 0 ? `<span class="ar-nav-badge">${claimable}</span>` : ''}
        </button>
        <button id="dock-tab-tasks" class="ar-nav-tab ${this.activeTab === 'workshop' ? 'is-active' : ''}" type="button">
          <span class="ar-nav-en">WORKSHOP</span>
          <span class="ar-nav-jp">設備強化</span>
        </button>
      </nav>

      <div class="base-resource-strip">
        <span class="ar-telem-cell ar-telem-cell--yen">¥${p.yen.toLocaleString()}</span>
        <span class="ar-telem-cell ar-telem-cell--scrap">${UI_ICONS.scrap}<span>${p.scrap}</span></span>
        <span class="ar-telem-cell">${UI_ICONS.box}<span>${p.stash.length}/${maxStash}</span></span>
        <button id="btn-base-vest-pill" class="ar-telem-cell ar-telem-cell--rig ${hasVest ? 'is-ok' : 'is-missing'}" type="button" title="フルトン安全ベスト状態（タップで交換・購入）">
          ${hasVest ? UI_ICONS.safeLock : UI_ICONS.warning}
          <span>${hasVest ? `安全ベスト ${vest.pocketSlots}枠` : '未装着 0枠'}</span>
        </button>
        <button id="btn-base-fullscreen" class="ar-fs-btn" type="button" title="全画面表示切替">
          ${UI_ICONS.fullscreen}
        </button>
      </div>
    `;

    this.topbarEl.querySelector('#btn-base-back-title')?.addEventListener('click', () => {
      soundManager.playUiClick();
      this.onBackToTitle();
    });
    this.topbarEl.querySelector('#dock-tab-home')?.addEventListener('click', () => this.switchTab('home'));
    this.topbarEl
      .querySelector('#dock-tab-gunsmith')
      ?.addEventListener('click', () => this.switchTab('gunsmith'));
    this.topbarEl.querySelector('#dock-tab-stash')?.addEventListener('click', () => this.switchTab('stash'));
    this.topbarEl
      .querySelector('#dock-tab-traders')
      ?.addEventListener('click', () => this.switchTab('traders'));
    this.topbarEl
      .querySelector('#dock-tab-tasks')
      ?.addEventListener('click', () => this.switchTab('workshop'));
    this.topbarEl.querySelector('#btn-base-vest-pill')?.addEventListener('click', () => {
      this.switchTab('traders');
    });
    this.topbarEl.querySelector('#btn-base-fullscreen')?.addEventListener('click', () => {
      soundManager.unlock();
      viewportManager.toggleFullscreen();
    });
  }

  private renderFooter(): void {
    const p = profileStore.getProfile();
    const st = profileStore.getComputedStats();
    const sellPct = Math.round((st.sellBonusMultiplier - 1) * 100);
    this.footerEl.innerHTML = `
      <div class="base-footer-left">
        <span><span class="ar-footer-key">Q</span> <span class="ar-footer-key">E</span> TAB SWITCH</span>
        <span>ANTENNA Lv.${p.facilities.antenna} / BENCH Lv.${p.facilities.workbench} / SELL +${sellPct}%</span>
      </div>
      <div class="base-footer-right">
        <span class="ar-footer-stat">RAIDS<strong>${p.stats.raidsPlayed}</strong></span>
        <span class="ar-footer-stat">EXTRACTED<strong>${p.stats.extractions}</strong></span>
        <span class="ar-footer-stat">KILLS<strong>${p.stats.totalKills}</strong></span>
        <span class="ar-footer-stat">CRATES<strong>${p.stats.cratesBroken}</strong></span>
        <button id="btn-base-deploy" class="ar-quick-deploy" type="button">GO TOPSIDE »</button>
      </div>
    `;

    this.footerEl.querySelector('#btn-base-deploy')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      viewportManager.tryRequestFullscreen();
      this.onDeployToMap();
    });
  }

  private renderMain(): void {
    if (this.activeTab === 'home') this.renderHomeTab();
    else if (this.activeTab === 'gunsmith') this.renderGunsmithTab();
    else if (this.activeTab === 'stash') this.renderStashTab();
    else if (this.activeTab === 'traders') this.renderTradersTab();
    else this.renderWorkshopTab();
  }

  // =========================================================================
  // TAB 1: PLAY / 出撃準備 (Diegetic open-center rooftop hub)
  // =========================================================================
  private renderHomeTab(): void {
    const p = profileStore.getProfile();
    const st = profileStore.getComputedStats();
    const tierMap = this.getEquippedTierMap();
    const equippedCount = WEAPON_MOD_SLOTS.filter((s) => tierMap[s]).length;
    const vest = VEST_CATALOG[p.equippedVest];
    const hasVest = p.equippedVest !== 'none';
    const claimable = countClaimableTasks(p);

    const slotChips = WEAPON_MOD_SLOTS.map((slot) => {
      const tier = tierMap[slot];
      const topBorder = tier ? TIER_META[tier].css : 'rgba(242,237,228,0.2)';
      const stateText = tier ? TIER_META[tier].shortLabel : 'STD';
      return `
        <button class="play-slot-chip" data-open-slot="${slot}" style="border-top-color:${topBorder}" type="button">
          <span class="code">${SLOT_CODES[slot].split(' ')[1]}</span>
          <span class="state" style="color:${tier ? TIER_META[tier].css : 'var(--ar-ink-muted)'}">${stateText}</span>
        </button>
      `;
    }).join('');

    const pocketBoxes = hasVest
      ? Array.from(
          { length: vest.pocketSlots },
          () => `<span class="pocket-cell ${p.equippedVest === 'fulton_3' ? 'is-heavy' : ''}"></span>`
        ).join('') + `<span class="pocket-label">SAFE ${vest.pocketSlots}</span>`
      : `<span class="pocket-cell is-none"></span><span class="pocket-label" style="color:#ff9c99">NO PROTECTION</span>`;

    this.mainEl.innerHTML = `
      <div class="play-layout">
        <div class="play-left-col">
          <section class="ar-panel">
            <div class="ar-panel-head">
              <span class="ar-panel-kicker">PRIMARY // TYPE-89C MG</span>
              <span class="ar-panel-meta">MOD ${equippedCount}/5</span>
            </div>
            <div class="play-weapon-body">
              <div class="play-cad-wrap">${renderWeaponSchematicSvg(tierMap, null)}</div>
              <div class="play-slot-strip">${slotChips}</div>
              <div class="play-stat-row">
                <div class="play-stat-cell"><span class="k">DMG</span><span class="v">${st.damage}</span></div>
                <div class="play-stat-cell"><span class="k">MAG</span><span class="v">${st.magazineSize}</span></div>
                <div class="play-stat-cell"><span class="k">RLD</span><span class="v">${st.reloadTimeSec}s</span></div>
                <div class="play-stat-cell"><span class="k">SUB</span><span class="v">${st.initialSubAmmo}</span></div>
              </div>
            </div>
          </section>

          <section class="ar-panel play-rig-panel ${hasVest ? '' : 'is-missing'}">
            <div class="ar-panel-head">
              <span class="ar-panel-kicker">EXTRACTION RIG // 安全ベスト</span>
              <span class="ar-panel-meta" style="color:${hasVest ? 'var(--ar-teal)' : '#ff9c99'}">
                ${hasVest ? 'EQUIPPED' : 'UNARMORED'}
              </span>
            </div>
            <div class="play-rig-body">
              ${renderVestSvg(p.equippedVest)}
              <div class="play-rig-info">
                <div class="play-rig-name">${hasVest ? vest.name : 'フルトンベスト未装着'}</div>
                <div class="play-rig-sub">
                  ${hasVest ? '死亡時、保護枠内の未鑑定品のみ緊急射出で生還' : '死亡時、通常バッグと装着パーツはすべてロスト'}
                </div>
                <div class="pocket-cells">${pocketBoxes}</div>
              </div>
              <button id="btn-play-rig-action" class="ar-btn ${hasVest ? 'ar-btn--ghost' : 'ar-btn--vermilion'}" type="button">
                ${hasVest ? 'CHANGE' : 'BUY RIG'}
              </button>
            </div>
          </section>
        </div>

        <div class="play-right-col">
          ${
            !hasVest
              ? `<button id="btn-play-hazard" class="play-alert-strip" type="button">
                   <span style="color:var(--ar-crimson);flex-shrink:0;margin-top:2px">${UI_ICONS.warning}</span>
                   <span><strong>フルトンベスト未装着</strong>：出撃前に「闇市・契約（TRADERS）」で再購入することを推奨します。タップで開く →</span>
                 </button>`
              : ''
          }
          ${
            claimable > 0
              ? `<button id="btn-play-claim" class="play-contract-strip" type="button">
                   <div>
                     <div style="font-family:var(--font-mono);font-size:10px;color:var(--ar-teal);letter-spacing:.1em">CONTRACT COMPLETE</div>
                     <div style="font-size:12px;font-weight:700;margin-top:1px">受取可能な契約報酬が ${claimable}件 あります</div>
                   </div>
                   ${UI_ICONS.chevronRight}
                 </button>`
              : ''
          }
          <section class="ar-panel">
            <div class="ar-panel-head">
              <span class="ar-panel-kicker">ACTIVE SECTORS</span>
              <span class="ar-panel-meta">7 ZONES OPEN</span>
            </div>
            <div class="play-sector-body">
              <div class="play-sector-name" style="font-size:13px">新宿・渋谷・東京・銀座・吉祥寺・調布・八王子</div>
              <div class="play-sector-meta">
                <span>THREAT: TIER II–III</span>
                <span>LIGHT: ${st.lightRange}m</span>
              </div>
            </div>
          </section>

          <button id="btn-home-deploy" class="ar-deploy-cta" type="button">
            <span class="ar-deploy-text">
              <span class="ar-deploy-en">SELECT DROP ZONE</span>
              <span class="ar-deploy-jp">東京戦術マップを開いて出撃</span>
            </span>
            <span class="ar-deploy-arrow">»</span>
          </button>
        </div>
      </div>
    `;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-open-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedSlot = btn.dataset.openSlot as WeaponModSlot;
        this.switchTab('gunsmith');
      });
    });
    this.mainEl.querySelector('#btn-play-rig-action')?.addEventListener('click', () => {
      this.switchTab('traders');
    });
    this.mainEl.querySelector('#btn-play-hazard')?.addEventListener('click', () => {
      this.switchTab('traders');
    });
    this.mainEl.querySelector('#btn-play-claim')?.addEventListener('click', () => {
      this.switchTab('traders');
    });
    this.mainEl.querySelector('#btn-home-deploy')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      viewportManager.tryRequestFullscreen();
      this.onDeployToMap();
    });
  }

  // =========================================================================
  // TAB 2: GUNSMITH / 銃器改造 (CAD schematic + 5 spatial nodes + bars)
  // =========================================================================
  private renderGunsmithTab(): void {
    const p = profileStore.getProfile();
    const st = profileStore.getComputedStats();
    const tierMap = this.getEquippedTierMap();
    const vest = VEST_CATALOG[p.equippedVest];
    const hasVest = p.equippedVest !== 'none';
    const compatible = p.stash.filter((i) => i.category === this.selectedSlot);

    const slotNodes = WEAPON_MOD_SLOTS.map((slot) => {
      const item = profileStore.getEquippedItem(slot);
      const isSelected = slot === this.selectedSlot;
      const topColor = isSelected
        ? 'var(--ar-vermilion)'
        : item
          ? TIER_META[item.tier].css
          : 'rgba(242,237,228,0.2)';
      return `
        <button class="gunsmith-node ${isSelected ? 'is-selected' : ''}" data-slot="${slot}" style="border-top-color:${topColor}" type="button">
          <span class="gunsmith-node-code">${SLOT_CODES[slot]}</span>
          <span class="gunsmith-node-name">${CATEGORY_LABELS[slot]}</span>
          <span class="gunsmith-node-item" style="color:${item ? TIER_META[item.tier].css : 'var(--ar-ink-muted)'}">
            ${item ? item.name : 'STD / 未装着'}
          </span>
        </button>
      `;
    }).join('');

    const meter = (label: string, base: number, current: number, max: number, unit = '', invertGood = false) => {
      const basePct = Math.min(100, (base / max) * 100);
      const curPct = Math.min(100, (current / max) * 100);
      const diff = Number((current - base).toFixed(2));
      const improved = invertGood ? diff < -0.001 : diff > 0.001;
      const diffText = improved
        ? invertGood
          ? `${diff}${unit}`
          : `+${diff}${unit}`
        : '';
      const barStart = Math.min(basePct, curPct);
      const barWidth = Math.abs(curPct - basePct);
      return `
        <div class="bal-row">
          <div class="bal-head">
            <span class="bal-lbl">${label}</span>
            <span class="bal-val">${current}${unit}${diffText ? `<span class="delta">${diffText}</span>` : ''}</span>
          </div>
          <div class="bal-track">
            <div class="bal-fill-base" style="width:${basePct}%"></div>
            ${improved ? `<div class="bal-fill-bonus" style="left:${barStart}%;width:${Math.max(2, barWidth)}%"></div>` : ''}
          </div>
        </div>
      `;
    };

    const partsHtml =
      compatible.length === 0
        ? `<div class="ar-empty-box">
             倉庫内に「${CATEGORY_LABELS[this.selectedSlot]}」対応パーツがありません。<br />
             出撃して回収するか、「闇市・契約」で購入してください。
           </div>`
        : compatible
            .map((item) => {
              const meta = TIER_META[item.tier];
              const equipped = p.equippedMods[this.selectedSlot] === item.uid;
              const qRank = getQualityRank(item.rollQuality);
              const qCol = getQualityColor(item.rollQuality);
              const rerollCost = getRerollScrapCost(item.tier, item.rerollCount ?? 0);
              const canReroll = p.scrap >= rerollCost;
              const affixChips =
                item.affixes && item.affixes.length > 0
                  ? `<div class="ar-affix-row">
                       <span class="ar-qlt-tag" style="border-color:${qCol};color:${qCol}">Q${item.rollQuality ?? 0}% ${qRank}</span>
                       ${item.affixes
                         .map(
                           (af) =>
                             `<span class="ar-affix-chip is-${af.grade}">${formatAffix(af)}</span>`
                         )
                         .join('')}
                     </div>`
                  : '';
              return `
                <div class="ar-part-row" style="border-left-color:${meta.css}">
                  <div class="ar-part-icon" style="color:${meta.css}">${renderCategoryIconSvg(item.category)}</div>
                  <div class="ar-part-meta">
                    <div class="ar-part-title">
                      <span style="color:${meta.css};font-family:var(--font-mono);font-size:10px">[${meta.shortLabel}]</span>
                      <span>${item.name}</span>
                      ${equipped ? '<span class="ar-tag-eqp">EQP</span>' : ''}
                    </div>
                    <div class="ar-part-stat">${getModEffectSummary(item.category, item.tier)}</div>
                    ${affixChips}
                  </div>
                  <div class="ar-part-actions">
                    ${
                      equipped
                        ? `<button class="ar-btn ar-btn--ghost" data-unequip="${this.selectedSlot}" type="button">REMOVE</button>`
                        : `<button class="ar-btn ar-btn--teal" data-equip="${item.uid}" type="button">EQUIP</button>`
                    }
                    <button class="ar-btn ar-btn--reroll" data-reroll="${item.uid}" type="button" ${canReroll ? '' : 'disabled'} title="SCRAPを消費してランダム特性を再抽選">
                      ↻ ${rerollCost}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('');

    this.mainEl.innerHTML = `
      <div class="gunsmith-grid">
        <section class="ar-panel">
          <div class="ar-panel-head">
            <span class="ar-panel-kicker">GUNSMITH // TYPE-89C 改造台</span>
            <button id="btn-gunsmith-vest" class="gunsmith-rig-pill ${hasVest ? 'is-ok' : 'is-missing'}" type="button">
              ${hasVest ? UI_ICONS.safeLock : UI_ICONS.warning}
              <span>${hasVest ? `安全ベスト着用 [${vest.pocketSlots}枠]` : '安全ベスト未装着 → 購入'}</span>
            </button>
          </div>
          <div class="gunsmith-stage">
            <div class="gunsmith-cad-box">${renderWeaponSchematicSvg(tierMap, this.selectedSlot)}</div>
            <div class="gunsmith-slot-row">${slotNodes}</div>
            <div class="ballistics-grid">
              ${meter('DAMAGE / 威力', BULLET_DAMAGE, st.damage, 60)}
              ${meter('MAGAZINE / 装弾', MAGAZINE_SIZE, st.magazineSize, 180)}
              ${meter('VELOCITY / 弾速', BULLET_SPEED, st.bulletSpeed, 1500)}
              ${meter('RANGE / 射程', BULLET_RANGE, st.bulletRange, 1300)}
              ${meter('RELOAD / 再装填', RELOAD_TIME_SEC, st.reloadTimeSec, 2.0, 's', true)}
              ${meter('LIGHT / 照射距離', BASE_LIGHT_RANGE, st.lightRange, 1100)}
              ${meter('ROF / 連射', Math.round(1 / FIRE_INTERVAL_SEC), Math.round(1 / st.fireIntervalSec), 18, '/s')}
              ${meter('40MM / グレ威力', GRENADE_DAMAGE, st.grenadeDamage, 360)}
            </div>
          </div>
        </section>

        <section class="ar-panel">
          <div class="ar-panel-head">
            <span class="ar-panel-kicker">${SLOT_CODES[this.selectedSlot]} // ${CATEGORY_LABELS[this.selectedSlot]} (${compatible.length})</span>
            <button id="btn-gunsmith-to-shop" class="ar-btn ar-btn--ochre" style="padding:4px 9px;font-size:10px" type="button">SHOP »</button>
          </div>
          <div class="ar-scroll">${partsHtml}</div>
        </section>
      </div>
    `;

    this.mainEl.querySelector('#btn-gunsmith-vest')?.addEventListener('click', () => {
      this.switchTab('traders');
    });
    this.mainEl.querySelector('#btn-gunsmith-to-shop')?.addEventListener('click', () => {
      this.switchTab('traders');
    });
    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        this.selectedSlot = btn.dataset.slot as WeaponModSlot;
        this.renderMain();
      });
    });
    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const ok = profileStore.equipMod(btn.dataset.equip ?? '');
        if (ok) this.showToast('パーツを装着しました（次レイドで反映）');
        this.renderAll();
      });
    });
    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-unequip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        profileStore.unequipSlot(btn.dataset.unequip as WeaponModSlot);
        this.showToast('パーツを取り外しました');
        this.renderAll();
      });
    });
    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-reroll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = profileStore.recalibrateMod(btn.dataset.reroll ?? '');
        if (res.ok && res.item) {
          soundManager.playAppraisalReveal(
            (res.item.rollQuality ?? 0) >= 90 ? 'gold' : (res.item.rollQuality ?? 0) >= 72 ? 'blue' : 'green'
          );
          const rank = getQualityRank(res.item.rollQuality);
          this.showToast(
            `再調整完了：QLT ${res.item.rollQuality ?? 0}% [${rank}/${getQualityLabel(res.item.rollQuality)}] (-${res.cost} SCRAP)`
          );
        } else {
          this.showToast(res.reason ?? '再調整できません', true);
        }
        this.renderAll();
      });
    });
  }

  // =========================================================================
  // TAB 3: STASH / 倉庫管理 (6-col spatial inventory grid + Hardware Inspector)
  // =========================================================================
  private renderStashTab(): void {
    const p = profileStore.getProfile();
    const maxStash = profileStore.getMaxStash();

    const filtered =
      this.stashFilter === 'all'
        ? p.stash
        : p.stash.filter((item) => item.category === this.stashFilter);

    if (!filtered.some((i) => i.uid === this.selectedStashUid)) {
      this.selectedStashUid = filtered[0]?.uid ?? null;
    }
    const inspected: AppraisedItem | null =
      filtered.find((i) => i.uid === this.selectedStashUid) ?? null;

    const filterOrder: ('all' | LootCategory)[] = [
      'all',
      'muzzle',
      'sight',
      'magazine',
      'light',
      'subweapon',
      'blueprint',
    ];
    const filterButtons = filterOrder
      .map(
        (cat) =>
          `<button class="ar-filter-btn ${this.stashFilter === cat ? 'is-active' : ''}" data-filter="${cat}" type="button">${CAT_SHORT[cat]}</button>`
      )
      .join('');

    const totalSlots = this.stashFilter === 'all' ? maxStash : Math.max(12, Math.ceil(filtered.length / 6) * 6);
    const gridCells = Array.from({ length: totalSlots }, (_, idx) => {
      const item = filtered[idx];
      if (!item) {
        return `<div class="stash-cell is-empty" aria-hidden="true"></div>`;
      }
      const meta = TIER_META[item.tier];
      const equipped = profileStore.isEquipped(item.uid);
      const selected = item.uid === this.selectedStashUid;
      const hasAffixes = Array.isArray(item.affixes) && item.affixes.length > 0;
      const qRank = getQualityRank(item.rollQuality);
      const qCol = getQualityColor(item.rollQuality);
      return `
        <button class="stash-cell ${selected ? 'is-selected' : ''}" data-inspect="${item.uid}" style="border-left-color:${meta.css}" type="button">
          <span class="stash-cell-tier" style="color:${meta.css}">${meta.shortLabel}</span>
          ${equipped ? '<span class="stash-cell-eqp">EQP</span>' : hasAffixes ? `<span class="stash-cell-qlt" style="color:${qCol};border-color:${qCol}">${qRank}</span>` : ''}
          <div style="color:${meta.css};margin-top:8px">${renderCategoryIconSvg(item.category)}</div>
          <span class="stash-cell-label">${item.name}</span>
        </button>
      `;
    }).join('');

    const inspectorHtml = inspected
      ? (() => {
          const meta = TIER_META[inspected.tier];
          const equipped = profileStore.isEquipped(inspected.uid);
          const canEquip = isWeaponModCategory(inspected.category);
          const sellPrice = profileStore.getSellPrice(inspected);
          const scrapGain = DISMANTLE_SCRAP_BY_TIER[inspected.tier];
          const hasAffixes = Array.isArray(inspected.affixes) && inspected.affixes.length > 0;
          const qRank = getQualityRank(inspected.rollQuality);
          const qCol = getQualityColor(inspected.rollQuality);
          const qLabel = getQualityLabel(inspected.rollQuality);
          const rerollCost = getRerollScrapCost(inspected.tier, inspected.rerollCount ?? 0);
          const canReroll = canEquip && p.scrap >= rerollCost;
          const affixPanelHtml = hasAffixes
            ? `<div class="inspector-affix-panel">
                 <div class="inspector-affix-head">
                   <span>RANDOM PARAMETERS / 個体特性</span>
                   <span style="color:${qCol}">QLT ${inspected.rollQuality ?? 0}% [${qRank}/${qLabel}]</span>
                 </div>
                 ${inspected
                   .affixes!.map((af) => {
                     const span = Math.max(1, af.maxVal - af.minVal);
                     const pct =
                       af.maxVal === af.minVal
                         ? 100
                         : Math.max(6, Math.min(100, Math.round(((af.value - af.minVal) / span) * 100)));
                     const rangeTxt =
                       af.maxVal === af.minVal ? 'FIXED' : `${af.minVal}–${af.maxVal}`;
                     return `
                       <div class="inspector-affix-row is-${af.grade}">
                         <div class="inspector-affix-line">
                           <span class="af-val">${formatAffix(af)}</span>
                           <span class="af-rng">(${rangeTxt})</span>
                         </div>
                         <div class="af-bar"><div class="af-bar-fill" style="width:${pct}%"></div></div>
                       </div>
                     `;
                   })
                   .join('')}
               </div>`
            : '';
          return `
            <div class="inspector-body">
              <div class="inspector-preview" style="color:${meta.css}">
                <span class="inspector-tier-chip" style="background:${meta.css}">${meta.label.toUpperCase()}</span>
                ${
                  hasAffixes
                    ? `<span class="inspector-qlt-chip" style="border-color:${qCol};color:${qCol}">${qRank} / ${inspected.rollQuality ?? 0}%</span>`
                    : ''
                }
                ${renderCategoryIconSvg(inspected.category)}
              </div>
              <div>
                <div class="inspector-cat">${CATEGORY_LABELS[inspected.category]} // ${inspected.savedViaFulton ? 'FULTON RECOVERED' : 'STASH ITEM'}${(inspected.rerollCount ?? 0) > 0 ? ` // 再調整×${inspected.rerollCount}` : ''}</div>
                <div class="inspector-name">${inspected.name}</div>
              </div>
              <div class="inspector-stat-box">${getModEffectSummary(inspected.category, inspected.tier)}</div>
              ${affixPanelHtml}
              <div class="inspector-yields">
                <div class="inspector-yield">
                  <span class="k">SELL VALUE / 売却価格</span>
                  <strong style="color:var(--ar-ochre)">¥${sellPrice.toLocaleString()}</strong>
                </div>
                <div class="inspector-yield">
                  <span class="k">RECYCLE / 分解素材</span>
                  <strong>${scrapGain} SCRAP</strong>
                </div>
              </div>
              <div class="inspector-actions">
                ${
                  canEquip
                    ? equipped
                      ? `<button id="btn-insp-unequip" class="ar-btn ar-btn--ghost" type="button">UNEQUIP</button>`
                      : `<button id="btn-insp-equip" class="ar-btn ar-btn--teal" type="button">EQUIP</button>`
                    : ''
                }
                ${
                  canEquip
                    ? `<button id="btn-insp-reroll" class="ar-btn ar-btn--reroll" type="button" ${canReroll ? '' : 'disabled'}>↻ RE-ROLL (${rerollCost} SCRAP)</button>`
                    : ''
                }
                <button id="btn-insp-sell" class="ar-btn ar-btn--ochre" type="button">SELL ¥${sellPrice.toLocaleString()}</button>
                <button id="btn-insp-scrap" class="ar-btn" type="button">RECYCLE +${scrapGain}</button>
              </div>
            </div>
          `;
        })()
      : `<div class="inspector-body"><div class="ar-empty-box">左のグリッドからアイテムを選択して詳細・売却・分解を行います。</div></div>`;

    this.mainEl.innerHTML = `
      <div class="stash-layout">
        <section class="ar-panel">
          <div class="ar-panel-head">
            <span class="ar-panel-kicker">STORAGE // 倉庫スタッシュ</span>
            <span class="ar-panel-meta">${p.stash.length} / ${maxStash} SLOTS</span>
          </div>
          <div class="stash-filter-bar">
            <div class="stash-filter-group">${filterButtons}</div>
            <button id="btn-sell-low" class="ar-btn ar-btn--ochre" style="padding:4px 9px;font-size:10px" type="button">白・緑一括売却</button>
          </div>
          <div class="stash-grid-scroll">
            <div class="stash-grid">${gridCells}</div>
          </div>
        </section>

        <section class="ar-panel">
          <div class="ar-panel-head">
            <span class="ar-panel-kicker">INSPECTOR // 詳細</span>
            <span class="ar-panel-meta">${inspected ? inspected.category.toUpperCase() : 'EMPTY'}</span>
          </div>
          ${inspectorHtml}
        </section>
      </div>
    `;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        this.stashFilter = btn.dataset.filter as 'all' | LootCategory;
        this.renderMain();
      });
    });

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-inspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        this.selectedStashUid = btn.dataset.inspect ?? null;
        this.renderMain();
      });
    });

    this.mainEl.querySelector('#btn-sell-low')?.addEventListener('click', () => {
      soundManager.playUiClick();
      const res = profileStore.sellAllLowTier();
      if (res.count === 0) this.showToast('売却対象の未装着 白・緑品はありません', true);
      else this.showToast(`${res.count}件を一括売却：+¥${res.totalYen.toLocaleString()}`);
      this.renderAll();
    });

    if (inspected) {
      this.mainEl.querySelector('#btn-insp-equip')?.addEventListener('click', () => {
        soundManager.playUiClick();
        profileStore.equipMod(inspected.uid);
        this.showToast(`${inspected.name} を装着しました`);
        this.renderAll();
      });
      this.mainEl.querySelector('#btn-insp-unequip')?.addEventListener('click', () => {
        soundManager.playUiClick();
        if (isWeaponModCategory(inspected.category)) {
          profileStore.unequipSlot(inspected.category);
          this.showToast('パーツを取り外しました');
          this.renderAll();
        }
      });
      this.mainEl.querySelector('#btn-insp-reroll')?.addEventListener('click', () => {
        const res = profileStore.recalibrateMod(inspected.uid);
        if (res.ok && res.item) {
          soundManager.playAppraisalReveal(
            (res.item.rollQuality ?? 0) >= 90 ? 'gold' : (res.item.rollQuality ?? 0) >= 72 ? 'blue' : 'green'
          );
          const rank = getQualityRank(res.item.rollQuality);
          this.showToast(
            `再調整完了：QLT ${res.item.rollQuality ?? 0}% [${rank}/${getQualityLabel(res.item.rollQuality)}] (-${res.cost} SCRAP)`
          );
        } else {
          this.showToast(res.reason ?? '再調整できません', true);
        }
        this.renderAll();
      });
      this.mainEl.querySelector('#btn-insp-sell')?.addEventListener('click', () => {
        soundManager.playUiClick();
        const price = profileStore.sellItem(inspected.uid);
        this.selectedStashUid = null;
        this.showToast(`売却完了：+¥${price.toLocaleString()}`);
        this.renderAll();
      });
      this.mainEl.querySelector('#btn-insp-scrap')?.addEventListener('click', () => {
        soundManager.playUiClick();
        const gain = profileStore.dismantleItem(inspected.uid);
        this.selectedStashUid = null;
        this.showToast(`分解完了：SCRAP +${gain}`);
        this.renderAll();
      });
    }
  }

  // =========================================================================
  // TAB 4: TRADERS / 闇市・契約 (Black Market + Raider Contracts)
  // =========================================================================
  private renderTradersTab(): void {
    const p = profileStore.getProfile();
    const maxStash = profileStore.getMaxStash();

    const vestIds: VestId[] = ['fulton_2', 'fulton_3'];
    const vestRows = vestIds
      .map((vid) => {
        const v = VEST_CATALOG[vid];
        const isCurrent = p.equippedVest === vid;
        const canBuy = !isCurrent && p.yen >= v.priceYen;
        return `
          <div class="rig-offer-card">
            ${renderVestSvg(vid)}
            <div class="ar-part-meta">
              <div class="ar-part-title">
                <span>${v.name}</span>
                ${isCurrent ? '<span class="ar-tag-eqp">EQP</span>' : ''}
              </div>
              <div class="ar-part-desc">${v.desc}</div>
            </div>
            <button class="ar-btn ${isCurrent ? 'ar-btn--ghost' : 'ar-btn--vermilion'}" data-buy-vest="${vid}" type="button" ${canBuy ? '' : 'disabled'}>
              ${isCurrent ? '着用中' : `¥${v.priceYen.toLocaleString()}`}
            </button>
          </div>
        `;
      })
      .join('');

    const partShopRows = SHOP_PART_OFFERS.map((offer) => {
      const tpl = getShopTemplate(offer.templateId);
      if (!tpl) return '';
      const meta = TIER_META[tpl.tier];
      const canBuy = p.yen >= offer.priceYen && p.stash.length < maxStash;
      return `
        <div class="ar-part-row" style="border-left-color:${meta.css}">
          <div class="ar-part-icon" style="color:${meta.css}">${renderCategoryIconSvg(tpl.category)}</div>
          <div class="ar-part-meta">
            <div class="ar-part-title">
              <span style="color:${meta.css};font-family:var(--font-mono);font-size:10px">[${meta.shortLabel}]</span>
              <span>${tpl.name}</span>
            </div>
            <div class="ar-part-stat">${getModEffectSummary(tpl.category, tpl.tier)} <span class="ar-shop-roll-hint">/ ${getExpectedAffixRangeText(tpl.tier)}</span></div>
          </div>
          <button class="ar-btn ar-btn--ochre" data-buy-part="${offer.templateId}" data-price="${offer.priceYen}" type="button" ${canBuy ? '' : 'disabled'}>
            ¥${offer.priceYen.toLocaleString()}
          </button>
        </div>
      `;
    }).join('');

    const contractRows = TASK_DEFS.map((t) => {
      const claimed = p.claimedTasks.includes(t.id);
      const prog = Math.min(t.target, t.getProgress(p));
      const pct = Math.round((prog / t.target) * 100);
      const ready = !claimed && prog >= t.target;
      return `
        <div class="contract-card ${ready ? 'is-ready' : ''} ${claimed ? 'is-claimed' : ''}">
          <div class="contract-head">
            <span class="contract-title">${t.title}</span>
            <span class="contract-prog-num">${prog} / ${t.target}</span>
          </div>
          <div class="contract-desc">${t.desc}</div>
          <div class="contract-bar"><div class="contract-bar-fill" style="width:${pct}%"></div></div>
          <div class="contract-foot">
            <span class="contract-rewards">¥${t.rewardYen.toLocaleString()}  /  +${t.rewardScrap} SCRAP</span>
            <button class="ar-btn ${ready ? 'ar-btn--teal' : 'ar-btn--ghost'}" data-claim="${t.id}" type="button" ${ready ? '' : 'disabled'}>
              ${claimed ? 'CLEARED' : ready ? 'CLAIM REWARD' : 'ACTIVE'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    this.mainEl.innerHTML = `
      <div class="traders-layout">
        <section class="ar-panel">
          <div class="ar-panel-head">
            <span class="ar-panel-kicker">BLACK MARKET // 闇市補給</span>
            <span class="ar-panel-meta" style="color:var(--ar-ochre)">BALANCE ¥${p.yen.toLocaleString()}</span>
          </div>
          <div class="ar-scroll">
            <div class="trader-section-label">01 // FULTON EXTRACTION RIGS（死亡時ロスト・再購入可）</div>
            ${vestRows}
            <div class="trader-section-label" style="margin-top:6px">02 // WEAPON ATTACHMENTS（購入時にランダム特性付与）</div>
            ${partShopRows}
          </div>
        </section>

        <section class="ar-panel">
          <div class="ar-panel-head">
            <span class="ar-panel-kicker">RAIDER CONTRACTS // 任務契約</span>
            <span class="ar-panel-meta">${p.claimedTasks.length} / ${TASK_DEFS.length} CLEARED</span>
          </div>
          <div class="ar-scroll">${contractRows}</div>
        </section>
      </div>
    `;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-buy-vest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const vid = btn.dataset.buyVest as VestId;
        const res = profileStore.buyVest(vid);
        if (res.ok) this.showToast(`${VEST_CATALOG[vid].name} を購入・装着しました`);
        else this.showToast(res.reason ?? '購入できません', true);
        this.renderAll();
      });
    });

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-buy-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const tplId = btn.dataset.buyPart ?? '';
        const price = Number(btn.dataset.price ?? 0);
        const res = profileStore.buyShopTemplate(tplId, price);
        if (res.ok && res.item) {
          this.selectedStashUid = res.item.uid;
          const qRank = getQualityRank(res.item.rollQuality);
          this.showToast(`${res.item.name} を購入（QLT ${res.item.rollQuality ?? 0}% [${qRank}]）`);
        } else {
          this.showToast(res.reason ?? '購入できません', true);
        }
        this.renderAll();
      });
    });

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playHeal();
        const res = profileStore.claimTask(btn.dataset.claim ?? '');
        if (res.ok) this.showToast(`報酬獲得：¥${(res.yen ?? 0).toLocaleString()} / +${res.scrap ?? 0} SCRAP`);
        this.renderAll();
      });
    });
  }

  // =========================================================================
  // TAB 5: WORKSHOP / 設備強化 (2x2 Station Grid)
  // =========================================================================
  private renderWorkshopTab(): void {
    const p = profileStore.getProfile();

    const cards = FACILITY_DEFS.map((f) => {
      const lv = p.facilities[f.id];
      const maxed = lv >= f.maxLevel;
      const cost = f.nextCost(lv);
      const canYen = p.yen >= cost.yen;
      const canScrap = p.scrap >= cost.scrap;
      const canUp = !maxed && canYen && canScrap;
      const pips = Array.from(
        { length: f.maxLevel },
        (_, i) => `<span class="station-pip ${i < lv ? 'is-filled' : ''}"></span>`
      ).join('');
      return `
        <section class="ar-panel station-card">
          <div class="station-head">
            <div class="station-icon-box">${renderFacilityIconSvg(f.id)}</div>
            <div class="station-meta">
              <div class="station-code">${f.icon} // LEVEL ${lv} OF ${f.maxLevel}</div>
              <div class="station-name">${f.name}</div>
              <div class="station-pips">${pips}</div>
            </div>
          </div>

          <div class="station-effects">
            <div>
              <div class="station-eff-lbl">CURRENT</div>
              <div class="station-eff-val">${f.effectText(lv)}</div>
            </div>
            <span style="color:var(--ar-ink-muted);font-family:var(--font-mono)">»</span>
            <div>
              <div class="station-eff-lbl">NEXT TIER</div>
              <div class="station-eff-val is-next">${maxed ? 'MAX LEVEL' : f.effectText(lv + 1)}</div>
            </div>
          </div>

          <div class="station-foot">
            <div class="station-cost">
              ${
                maxed
                  ? `<span style="color:var(--ar-teal)">${UI_ICONS.check} MAXED</span>`
                  : `<span class="${canYen ? 'ok' : 'low'}">¥${cost.yen.toLocaleString()}</span>
                     <span class="${canScrap ? 'ok' : 'low'}" style="display:inline-flex;align-items:center;gap:4px">${UI_ICONS.scrap}${cost.scrap}</span>`
              }
            </div>
            <button class="ar-btn ${canUp ? 'ar-btn--teal' : 'ar-btn--ghost'}" data-upgrade="${f.id}" type="button" ${canUp ? '' : 'disabled'}>
              ${maxed ? 'COMPLETE' : 'UPGRADE STATION'}
            </button>
          </div>
        </section>
      `;
    }).join('');

    this.mainEl.innerHTML = `<div class="workshop-grid">${cards}</div>`;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const res = profileStore.upgradeFacility(btn.dataset.upgrade as FacilityId);
        if (res.ok) this.showToast('屋上設備を強化しました');
        else this.showToast(res.reason ?? '強化できません', true);
        this.renderAll();
      });
    });
  }

  destroy(): void {
    clearTimeout(this.toastTimer);
    window.removeEventListener('keydown', this.boundKeyDown);
    this.atmosphere.destroy();
    this.element.remove();
  }
}
