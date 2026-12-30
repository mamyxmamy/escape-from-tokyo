import { soundManager } from '../audio/SoundManager';
import { CATEGORY_LABELS, TIER_META } from '../shared/constants';
import {
  formatAffix,
  getQualityColor,
  getQualityLabel,
  getQualityRank,
} from '../shared/partAffixes';
import type { RaidResultSummary } from '../shared/types';

export class ResultScene {
  readonly element: HTMLDivElement;
  private revealedCount = 0;
  private revealTimer = 0;
  private gridEl: HTMLDivElement;
  private totalEl: HTMLElement;

  constructor(
    private readonly summary: RaidResultSummary,
    private readonly onReturnToBase: () => void,
    private readonly onReturnToMap: () => void
  ) {
    this.element = document.createElement('div');
    this.element.className = 'scene-layer result-scene';

    const isExtract = summary.outcome === 'extracted';
    const min = Math.floor(summary.durationSec / 60);
    const sec = String(summary.durationSec % 60).padStart(2, '0');

    this.element.innerHTML = `
      <header class="result-header">
        <div>
          <div class="result-kicker ${isExtract ? 'result-kicker--extract' : 'result-kicker--kia'}">
            ${isExtract ? 'EXTRACTION COMPLETE // 生還成功' : 'KIA // FULTON EMERGENCY RECOVERY'}
          </div>
          <h2 class="result-title">
            ${isExtract ? '脱出成功 — 拠点鑑定' : '死亡確定 — フルトン緊急回収'}
          </h2>
        </div>
        <div class="result-stats-row">
          <div class="result-stat-box">
            <div class="result-stat-label">交戦時間</div>
            <div class="result-stat-value">${min}:${sec}</div>
          </div>
          <div class="result-stat-box">
            <div class="result-stat-label">ゾンビ撃破</div>
            <div class="result-stat-value">${summary.totalKills}</div>
          </div>
          <div class="result-stat-box">
            <div class="result-stat-label">破壊箱数</div>
            <div class="result-stat-value">${summary.cratesBroken}</div>
          </div>
        </div>
      </header>
      ${
        !isExtract
          ? `<div class="result-loss-banner">
               ロスト報告：通常バッグ内物資 ${summary.lostBagCount}個・装着中フルトンベスト本体・装着パーツは全ロストしました。
               <strong>安全ポケット内 ${summary.recoveredItems.length}個のみ</strong> 小型バルーンで屋上アジトの倉庫へ緊急回収・鑑定されました。
             </div>`
          : `<div class="result-loss-banner" style="background:rgba(8,40,28,.85);border-color:rgba(16,185,129,.65);color:#a7f3d0">
               回収完了：生還物資 ${summary.recoveredItems.length}個を鑑定し、屋上アジトの倉庫へ自動格納しました。
             </div>`
      }
      <main class="result-main">
        <div class="result-section-bar">
          <div class="result-section-title">
            回収物資・未鑑定オーラ鑑定結果（${summary.recoveredItems.length}件）
          </div>
          ${
            summary.recoveredItems.length > 0
              ? `<button id="btn-reveal-all" class="tactical-btn" type="button" style="padding:5px 12px;font-size:11px">
                   一括鑑定
                 </button>`
              : ''
          }
        </div>
        <div class="result-item-grid" id="result-item-grid"></div>
      </main>
      <footer class="result-footer">
        <div class="result-total-value" id="result-total-value">推定換金総額: ¥0</div>
        <div class="result-actions">
          <button id="btn-return-map" class="tactical-btn" type="button">
            東京マップ選択へ
          </button>
          <button id="btn-return-base" class="tactical-btn tactical-btn--primary" type="button">
            拠点メニューへ帰還
          </button>
        </div>
      </footer>
    `;

    this.gridEl = this.element.querySelector('#result-item-grid') as HTMLDivElement;
    this.totalEl = this.element.querySelector('#result-total-value') as HTMLElement;

    this.element.querySelector('#btn-return-base')?.addEventListener('click', () => {
      soundManager.playUiClick();
      this.onReturnToBase();
    });
    this.element.querySelector('#btn-return-map')?.addEventListener('click', () => {
      soundManager.playUiClick();
      this.onReturnToMap();
    });
    this.element.querySelector('#btn-reveal-all')?.addEventListener('click', () => {
      this.revealedCount = this.summary.recoveredItems.length;
      soundManager.playAppraisalReveal('gold');
      this.renderItems();
    });

    this.renderItems();
    this.scheduleReveal();
  }

