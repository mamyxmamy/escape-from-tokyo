import type { Vec2 } from '../shared/types';

export interface InputSnapshot {
  moveX: number;
  moveY: number;
  aimDir: Vec2 | null;
  aimWorldTarget: Vec2 | null;
  firing: boolean;
  fireSubQueued: boolean;
  reloadQueued: boolean;
  toggleBagQueued: boolean;
}

interface StickState {
  pointerId: number | null;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
  active: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private mouseClientX = 0;
  private mouseClientY = 0;
  private mouseDown = false;
  private mouseActive = false;

  private fireSubQueued = false;
  private reloadQueued = false;
  private toggleBagQueued = false;

  private moveStick: StickState = {
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    active: false,
  };

  private aimStick: StickState = {
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    active: false,
  };

  private readonly stickMaxRadius = 48;
  private aimTransform: ((clientX: number, clientY: number) => Vec2) | null = null;
  private onStickVisual?: (move: StickState, aim: StickState) => void;
  private onToggleBagShortcut?: () => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: PointerEvent) => void;
  private boundMouseDown: (e: PointerEvent) => void;
  private boundMouseUp: (e: PointerEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;

  constructor(private readonly stageEl: HTMLElement) {
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundMouseMove = (e) => this.handleGlobalPointerMove(e);
    this.boundMouseDown = (e) => this.handleGlobalPointerDown(e);
    this.boundMouseUp = (e) => this.handleGlobalPointerUp(e);
    this.boundContextMenu = (e) => e.preventDefault();
  }

  attach(
    aimTransform: (clientX: number, clientY: number) => Vec2,
    onStickVisual?: (move: StickState, aim: StickState) => void,
    onToggleBagShortcut?: () => void
  ): void {
    this.aimTransform = aimTransform;
    this.onStickVisual = onStickVisual;
    this.onToggleBagShortcut = onToggleBagShortcut;
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.stageEl.addEventListener('pointermove', this.boundMouseMove);
    this.stageEl.addEventListener('pointerdown', this.boundMouseDown);
    window.addEventListener('pointerup', this.boundMouseUp);
    window.addEventListener('pointercancel', this.boundMouseUp);
    this.stageEl.addEventListener('contextmenu', this.boundContextMenu);
  }

  detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.stageEl.removeEventListener('pointermove', this.boundMouseMove);
    this.stageEl.removeEventListener('pointerdown', this.boundMouseDown);
    window.removeEventListener('pointerup', this.boundMouseUp);
    window.removeEventListener('pointercancel', this.boundMouseUp);
    this.stageEl.removeEventListener('contextmenu', this.boundContextMenu);
    this.reset();
  }

  reset(): void {
    this.keys.clear();
    this.mouseDown = false;
    this.fireSubQueued = false;
    this.reloadQueued = false;
    this.toggleBagQueued = false;
    this.moveStick.pointerId = null;
    this.moveStick.active = false;
    this.moveStick.dx = 0;
    this.moveStick.dy = 0;
    this.aimStick.pointerId = null;
    this.aimStick.active = false;
    this.aimStick.dx = 0;
    this.aimStick.dy = 0;
    this.notifyStickVisual();
  }

  bindMoveStickZone(el: HTMLElement): void {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.moveStick.pointerId !== null) return;
      el.setPointerCapture(e.pointerId);
      const rect = el.getBoundingClientRect();
      this.moveStick.pointerId = e.pointerId;
      this.moveStick.originX = rect.left + rect.width / 2;
      this.moveStick.originY = rect.top + rect.height / 2;
      this.moveStick.active = true;
      this.updateStickDelta(this.moveStick, e.clientX, e.clientY);
      this.notifyStickVisual();
    });
    el.addEventListener('pointermove', (e) => {
      if (this.moveStick.pointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      this.updateStickDelta(this.moveStick, e.clientX, e.clientY);
      this.notifyStickVisual();
    });
    const endStick = (e: PointerEvent) => {
      if (this.moveStick.pointerId !== e.pointerId) return;
      e.stopPropagation();
      this.moveStick.pointerId = null;
      this.moveStick.active = false;
      this.moveStick.dx = 0;
      this.moveStick.dy = 0;
      this.notifyStickVisual();
    };
    el.addEventListener('pointerup', endStick);
    el.addEventListener('pointercancel', endStick);
  }

  bindAimStickZone(el: HTMLElement): void {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.aimStick.pointerId !== null) return;
      el.setPointerCapture(e.pointerId);
      const rect = el.getBoundingClientRect();
      this.aimStick.pointerId = e.pointerId;
      this.aimStick.originX = rect.left + rect.width / 2;
      this.aimStick.originY = rect.top + rect.height / 2;
      this.aimStick.active = true;
      this.mouseActive = false;
      this.updateStickDelta(this.aimStick, e.clientX, e.clientY);
      this.notifyStickVisual();
    });
    el.addEventListener('pointermove', (e) => {
      if (this.aimStick.pointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      this.updateStickDelta(this.aimStick, e.clientX, e.clientY);
      this.notifyStickVisual();
    });
    const endStick = (e: PointerEvent) => {
      if (this.aimStick.pointerId !== e.pointerId) return;
      e.stopPropagation();
      this.aimStick.pointerId = null;
      this.aimStick.active = false;
      this.aimStick.dx = 0;
      this.aimStick.dy = 0;
      this.notifyStickVisual();
    };
    el.addEventListener('pointerup', endStick);
    el.addEventListener('pointercancel', endStick);
  }

  queueSubWeapon(): void {
    this.fireSubQueued = true;
  }

  queueReload(): void {
    this.reloadQueued = true;
  }

  private updateStickDelta(stick: StickState, clientX: number, clientY: number): void {
    const rawX = clientX - stick.originX;
    const rawY = clientY - stick.originY;
    const dist = Math.hypot(rawX, rawY);
    if (dist > this.stickMaxRadius) {
      stick.dx = (rawX / dist) * this.stickMaxRadius;
      stick.dy = (rawY / dist) * this.stickMaxRadius;
    } else {
      stick.dx = rawX;
      stick.dy = rawY;
    }
  }

  private notifyStickVisual(): void {
    this.onStickVisual?.(this.moveStick, this.aimStick);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Tab'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (e.repeat) return;
    if (code === 'KeyR') this.reloadQueued = true;
    if (code === 'KeyE' || code === 'KeyQ') this.fireSubQueued = true;
    if (code === 'KeyB' || code === 'Tab') {
      this.toggleBagQueued = true;
      this.onToggleBagShortcut?.();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleGlobalPointerMove(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.mouseActive = true;
  }

  private handleGlobalPointerDown(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-ui-block="true"]')) return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.mouseActive = true;
    if (e.button === 0) {
      this.mouseDown = true;
    } else if (e.button === 2) {
      this.fireSubQueued = true;
    }
  }

  private handleGlobalPointerUp(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button === 0) {
      this.mouseDown = false;
    }
  }

  consumeSnapshot(): InputSnapshot {
    let moveX = 0;
    let moveY = 0;

    if (this.moveStick.active) {
      const mag = Math.hypot(this.moveStick.dx, this.moveStick.dy);
      if (mag > 6) {
        moveX = this.moveStick.dx / this.stickMaxRadius;
        moveY = this.moveStick.dy / this.stickMaxRadius;
      }
    } else {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;
      const mag = Math.hypot(moveX, moveY);
      if (mag > 1) {
        moveX /= mag;
        moveY /= mag;
      }
    }

    let aimDir: Vec2 | null = null;
    let aimWorldTarget: Vec2 | null = null;
    let firing = this.mouseDown || this.keys.has('Space');

    if (this.aimStick.active) {
      const mag = Math.hypot(this.aimStick.dx, this.aimStick.dy);
      if (mag > 8) {
        aimDir = { x: this.aimStick.dx / mag, y: this.aimStick.dy / mag };
        firing = true;
      }
    } else if (this.mouseActive && this.aimTransform) {
      aimWorldTarget = this.aimTransform(this.mouseClientX, this.mouseClientY);
    }

    const snap: InputSnapshot = {
      moveX,
      moveY,
      aimDir,
      aimWorldTarget,
      firing,
      fireSubQueued: this.fireSubQueued,
      reloadQueued: this.reloadQueued,
      toggleBagQueued: this.toggleBagQueued,
    };

    this.fireSubQueued = false;
    this.reloadQueued = false;
    this.toggleBagQueued = false;
    return snap;
  }
}
