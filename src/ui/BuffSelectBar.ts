import type { BuffDefinition, BuffId } from '../shared/types';

export class BuffSelectBar {
  readonly element: HTMLDivElement;
  private rowEl: HTMLDivElement;
  private currentKey = '';

  constructor(private readonly onPick: (id: BuffId) => void) {
    this.element = document.createElement('div');
    this.element.className = 'buff-select-bar';
    this.element.setAttribute('data-interactive', 'true');
    this.element.setAttribute('data-ui-block', 'true');
    this.element.innerHTML = `
      <div class="buff-select-header">ENHANCEMENT TRIGGER — 強化バフを1つ選択（移動・射撃しながらタップ可）</div>
      <div class="buff-choice-row"></div>
    `;
    this.rowEl = this.element.querySelector('.buff-choice-row') as HTMLDivElement;
  }

  update(choices: BuffDefinition[] | null): void {
    if (!choices || choices.length === 0) {
      if (this.currentKey !== '') {
        this.currentKey = '';
        this.element.classList.remove('is-open');
        this.rowEl.innerHTML = '';
      }
      return;
    }
    const key = choices.map((c) => c.id).join('|');
    if (key === this.currentKey) return;
    this.currentKey = key;

    this.rowEl.innerHTML = '';
    for (const c of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `buff-choice-card ${c.rarity === 'rare' ? 'is-rare' : ''}`;
      btn.dataset.buffId = c.id;
      btn.innerHTML = `
        <span class="buff-card-badge">${c.badge}</span>
        <span class="buff-card-name">${c.name}</span>
        <span class="buff-card-desc">${c.shortDesc}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onPick(c.id);
      });
      this.rowEl.appendChild(btn);
    }
    this.element.classList.add('is-open');
  }
}
