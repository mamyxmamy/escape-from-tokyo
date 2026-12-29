export interface ViewportSize {
  width: number;
  height: number;
  scale: number;
  isPortrait: boolean;
}

type ResizeListener = (size: ViewportSize) => void;

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

class ViewportManager {
  private size: ViewportSize = { width: 1280, height: 720, scale: 1, isPortrait: false };
  private listeners = new Set<ResizeListener>();
  private boundUpdate: () => void;

  constructor() {
    this.boundUpdate = () => this.recompute();
  }

  init(): void {
    this.recompute();
    window.addEventListener('resize', this.boundUpdate);
    window.addEventListener('orientationchange', () => {
      setTimeout(this.boundUpdate, 60);
      setTimeout(this.boundUpdate, 220);
    });
    document.addEventListener('fullscreenchange', this.boundUpdate);
    document.addEventListener('webkitfullscreenchange', this.boundUpdate);
    window.visualViewport?.addEventListener('resize', this.boundUpdate);
  }

  getSize(): ViewportSize {
    return this.size;
  }

  onChange(cb: ResizeListener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  recompute(): void {
    const vv = window.visualViewport;
    const vw = Math.max(320, Math.round(vv?.width ?? window.innerWidth));
    const vh = Math.max(320, Math.round(vv?.height ?? window.innerHeight));
    const isPortrait = vh > vw;

    let width: number;
    let height: number;
    let scale: number;

    if (vw >= vh) {
      height = 720;
      width = Math.max(900, Math.round(720 * (vw / vh)));
      scale = vh / 720;
    } else {
      width = 720;
      height = Math.max(900, Math.round(720 * (vh / vw)));
      scale = vw / 720;
    }

    // If aspect ratio was clamped (e.g. near-square), fit cleanly without black bars
    const root = document.documentElement;
    root.style.setProperty('--stage-w', `${width}px`);
    root.style.setProperty('--stage-h', `${height}px`);
    root.style.setProperty('--stage-scale', String(scale));
    root.style.setProperty('--is-portrait', isPortrait ? '1' : '0');

    this.size = { width, height, scale, isPortrait };
    for (const cb of this.listeners) {
      cb(this.size);
    }
  }

  isFullscreen(): boolean {
    const doc = document as FullscreenDocument;
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  tryRequestFullscreen(): void {
    if (this.isFullscreen()) return;
    try {
      const el = document.documentElement as FullscreenElement;
      if (typeof el.requestFullscreen === 'function') {
        const res = el.requestFullscreen();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted browsers / iframes
    }
  }

  toggleFullscreen(): void {
    const doc = document as FullscreenDocument;
    try {
      if (this.isFullscreen()) {
        if (typeof doc.exitFullscreen === 'function') {
          const res = doc.exitFullscreen();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          doc.webkitExitFullscreen();
        }
      } else {
        this.tryRequestFullscreen();
      }
    } catch {
      // Ignore fullscreen errors
    }
  }
}

export const viewportManager = new ViewportManager();
