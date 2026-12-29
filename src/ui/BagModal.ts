import { soundManager } from '../audio/SoundManager';
import type { RaidWorld } from '../game/RaidWorld';
import { BAG_CAPACITY, TIER_META } from '../shared/constants';

export class BagModal {
  readonly element: HTMLDivElement;
  private isOpen = false;
  private bodyEl: HTMLDivElement;
  private toggleEl: HTMLInputElement;

  constructor(
    private readonly getWorld: () => RaidWorld,
    private readonly onOpenChange: (open: boolean) => void
  ) {
    this.element = document.createElement('div');
    this.element.className = 'bag-modal-backdrop';
    this.element.setAttribute('data-interactive', 'true');
    this.element.setAttribute('data-ui-block', 'true');

    this.element.innerHTML = `
      <div class="bag-modal" role="dialog" aria-modal="true" aria-label="バッグ・安全ポケット管理">
        <div class="bag-modal-header">
          <h3>BACKPACK & FULTON POCKET</h3>
          <div style="display:flex;align-items:center;gap:10px">
            <label class="bag-auto-toggle">
              <input id="toggle-auto-pocket" type="checkbox" checked />
              <span>紫ティア以上を安全ポケットへ自動格納</span>
            </label>
            <button id="btn-close-bag" class="tactical-btn" type="button" style="padding:6px 14px;font-size:11px">
              閉じる
            </button>
          </div>
        </div>
        <div class="bag-body"></div>
        <div class="bag-pc-hint">
          ※ 未鑑定アイテムは拠点帰還・鑑定まで中身不明です。死亡時、安全ポケット内のみフルトン射出で保護されます（ベスト・通常バッグは全ロスト）。
        </div>
      </div>
    `;

    this.bodyEl = this.element.querySelector('.bag-body') as HTMLDivElement;
    this.toggleEl = this.element.querySelector('#toggle-auto-pocket') as HTMLInputElement;

    this.toggleEl.addEventListener('change', () => {
      soundManager.playUiClick();
      this.getWorld().loot.autoPocketPurplePlus = this.toggleEl.checked;
    });

    this.element.querySelector('#btn-close-bag')?.addEventListener('click', () => {
      soundManager.playUiClick();
      this.close();
    });

    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) this.close();
    });
  }

  get opened(): boolean {
    return this.isOpen;
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    this.isOpen = true;
    this.toggleEl.checked = this.getWorld().loot.autoPocketPurplePlus;
    this.render();
    this.element.classList.add('is-open');
    this.onOpenChange(true);
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.element.classList.remove('is-open');
    this.onOpenChange(false);
  }

  render(): void {
    const world = this.getWorld();
    const { bag, safetyPocket, safetyPocketCapacity } = world.loot;

    const pocketCards =
      safetyPocketCapacity === 0
        ? `<div class="loot-slot loot-slot--pocket is-empty" style="border-color:rgba(239,68,68,.65);color:#fca5a5">
             ⚠ フルトンベスト未装着（拠点ショップで再購入可能）
           </div>`
        : Array.from({ length: safetyPocketCapacity }, (_, idx) => {
            const item = safetyPocket[idx];
            if (!item) {
              return `<div class="loot-slot loot-slot--pocket is-empty">安全ポケット 空き ${idx + 1}</div>`;
            }
            const meta = TIER_META[item.tier];
            return `
              <div class="loot-slot loot-slot--pocket" style="border-color:${meta.css}">
                <div class="loot-slot-head">
                  <span class="loot-tier-dot" style="background:${meta.css};box-shadow:0 0 8px ${meta.glowCss}"></span>
                  <span style="color:${meta.css}">未鑑定パーツ [${meta.shortLabel}]</span>
                </div>
                <div style="font-size:10px;color:#fde68a">フルトン保護対象（${meta.label}）</div>
                <div class="loot-slot-actions">
                  <button class="loot-mini-btn" data-action="to-bag" data-uid="${item.uid}" type="button">バッグへ戻す</button>
                  <button class="loot-mini-btn loot-mini-btn--drop" data-action="drop" data-uid="${item.uid}" type="button">地面へ落とす</button>
                </div>
              </div>
            `;
          }).join('');

    const bagCards = Array.from({ length: BAG_CAPACITY }, (_, idx) => {
      const item = bag[idx];
      if (!item) {
        return `<div class="loot-slot is-empty">${idx + 1}</div>`;
      }
      const meta = TIER_META[item.tier];
      const canMovePocket = safetyPocket.length < safetyPocketCapacity;
      return `
        <div class="loot-slot" style="border-color:${meta.css}88">
          <div class="loot-slot-head">
            <span class="loot-tier-dot" style="background:${meta.css};box-shadow:0 0 6px ${meta.glowCss}"></span>
            <span style="color:${meta.css}">未鑑定 [${meta.shortLabel}]</span>
          </div>
          <div class="loot-slot-actions">
            <button class="loot-mini-btn loot-mini-btn--pocket" data-action="to-pocket" data-uid="${item.uid}" type="button" ${canMovePocket ? '' : 'disabled'}>安全枠</button>
            <button class="loot-mini-btn loot-mini-btn--drop" data-action="drop" data-uid="${item.uid}" type="button">譲渡</button>
          </div>
        </div>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      <div>
        <div class="bag-section-title" style="color:${safetyPocketCapacity > 0 ? '#fbbf24' : '#f87171'}">
          フルトン安全ポケット（${safetyPocket.length} / ${safetyPocketCapacity}）— 死亡時緊急射出で保護
        </div>
        <div class="pocket-grid" style="grid-template-columns:repeat(${Math.max(1, safetyPocketCapacity)}, 1fr)">${pocketCards}</div>
      </div>
      <div>
        <div class="bag-section-title">
          大容量バックパック（${bag.length} / ${BAG_CAPACITY}）— 生還時のみ持ち帰り
        </div>
        <div class="bag-grid">${bagCards}</div>
      </div>
    `;

    this.bodyEl.querySelectorAll<HTMLButtonElement>('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid ?? '';
        const action = btn.dataset.action;
        soundManager.playUiClick();
        if (action === 'to-pocket') {
          world.loot.moveToSafetyPocket(uid);
        } else if (action === 'to-bag') {
          world.loot.moveToBag(uid);
        } else if (action === 'drop') {
          world.loot.dropItemToGround(uid, world.player.state.pos);
          world.showAnnouncement('未鑑定アイテムを地面にドロップ（味方譲渡可）', 'normal', 2.4);
        }
        this.render();
      });
    });
  }
}
