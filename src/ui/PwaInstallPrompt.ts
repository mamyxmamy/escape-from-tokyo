import { viewportManager } from '../core/ViewportManager';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export class PwaInstallPrompt {
  private container: HTMLDivElement | null = null;
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isStandalone = false;
  private isIos = false;
  private initialized = false;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const nav = navigator as Navigator & { standalone?: boolean };
    this.isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      nav.standalone === true;

    const ua = navigator.userAgent || '';
    this.isIos =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      if (!this.isStandalone && this.container?.classList.contains('is-open')) {
        this.render();
      }
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.isStandalone = true;
      this.hideCard();
    });

    const el = document.createElement('div');
    el.id = 'pwa-recommend-card';
    el.className = 'pwa-recommend-overlay';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'PWAインストール推奨');
    document.body.appendChild(el);
    this.container = el;

    if (!this.isStandalone) {
      this.render();
      this.container.classList.add('is-open');
    }
  }

  open(): void {
    if (!this.container) this.init();
    if (!this.container) return;
    this.render();
    this.container.classList.add('is-open');
  }

  hideCard(): void {
    this.container?.classList.remove('is-open');
  }

  private render(): void {
    if (!this.container) return;

    const canNativeInstall = Boolean(this.deferredPrompt);
    const guideText = this.isStandalone
      ? '現在 PWA（全画面アプリモード）で起動中です。'
      : canNativeInstall
        ? '下のボタンを押すとホーム画面にアプリとして追加でき、次回からアドレスバー無し・最大化で起動できます。'
        : this.isIos
          ? 'Safari の共有ボタン［↑］→「ホーム画面に追加」をタップして起動してください。'
          : 'ブラウザメニュー（⋮ 等）→「ホーム画面に追加 / アプリをインストール」から PWA 化できます。';

    this.container.innerHTML = `
      <div class="pwa-recommend-card">
        <div class="pwa-card-top">
          <div>
            <div class="pwa-card-title">📲 PWA（ホーム画面に追加）でのプレイを推奨</div>
            <div class="pwa-card-desc">
              ブラウザのアドレスバーを消し、端末画面を最大化した全画面アプリとして快適にマルチタッチ操作できます。
            </div>
          </div>
          <button id="btn-pwa-dismiss" class="pwa-btn pwa-btn--dismiss" type="button">
            このままブラウザでプレイ ✕
          </button>
        </div>
        <div class="pwa-card-guide">${guideText}</div>
        <div class="pwa-card-actions">
          ${
            canNativeInstall
              ? `<button id="btn-pwa-install" class="pwa-btn pwa-btn--install" type="button">
                   アプリとしてインストール（PWA化）
                 </button>`
              : ''
          }
          <button id="btn-pwa-fullscreen" class="pwa-btn pwa-btn--fullscreen" type="button">
            ⛶ 今すぐ全画面表示
          </button>
        </div>
      </div>
    `;

    this.container.querySelector('#btn-pwa-dismiss')?.addEventListener('click', () => {
      this.hideCard();
    });

    this.container.querySelector('#btn-pwa-fullscreen')?.addEventListener('click', () => {
      viewportManager.tryRequestFullscreen();
      this.hideCard();
    });

    this.container.querySelector('#btn-pwa-install')?.addEventListener('click', async () => {
      if (!this.deferredPrompt) return;
      try {
        await this.deferredPrompt.prompt();
        const choice = await this.deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          this.hideCard();
        }
      } catch {
        // Ignore prompt errors
      }
      this.deferredPrompt = null;
      this.render();
    });
  }
}

export const pwaInstallPrompt = new PwaInstallPrompt();
