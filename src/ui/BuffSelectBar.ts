import type { BuffSystem } from '../game/BuffSystem';
import { BUFF_SELECT_DURATION_SEC } from '../shared/constants';
import type { BuffDefinition, BuffId } from '../shared/types';

export class BuffSelectBar {
  readonly element: HTMLDivElement;
  private rowEl: HTMLDivElement;
  private timerLabelEl: HTMLElement;
  private timerFillEl: HTMLElement;
  private currentKey = '';
  private openedAtMs = 0;

  constructor(private readonly onPick: (id: BuffId) => void) {
    this.element = document.createElement('div');
    this.element.className = 'buff-modal-backdrop';
    this.element.setAttribute('data-interactive', 'true');
    this.element.setAttribute('data-ui-block', 'true');
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-label', '強化バフ選択');

    this.element.innerHTML = `
      <div class="buff-modal-box">
        <div class="buff-modal-head">
          <div>
            <div class="buff-select-kicker">TACTICAL UPGRADE // TIME FROZEN</div>
            <div class="buff-select-title">強化バフを1つ選択（ゲーム時間停止中）</div>
          </div>
          <div class="buff-timer-badge" id="buff-timer-label">残り 5.0 秒</div>
        </div>
        <div class="buff-timer-track">
          <div class="buff-timer-fill" id="buff-timer-fill"></div>
        </div>
        <div class="buff-choice-row"></div>
        <div class="buff-modal-note">
          5秒経過すると自動で選択されます（PC: [1] / [2] / [3] キーでも選択可）
        </div>
      </div>
    `;

    this.rowEl = this.element.querySelector('.buff-choice-row') as HTMLDivElement;
    this.timerLabelEl = this.element.querySelector('#buff-timer-label') as HTMLElement;
    this.timerFillEl = this.element.querySelector('#buff-timer-fill') as HTMLElement;
  }

  update(choices: BuffDefinition[] | null, remainingSec: number, buffs: BuffSystem): void {
    if (!choices || choices.length === 0) {
      if (this.currentKey !== '') {
        this.currentKey = '';
        this.element.classList.remove('is-open');
        this.rowEl.innerHTML = '';
      }
      return;
    }

    const key = choices.map((c) => `${c.id}:${buffs.getStacks(c.id)}`).join('|');
    if (key !== this.currentKey) {
      this.currentKey = key;
      this.openedAtMs = performance.now();

      this.rowEl.innerHTML = '';
      choices.forEach((c, idx) => {
        const cur = buffs.getStacks(c.id);
        const limitLabel = !c.stackable
          ? '1回限定'
          : c.maxStacks >= 99
            ? '重複OK'
            : `Lv.${cur + 1}/${c.maxStacks}`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `buff-choice-card ${c.rarity === 'rare' ? 'is-rare' : ''}`;
        btn.dataset.buffId = c.id;
        btn.innerHTML = `
          <div class="buff-card-top">
            <span class="buff-card-badge">${c.badge}</span>
            <span class="buff-card-limit ${!c.stackable ? 'is-unique' : ''}">${limitLabel}</span>
            <span class="buff-card-key">[${idx + 1}]</span>
          </div>
          <span class="buff-card-name">${c.name}</span>
          <span class="buff-card-desc">${c.shortDesc}</span>
        `;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (performance.now() - this.openedAtMs < 150) return;
          this.onPick(c.id);
        });
        this.rowEl.appendChild(btn);
      });
      this.element.classList.add('is-open');
    }

    const clamped = Math.max(0, Math.min(BUFF_SELECT_DURATION_SEC, remainingSec));
    const pct = (clamped / BUFF_SELECT_DURATION_SEC) * 100;
    this.timerLabelEl.textContent = `残り ${clamped.toFixed(1)} 秒`;
    this.timerLabelEl.classList.toggle('is-urgent', clamped <= 2.0);
    this.timerFillEl.style.width = `${pct}%`;
    this.timerFillEl.classList.toggle('is-urgent', clamped <= 2.0);
  }
}