  private scheduleReveal(): void {
    if (this.revealedCount >= this.summary.recoveredItems.length) return;
    this.revealTimer = window.setTimeout(() => {
      const nextItem = this.summary.recoveredItems[this.revealedCount];
      if (nextItem) {
        this.revealedCount += 1;
        soundManager.playAppraisalReveal(nextItem.tier);
        this.renderItems();
      }
      this.scheduleReveal();
    }, 320);
  }

  private renderItems(): void {
    const items = this.summary.recoveredItems;
    if (items.length === 0) {
      this.gridEl.innerHTML = `<div class="result-empty-msg">持ち帰り／フルトン保護された未鑑定アイテムはありませんでした。</div>`;
      this.totalEl.textContent = '推定換金総額: ¥0';
      return;
    }

    let revealedSum = 0;
    this.gridEl.innerHTML = items
      .map((item, idx) => {
        const meta = TIER_META[item.tier];
        const revealed = idx < this.revealedCount;
        if (revealed) revealedSum += item.valueYen;
        const hasAffixes = Array.isArray(item.affixes) && item.affixes.length > 0;
        const qRank = getQualityRank(item.rollQuality);
        const qCol = getQualityColor(item.rollQuality);
        const qLabel = getQualityLabel(item.rollQuality);
        const affixHtml =
          revealed && hasAffixes
            ? `<div class="appraisal-affixes">
                 <span class="appraisal-qlt-pill" style="border-color:${qCol};color:${qCol}">QLT ${item.rollQuality ?? 0}% [${qRank}/${qLabel}]</span>
                 ${item
                   .affixes!.map(
                     (af) =>
                       `<span class="appraisal-affix-chip is-${af.grade}">${formatAffix(af)}</span>`
                   )
                   .join('')}
               </div>`
            : '';
        return `
          <article class="appraisal-card ${revealed ? '' : 'is-hidden'}" style="border-color:${meta.css}">
            <div class="appraisal-card-top">
              <span style="color:${meta.css}">● ${meta.shortLabel} / ${meta.label}</span>
              ${
                item.savedViaFulton
                  ? '<span class="appraisal-fulton-tag">フルトン保護</span>'
                  : `<span style="color:#94a3b8">${revealed ? CATEGORY_LABELS[item.category] : '鑑定中...'}</span>`
              }
            </div>
            <div class="appraisal-name">
              ${revealed ? item.name : `未鑑定パーツ [${meta.shortLabel}]`}
            </div>
            <div class="appraisal-desc">
              ${revealed ? item.description : '拠点スキャナーで内容物を解析しています...'}
            </div>
            ${affixHtml}
            <div class="appraisal-value">
              ${revealed ? `¥${item.valueYen.toLocaleString()}` : '¥---'}
            </div>
          </article>
        `;
      })
      .join('');

    this.totalEl.textContent = `推定換金総額: ¥${revealedSum.toLocaleString()}`;
    const revealAllBtn = this.element.querySelector('#btn-reveal-all') as HTMLButtonElement | null;
    if (revealAllBtn) {
      const done = this.revealedCount >= items.length;
      revealAllBtn.style.display = done ? 'none' : 'inline-flex';
    }
  }

  destroy(): void {
    clearTimeout(this.revealTimer);
    this.element.remove();
  }
}
