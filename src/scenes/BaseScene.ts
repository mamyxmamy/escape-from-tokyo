import { soundManager } from '../audio/SoundManager';
import { profileStore } from '../core/ProfileStore';
import { viewportManager } from '../core/ViewportManager';
import { CATEGORY_LABELS, TIER_META } from '../shared/constants';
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
import type { VestId, WeaponModSlot } from '../shared/types';

type BaseTab = 'home' | 'gunsmith' | 'stash' | 'tasks';

export class BaseScene {
  readonly element: HTMLDivElement;
  private activeTab: BaseTab = 'home';
  private selectedSlot: WeaponModSlot = 'muzzle';
  private toastEl: HTMLDivElement;
  private toastTimer = 0;

  private scrimEl: HTMLDivElement;
  private topbarEl: HTMLElement;
  private mainEl: HTMLElement;
  private dockEl: HTMLElement;

  constructor(
    private readonly onDeployToMap: () => void,
    private readonly onBackToTitle: () => void
  ) {
    this.element = document.createElement('div');
    this.element.className = 'scene-layer base-scene';

    const bg = document.createElement('img');
    bg.className = 'base-bg-image';
    bg.src = './assets/base_rooftop.webp';
    bg.alt = '雑居ビル屋上・電波塔アジト';
    this.element.appendChild(bg);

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

    this.dockEl = document.createElement('nav');
    this.dockEl.className = 'base-dock-bar';
    this.dockEl.setAttribute('aria-label', '拠点メニュー');
    this.element.appendChild(this.dockEl);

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

  private renderAll(): void {
    this.scrimEl.classList.toggle('is-heavy', this.activeTab !== 'home');
    this.renderTopbar();
    this.renderMain();
    this.renderDock();
  }

  private renderTopbar(): void {
    const p = profileStore.getProfile();
    const maxStash = profileStore.getMaxStash();
    const vest = VEST_CATALOG[p.equippedVest];
    const hasVest = p.equippedVest !== 'none';

    this.topbarEl.innerHTML = `
      <div class="base-topbar-left">
        <button id="btn-base-back-title" class="map-back-btn" type="button">← TITLE</button>
        <div class="base-title-group">
          <h2>ROOFTOP HIDEOUT</h2>
          <div class="base-sub">雑居ビル屋上・電波塔アジト</div>
        </div>
      </div>
      <div class="base-resource-strip">
        <span class="base-res-pill base-res-pill--yen">¥${p.yen.toLocaleString()}</span>
        <span class="base-res-pill base-res-pill--scrap">⚙ ${p.scrap}</span>
        <span class="base-res-pill">倉庫 ${p.stash.length}/${maxStash}</span>
        <span class="base-res-pill ${hasVest ? 'base-res-pill--vest-ok' : 'base-res-pill--vest-none'}">
          ${hasVest ? `防具: ${vest.shortName}` : '⚠ 安全ベスト未装着'}
        </span>
        <button id="btn-base-fullscreen" class="fullscreen-toggle-btn" type="button">⛶ 全画面</button>
      </div>
    `;

    this.topbarEl.querySelector('#btn-base-back-title')?.addEventListener('click', () => {
      soundManager.playUiClick();
      this.onBackToTitle();
    });
    this.topbarEl.querySelector('#btn-base-fullscreen')?.addEventListener('click', () => {
      soundManager.unlock();
      viewportManager.toggleFullscreen();
    });
  }

  private renderDock(): void {
    const claimable = countClaimableTasks(profileStore.getProfile());
    this.dockEl.innerHTML = `
      <button id="dock-tab-home" class="base-dock-btn ${this.activeTab === 'home' ? 'is-active' : ''}" type="button">
        <span class="dock-icon">🏠</span>
        <span>拠点トップ</span>
      </button>
      <button id="dock-tab-gunsmith" class="base-dock-btn ${this.activeTab === 'gunsmith' ? 'is-active' : ''}" type="button">
        <span class="dock-icon">🔧</span>
        <span>武器改造</span>
      </button>
      <button id="dock-tab-stash" class="base-dock-btn ${this.activeTab === 'stash' ? 'is-active' : ''}" type="button">
        <span class="dock-icon">📦</span>
        <span>倉庫・ショップ</span>
      </button>
      <button id="dock-tab-tasks" class="base-dock-btn ${this.activeTab === 'tasks' ? 'is-active' : ''}" type="button">
        <span class="dock-icon">📋</span>
        <span>タスク・設備</span>
        ${claimable > 0 ? `<span class="base-dock-dot">${claimable}</span>` : ''}
      </button>
      <button id="btn-base-deploy" class="base-dock-btn base-dock-btn--deploy" type="button">
        <span class="dock-icon">🚁</span>
        <span>出撃（マップ）</span>
      </button>
    `;

    this.dockEl.querySelector('#dock-tab-home')?.addEventListener('click', () => this.switchTab('home'));
    this.dockEl
      .querySelector('#dock-tab-gunsmith')
      ?.addEventListener('click', () => this.switchTab('gunsmith'));
    this.dockEl.querySelector('#dock-tab-stash')?.addEventListener('click', () => this.switchTab('stash'));
    this.dockEl.querySelector('#dock-tab-tasks')?.addEventListener('click', () => this.switchTab('tasks'));
    this.dockEl.querySelector('#btn-base-deploy')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      viewportManager.tryRequestFullscreen();
      this.onDeployToMap();
    });
  }

  private renderMain(): void {
    if (this.activeTab === 'home') this.renderHomeTab();
    else if (this.activeTab === 'gunsmith') this.renderGunsmithTab();
    else if (this.activeTab === 'stash') this.renderStashShopTab();
    else this.renderTasksTab();
  }

  private renderHomeTab(): void {
    const p = profileStore.getProfile();
    const st = profileStore.getComputedStats();
    const equippedCount = WEAPON_MOD_SLOTS.filter((s) => profileStore.getEquippedItem(s)).length;
    const claimable = countClaimableTasks(p);
    const hasVest = p.equippedVest !== 'none';

    this.mainEl.innerHTML = `
      <div class="base-home-layout">
        <section class="base-card base-home-card">
          <div class="base-card-title">
            <span>OPERATOR LOADOUT // 現在の出撃装備</span>
            <span style="font-size:11px;color:#fbbf24">装着 ${equippedCount}/5枠</span>
          </div>
          <div class="base-home-stats-grid">
            <div class="base-stat-mini">
              <div class="lbl">MG 弾数</div>
              <div class="val">${st.magazineSize}</div>
            </div>
            <div class="base-stat-mini">
              <div class="lbl">単発威力</div>
              <div class="val">${st.damage}</div>
            </div>
            <div class="base-stat-mini">
              <div class="lbl">リロード</div>
              <div class="val">${st.reloadTimeSec}s</div>
            </div>
            <div class="base-stat-mini">
              <div class="lbl">ライト射程</div>
              <div class="val">${st.lightRange}</div>
            </div>
            <div class="base-stat-mini">
              <div class="lbl">グレネード</div>
              <div class="val">${st.initialSubAmmo}発</div>
            </div>
            <div class="base-stat-mini">
              <div class="lbl">安全ポケット</div>
              <div class="val" style="color:${st.safetyPocketCapacity > 0 ? '#6ee7b7' : '#f87171'}">${st.safetyPocketCapacity}枠</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-top:4px">
            <button id="btn-home-gunsmith" class="base-mini-btn base-mini-btn--equip" style="flex:1;padding:9px" type="button">
              🔧 武器改造へ
            </button>
            <button id="btn-home-shop" class="base-mini-btn base-mini-btn--sell" style="flex:1;padding:9px" type="button">
              🛒 倉庫・ショップ
            </button>
          </div>
          <div style="font-size:10px;color:#94a3b8">
            通算戦績：生還 ${p.stats.extractions}回 / 撃破 ${p.stats.totalKills}体 / 破壊箱 ${p.stats.cratesBroken}個
          </div>
        </section>

        <section class="base-home-right">
          ${
            !hasVest
              ? `<div class="base-vest-alert">
                   ⚠ <strong>フルトンベスト未装着</strong>：死亡時にアイテムを保護できません。<br />
                   「倉庫・ショップ」から再購入することをおすすめします。
                 </div>`
              : ''
          }
          ${
            claimable > 0
              ? `<button id="btn-home-claim-notice" class="base-card" style="text-align:left;border-color:rgba(16,185,129,0.75);background:rgba(8,36,26,0.92)" type="button">
                   <div style="font-size:12px;font-weight:800;color:#6ee7b7">● 受取可能なタスク報酬が ${claimable}件 あります</div>
                   <div style="font-size:10px;color:#cbd5e1;margin-top:2px">タップして「タスク・設備」画面を開く →</div>
                 </button>`
              : ''
          }
          <button id="btn-home-deploy" class="tactical-btn tactical-btn--primary base-deploy-hero-btn" type="button">
            東京戦術マップを開いて出撃 🚁
          </button>
        </section>
      </div>
    `;

    this.mainEl
      .querySelector('#btn-home-gunsmith')
      ?.addEventListener('click', () => this.switchTab('gunsmith'));
    this.mainEl
      .querySelector('#btn-home-shop')
      ?.addEventListener('click', () => this.switchTab('stash'));
    this.mainEl
      .querySelector('#btn-home-claim-notice')
      ?.addEventListener('click', () => this.switchTab('tasks'));
    this.mainEl.querySelector('#btn-home-deploy')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      viewportManager.tryRequestFullscreen();
      this.onDeployToMap();
    });
  }

  private renderGunsmithTab(): void {
    const p = profileStore.getProfile();
    const st = profileStore.getComputedStats();
    const compatible = p.stash.filter((i) => i.category === this.selectedSlot);

    const slotBtns = WEAPON_MOD_SLOTS.map((slot) => {
      const item = profileStore.getEquippedItem(slot);
      const isSelected = slot === this.selectedSlot;
      const tierCol = item ? TIER_META[item.tier].css : '#64748b';
      return `
        <button class="gunsmith-slot-btn ${isSelected ? 'is-selected' : ''}" data-slot="${slot}" type="button">
          <div class="gunsmith-slot-meta">
            <span class="gunsmith-slot-name">${CATEGORY_LABELS[slot]}</span>
            <span class="gunsmith-slot-item" style="color:${item ? tierCol : '#94a3b8'}">
              ${item ? item.name : '未装着（標準装備）'}
            </span>
            ${
              item
                ? `<span class="gunsmith-slot-bonus">${getModEffectSummary(item.category, item.tier)}</span>`
                : `<span class="gunsmith-slot-bonus" style="color:#64748b">タップして倉庫パーツを装着</span>`
            }
          </div>
          ${
            item
              ? `<span class="base-mini-btn" data-unequip="${slot}">外す</span>`
              : `<span style="font-size:11px;color:#64748b">選択 →</span>`
          }
        </button>
      `;
    }).join('');

    const partsHtml =
      compatible.length === 0
        ? `<div style="padding:28px;text-align:center;color:#94a3b8;font-size:12px;border:1px dashed rgba(148,163,184,.28);border-radius:4px">
             倉庫に「${CATEGORY_LABELS[this.selectedSlot]}」パーツがありません。<br />
             レイドで回収するか、「倉庫・ショップ」で購入してください。
           </div>`
        : compatible
            .map((item) => {
              const meta = TIER_META[item.tier];
              const equipped = p.equippedMods[this.selectedSlot] === item.uid;
              return `
                <div class="base-item-row" style="border-color:${meta.css}88">
                  <div class="base-item-info">
                    <div class="base-item-title">
                      <span class="loot-tier-dot" style="background:${meta.css}"></span>
                      <span style="color:${meta.css}">[${meta.shortLabel}]</span>
                      <span>${item.name}</span>
                      ${equipped ? '<span class="base-equipped-tag">装着中</span>' : ''}
                    </div>
                    <div class="base-item-sub">${getModEffectSummary(item.category, item.tier)}</div>
                  </div>
                  <div class="base-item-actions">
                    ${
                      equipped
                        ? `<button class="base-mini-btn" data-unequip="${this.selectedSlot}" type="button">外す</button>`
                        : `<button class="base-mini-btn base-mini-btn--equip" data-equip="${item.uid}" type="button">装着</button>`
                    }
                  </div>
                </div>
              `;
            })
            .join('');

    this.mainEl.innerHTML = `
      <div class="base-two-col">
        <section class="base-card">
          <div class="base-card-title">
            <span>5-SLOT GUNSMITH // 保証MG改造</span>
            <span style="font-size:10px;color:#94a3b8">死亡時パーツはロスト</span>
          </div>
          <div class="gunsmith-slot-list">${slotBtns}</div>
          <div class="stat-bar-list">
            <div class="stat-bar-row"><span>単発威力</span><span class="v">${st.damage}</span></div>
            <div class="stat-bar-row"><span>装弾数</span><span class="v">${st.magazineSize}発</span></div>
            <div class="stat-bar-row"><span>弾速 / 射程</span><span class="v">${st.bulletSpeed} / ${st.bulletRange}</span></div>
            <div class="stat-bar-row"><span>リロード</span><span class="v">${st.reloadTimeSec}s</span></div>
            <div class="stat-bar-row"><span>ライト射程</span><span class="v">${st.lightRange}</span></div>
            <div class="stat-bar-row"><span>グレネード</span><span class="v">${st.initialSubAmmo}発 (${st.grenadeDamage})</span></div>
            <div class="stat-bar-row"><span>貫通ボーナス</span><span class="v">+${st.pierceBonus}</span></div>
            <div class="stat-bar-row"><span>安全ポケット</span><span class="v">${st.safetyPocketCapacity}枠</span></div>
          </div>
        </section>

        <section class="base-card">
          <div class="base-card-title">
            <span>${CATEGORY_LABELS[this.selectedSlot]} — 倉庫内の対応パーツ (${compatible.length})</span>
            <button id="btn-gunsmith-to-shop" class="base-mini-btn base-mini-btn--sell" type="button">ショップで買う</button>
          </div>
          <div class="base-scroll-list">${partsHtml}</div>
        </section>
      </div>
    `;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-slot]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.dataset.unequip) return;
        soundManager.playUiClick();
        this.selectedSlot = btn.dataset.slot as WeaponModSlot;
        this.renderMain();
      });
    });

    this.mainEl.querySelectorAll<HTMLElement>('[data-unequip]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        soundManager.playUiClick();
        profileStore.unequipSlot(el.dataset.unequip as WeaponModSlot);
        this.showToast('パーツを取り外しました');
        this.renderAll();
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

    this.mainEl
      .querySelector('#btn-gunsmith-to-shop')
      ?.addEventListener('click', () => this.switchTab('stash'));
  }

  private renderStashShopTab(): void {
    const p = profileStore.getProfile();
    const maxStash = profileStore.getMaxStash();

    const stashRows =
      p.stash.length === 0
        ? `<div style="padding:24px;text-align:center;color:#94a3b8;font-size:12px">倉庫は空です。レイドで未鑑定品を持ち帰るかショップで購入してください。</div>`
        : p.stash
            .map((item) => {
              const meta = TIER_META[item.tier];
              const equipped = profileStore.isEquipped(item.uid);
              const sellPrice = profileStore.getSellPrice(item);
              const scrapVal = DISMANTLE_SCRAP_BY_TIER[item.tier];
              return `
                <div class="base-item-row" style="border-color:${meta.css}66">
                  <div class="base-item-info">
                    <div class="base-item-title">
                      <span class="loot-tier-dot" style="background:${meta.css}"></span>
                      <span style="color:${meta.css}">[${meta.shortLabel}]</span>
                      <span>${item.name}</span>
                      ${equipped ? '<span class="base-equipped-tag">装着中</span>' : ''}
                    </div>
                    <div class="base-item-sub">${CATEGORY_LABELS[item.category]} / ${getModEffectSummary(item.category, item.tier)}</div>
                  </div>
                  <div class="base-item-actions">
                    ${
                      isWeaponModCategory(item.category) && !equipped
                        ? `<button class="base-mini-btn base-mini-btn--equip" data-stash-equip="${item.uid}" type="button">装着</button>`
                        : ''
                    }
                    <button class="base-mini-btn base-mini-btn--sell" data-sell="${item.uid}" type="button">¥${sellPrice.toLocaleString()}</button>
                    <button class="base-mini-btn base-mini-btn--scrap" data-scrap="${item.uid}" type="button">⚙+${scrapVal}</button>
                  </div>
                </div>
              `;
            })
            .join('');

    const vestIds: VestId[] = ['fulton_2', 'fulton_3'];
    const vestRows = vestIds
      .map((vid) => {
        const v = VEST_CATALOG[vid];
        const isCurrent = p.equippedVest === vid;
        const canBuy = !isCurrent && p.yen >= v.priceYen;
        return `
          <div class="base-item-row" style="border-color:rgba(245,158,11,0.5)">
            <div class="base-item-info">
              <div class="base-item-title">
                <span>${v.name}</span>
                ${isCurrent ? '<span class="base-equipped-tag">装着中</span>' : ''}
              </div>
              <div class="base-item-sub">${v.desc}</div>
            </div>
            <div class="base-item-actions">
              <button class="base-mini-btn base-mini-btn--buy" data-buy-vest="${vid}" type="button" ${canBuy ? '' : 'disabled'}>
                ${isCurrent ? '装着中' : `¥${v.priceYen.toLocaleString()}`}
              </button>
            </div>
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
        <div class="base-item-row" style="border-color:${meta.css}55">
          <div class="base-item-info">
            <div class="base-item-title">
              <span class="loot-tier-dot" style="background:${meta.css}"></span>
              <span>${tpl.name}</span>
            </div>
            <div class="base-item-sub">${CATEGORY_LABELS[tpl.category]} / ${getModEffectSummary(tpl.category, tpl.tier)}</div>
          </div>
          <div class="base-item-actions">
            <button class="base-mini-btn base-mini-btn--buy" data-buy-part="${offer.templateId}" data-price="${offer.priceYen}" type="button" ${canBuy ? '' : 'disabled'}>
              ¥${offer.priceYen.toLocaleString()}
            </button>
          </div>
        </div>
      `;
    }).join('');

    this.mainEl.innerHTML = `
      <div class="base-two-col">
        <section class="base-card">
          <div class="base-card-title">
            <span>倉庫スタッシュ（${p.stash.length} / ${maxStash}）</span>
            <button id="btn-sell-low" class="base-mini-btn base-mini-btn--sell" type="button">白・緑を一括売却</button>
          </div>
          <div class="base-scroll-list">${stashRows}</div>
        </section>

        <section class="base-card">
          <div class="base-card-title">
            <span>闇市ショップ // BLACK MARKET</span>
            <span style="font-size:11px;color:#fde68a">所持金 ¥${p.yen.toLocaleString()}</span>
          </div>
          <div class="base-scroll-list">
            <div style="font-size:10px;font-weight:700;color:#fbbf24;letter-spacing:.08em">防具・安全ポケットベスト</div>
            ${vestRows}
            <div style="font-size:10px;font-weight:700;color:#94a3b8;letter-spacing:.08em;margin-top:6px">武器カスタムパーツ</div>
            ${partShopRows}
          </div>
        </section>
      </div>
    `;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-stash-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        profileStore.equipMod(btn.dataset.stashEquip ?? '');
        this.showToast('パーツを装着しました');
        this.renderAll();
      });
    });

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const price = profileStore.sellItem(btn.dataset.sell ?? '');
        this.showToast(`売却完了：+¥${price.toLocaleString()}`);
        this.renderAll();
      });
    });

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-scrap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const gain = profileStore.dismantleItem(btn.dataset.scrap ?? '');
        this.showToast(`分解完了：素材 +${gain} ⚙`);
        this.renderAll();
      });
    });

    this.mainEl.querySelector('#btn-sell-low')?.addEventListener('click', () => {
      soundManager.playUiClick();
      const res = profileStore.sellAllLowTier();
      if (res.count === 0) this.showToast('売却対象の未装着 白・緑品はありません', true);
      else this.showToast(`${res.count}件を一括売却：+¥${res.totalYen.toLocaleString()}`);
      this.renderAll();
    });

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
        if (res.ok && res.item) this.showToast(`${res.item.name} を購入し倉庫へ追加`);
        else this.showToast(res.reason ?? '購入できません', true);
        this.renderAll();
      });
    });
  }

  private renderTasksTab(): void {
    const p = profileStore.getProfile();

    const facRows = FACILITY_DEFS.map((f) => {
      const lv = p.facilities[f.id];
      const maxed = lv >= f.maxLevel;
      const cost = f.nextCost(lv);
      const canUp = !maxed && p.yen >= cost.yen && p.scrap >= cost.scrap;
      return `
        <div class="base-item-row">
          <div class="base-item-info">
            <div class="base-item-title">
              <span>${f.icon}</span>
              <span>${f.name}</span>
              <span style="font-family:var(--font-mono);color:#fbbf24">Lv.${lv}/${f.maxLevel}</span>
            </div>
            <div class="base-item-sub">現在: ${f.effectText(lv)}${maxed ? '' : ` → 次: ${f.effectText(lv + 1)}`}</div>
          </div>
          <div class="base-item-actions">
            <button class="base-mini-btn base-mini-btn--buy" data-upgrade="${f.id}" type="button" ${canUp ? '' : 'disabled'}>
              ${maxed ? 'MAX' : `¥${cost.yen.toLocaleString()} / ⚙${cost.scrap}`}
            </button>
          </div>
        </div>
      `;
    }).join('');

    const taskRows = TASK_DEFS.map((t) => {
      const claimed = p.claimedTasks.includes(t.id);
      const prog = Math.min(t.target, t.getProgress(p));
      const pct = Math.round((prog / t.target) * 100);
      const ready = !claimed && prog >= t.target;
      return `
        <div class="base-item-row" style="border-color:${ready ? '#10b981' : 'rgba(148,163,184,.25)'}">
          <div class="base-item-info">
            <div class="base-item-title">
              <span>${t.title}</span>
              <span style="font-family:var(--font-mono);font-size:10px;color:#94a3b8">${prog}/${t.target}</span>
              ${claimed ? '<span class="base-equipped-tag">受取済</span>' : ''}
            </div>
            <div class="base-item-sub">${t.desc}（報酬: ¥${t.rewardYen.toLocaleString()} + ⚙${t.rewardScrap}）</div>
            <div class="task-progress-track">
              <div class="task-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="base-item-actions">
            <button class="base-mini-btn ${ready ? 'base-mini-btn--equip' : ''}" data-claim="${t.id}" type="button" ${ready ? '' : 'disabled'}>
              ${claimed ? '完了' : ready ? '報酬受取' : '進行中'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    this.mainEl.innerHTML = `
      <div class="base-two-col">
        <section class="base-card">
          <div class="base-card-title">
            <span>屋上設備強化 // FACILITIES</span>
            <span style="font-size:11px;color:#bae6fd">素材 ⚙ ${p.scrap}</span>
          </div>
          <div class="base-scroll-list">${facRows}</div>
        </section>

        <section class="base-card">
          <div class="base-card-title">
            <span>タスクボード // TASKS</span>
            <span style="font-size:10px;color:#94a3b8">Phase 2 エリア解放条件連動予定</span>
          </div>
          <div class="base-scroll-list">${taskRows}</div>
        </section>
      </div>
    `;

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        const res = profileStore.upgradeFacility(btn.dataset.upgrade as 'stash' | 'antenna' | 'workbench' | 'fultonPort');
        if (res.ok) this.showToast('屋上設備を強化しました！');
        else this.showToast(res.reason ?? '強化できません', true);
        this.renderAll();
      });
    });

    this.mainEl.querySelectorAll<HTMLButtonElement>('[data-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playHeal();
        const res = profileStore.claimTask(btn.dataset.claim ?? '');
        if (res.ok) this.showToast(`報酬獲得：¥${(res.yen ?? 0).toLocaleString()} / ⚙+${res.scrap ?? 0}`);
        this.renderAll();
      });
    });
  }

  destroy(): void {
    clearTimeout(this.toastTimer);
    this.element.remove();
  }
}
