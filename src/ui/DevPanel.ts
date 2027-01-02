import { soundManager } from '../audio/SoundManager';

export interface DevPanelActions {
  skipToExtraction: () => void;
  forceBuff: () => void;
  spawnHighTierCrate: () => void;
  spawnLungeTest: () => void;
  triggerTrainPass: () => void;
  toggleRoofBlend: () => boolean;
  initialRoofBlend: boolean;
  forceDown: () => void;
}

export class DevPanel {
  readonly element: HTMLDivElement;
  private dropdown: HTMLDivElement;
  private roofBlendBtn: HTMLButtonElement;
  private isOpen = false;

  constructor(actions: DevPanelActions) {
    this.element = document.createElement('div');
    this.element.className = 'dev-menu-anchor';
    this.element.setAttribute('data-interactive', 'true');
    this.element.setAttribute('data-ui-block', 'true');
    this.element.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });

    this.element.innerHTML = `
      <button id="btn-dev-toggle" class="dev-toggle-btn" type="button">[DEV]</button>
      <div class="dev-dropdown" id="dev-dropdown">
        <button id="dev-skip-extract" class="dev-action-btn" type="button">
          ▶ 回収フェーズへ即スキップ
        </button>
        <button id="dev-force-buff" class="dev-action-btn" type="button">
          ◆ 3択バフ強制出現
        </button>
        <button id="dev-spawn-crate" class="dev-action-btn" type="button">
          ■ 高ティア箱スポーン（紫〜金）
        </button>
        <button id="dev-lunge-test" class="dev-action-btn" type="button">
          ⚡ 敵突進テスト（walker/runner/riot）
        </button>
        <button id="dev-train-pass" class="dev-action-btn" type="button">
          電車通過テスト
        </button>
        <button id="dev-roof-blend" class="dev-action-btn" type="button">
          屋上透過: ${actions.initialRoofBlend ? 'ON' : 'OFF'}
        </button>
        <button id="dev-force-down" class="dev-action-btn dev-action-btn--danger" type="button">
          ▼ 自キャラ即ダウン（フルトン検証）
        </button>
      </div>
    `;

    this.dropdown = this.element.querySelector('#dev-dropdown') as HTMLDivElement;
    this.roofBlendBtn = this.element.querySelector('#dev-roof-blend') as HTMLButtonElement;
    const toggle = this.element.querySelector('#btn-dev-toggle') as HTMLButtonElement;
    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlock();
      soundManager.playUiClick();
      this.isOpen = !this.isOpen;
      this.dropdown.classList.toggle('is-open', this.isOpen);
    });

    const bind = (selector: string, fn: () => void) => {
      this.element.querySelector(selector)?.addEventListener('click', (e) => {
        e.stopPropagation();
        soundManager.unlock();
        fn();
        this.isOpen = false;
        this.dropdown.classList.remove('is-open');
      });
    };

    bind('#dev-skip-extract', actions.skipToExtraction);
    bind('#dev-force-buff', actions.forceBuff);
    bind('#dev-spawn-crate', actions.spawnHighTierCrate);
    bind('#dev-lunge-test', actions.spawnLungeTest);
    bind('#dev-train-pass', actions.triggerTrainPass);
    bind('#dev-roof-blend', () => {
      const enabled = actions.toggleRoofBlend();
      this.roofBlendBtn.textContent = `屋上透過: ${enabled ? 'ON' : 'OFF'}`;
    });
    bind('#dev-force-down', actions.forceDown);
  }
}
