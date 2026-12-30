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

export interface StickVisualState {
  pointerId: number | null;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
  active: boolean;
  hasAimed: boolean;
  lastDirX: number;
  lastDirY: number;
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

  private moveStick: StickVisualState = {
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    active: false,
    hasAimed: false,
    lastDirX: 0,
    lastDirY: -1,
  };

  private aimStick: StickVisualState = {
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    active: false,
    hasAimed: false,
    lastDirX: 0,
    lastDirY: -1,
  };

  private readonly stickMaxRadius = 58;
  private readonly aimTapDeadzone = 14;
  private readonly aimTapMaxMs = 900;
  private aimDownTimeMs = 0;
  private aimMaxDragDist = 0;
  private lastAimDragEndMs = 0;
  private aimTransform: ((clientX: number, clientY: number) => Vec2) | null = null;
  private onStickVisual?: (move: StickVisualState, aim: StickVisualState) => void;
  private onToggleBagShortcut?: () => void;

  private moveZoneEl: HTMLElement | null = null;
  private aimZoneEl: HTMLElement | null = null;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: PointerEvent) => void;
  private boundMouseDown: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerCancel: (e: PointerEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;

  constructor(private readonly stageEl: HTMLElement) {
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundMouseMove = (e) => this.handleGlobalPointerMove(e);
    this.boundMouseDown = (e) => this.handleGlobalPointerDown(e);
    this.boundPointerUp = (e) => this.handleGlobalPointerUp(e, true);
    this.boundPointerCancel = (e) => this.handleGlobalPointerUp(e, false);
    this.boundContextMenu = (e) => e.preventDefault();
  }

  wasRecentAimDrag(windowMs = 280): boolean {
    return this.aimStick.hasAimed || performance.now() - this.lastAimDragEndMs < windowMs;
  }

  attach(
    aimTransform: (clientX: number, clientY: number) => Vec2,
    onStickVisual?: (move: StickVisualState, aim: StickVisualState) => void,
    onToggleBagShortcut?: () => void
  ): void {
    this.aimTransform = aimTransform;
    this.onStickVisual = onStickVisual;
    this.onToggleBagShortcut = onToggleBagShortcut;
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.stageEl.addEventListener('pointermove', this.boundMouseMove);
    this.stageEl.addEventListener('pointerdown', this.boundMouseDown);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerCancel);
    this.stageEl.addEventListener('contextmenu', this.boundContextMenu);
  }

  detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.stageEl.removeEventListener('pointermove', this.boundMouseMove);
    this.stageEl.removeEventListener('pointerdown', this.boundMouseDown);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerCancel);
    this.stageEl.removeEventListener('contextmenu', this.boundContextMenu);
    this.moveZoneEl = null;
    this.aimZoneEl = null;
    this.reset();
  }

  reset(): void {
    this.keys.clear();
    this.mouseDown = false;
    this.fireSubQueued = false;
    this.reloadQueued = false;
    this.toggleBagQueued = false;
    this.lastAimDragEndMs = 0;
    this.moveStick.pointerId = null;
    this.moveStick.active = false;
    this.moveStick.dx = 0;
    this.moveStick.dy = 0;
    this.moveStick.hasAimed = false;
    this.aimStick.pointerId = null;
    this.aimStick.active = false;
    this.aimStick.dx = 0;
    this.aimStick.dy = 0;
    this.aimStick.hasAimed = false;
    this.notifyStickVisual();
  }

  /**
   * Binds a floating Punicon zone covering an entire screen half (left = move, right = aim & fire).
   * Touch/pen anywhere in the zone spawns a floating elastic Punicon at the exact contact point.
   * Mouse dragging/tapping still works when started directly on the resting guide element.
   */
  bindFloatingPuniconZone(
    el: HTMLElement,
    side: 'move' | 'aim',
    toLogical: (clientX: number, clientY: number) => Vec2
  ): void {
    const stick = side === 'move' ? this.moveStick : this.aimStick;
    if (side === 'move') this.moveZoneEl = el;
    else this.aimZoneEl = el;

    el.addEventListener('pointerdown', (e) => {
      const target = e.target as HTMLElement | null;
      const isGuide = Boolean(target?.closest('.punicon-rest-guide'));
      if (target?.closest('[data-ui-block="true"]')) return;

      // Allow mouse drag/tap only on the resting guide ring; otherwise let PC mouse aim/fire work
      if (e.pointerType === 'mouse' && (!isGuide || e.button !== 0)) return;

      e.preventDefault();
      e.stopPropagation();
      if (stick.pointerId !== null) return;

      const lp = toLogical(e.clientX, e.clientY);
      stick.pointerId = e.pointerId;
      stick.originX = lp.x;
      stick.originY = lp.y;
      stick.dx = 0;
      stick.dy = 0;
      stick.active = true;
      stick.hasAimed = false;

      if (side === 'aim') {
        this.mouseActive = false;
        this.aimDownTimeMs = performance.now();
        this.aimMaxDragDist = 0;
      }

      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events; window pointerup/pointercancel still closes the stick
      }
      this.notifyStickVisual();
    });

    el.addEventListener('pointermove', (e) => {
      if (stick.pointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      const lp = toLogical(e.clientX, e.clientY);
      if (side === 'aim') {
        const d = Math.hypot(lp.x - stick.originX, lp.y - stick.originY);
        if (d > this.aimMaxDragDist) this.aimMaxDragDist = d;
      }
      this.updateStickDelta(stick, lp.x, lp.y, side === 'aim' ? this.aimTapDeadzone : 8);
      this.notifyStickVisual();
    });
  }

  private finishStick(side: 'move' | 'aim', e: PointerEvent, allowTapReload: boolean): void {
    const stick = side === 'move' ? this.moveStick : this.aimStick;
    if (stick.pointerId !== e.pointerId) return;

    const zoneEl = side === 'move' ? this.moveZoneEl : this.aimZoneEl;
    if (zoneEl) {
      try {
        if (zoneEl.hasPointerCapture(e.pointerId)) {
          zoneEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release failure
      }
    }

    if (side === 'aim') {
      const elapsed = performance.now() - this.aimDownTimeMs;
      const didDrag = stick.hasAimed || this.aimMaxDragDist > this.aimTapDeadzone;
      if (didDrag) {
        this.lastAimDragEndMs = performance.now();
      }
      const trigger =
        allowTapReload &&
        !stick.hasAimed &&
        this.aimMaxDragDist <= this.aimTapDeadzone + 2 &&
        elapsed <= this.aimTapMaxMs;
      if (trigger) {
        this.reloadQueued = true;
      }
    }

    stick.pointerId = null;
    stick.active = false;
    stick.dx = 0;
    stick.dy = 0;
    stick.hasAimed = false;
    this.notifyStickVisual();
  }

  queueSubWeapon(): void {
    this.fireSubQueued = true;
  }

  queueReload(): void {
    this.reloadQueued = true;
  }

  private updateStickDelta(
    stick: StickVisualState,
    lx: number,
    ly: number,
    deadzone: number
  ): void {
    const rawX = lx - stick.originX;
    const rawY = ly - stick.originY;
    const dist = Math.hypot(rawX, rawY);
    if (dist > this.stickMaxRadius) {
      stick.dx = (rawX / dist) * this.stickMaxRadius;
      stick.dy = (rawY / dist) * this.stickMaxRadius;
    } else {
      stick.dx = rawX;
      stick.dy = rawY;
    }
    if (dist > deadzone) {
      stick.hasAimed = true;
      stick.lastDirX = rawX / dist;
      stick.lastDirY = rawY / dist;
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
    if (target?.closest('.punicon-rest-guide')) return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.mouseActive = true;
    if (e.button === 0) {
      this.mouseDown = true;
    } else if (e.button === 2) {
      this.fireSubQueued = true;
    }
  }

  private handleGlobalPointerUp(e: PointerEvent, allowTapReload: boolean): void {
    this.finishStick('move', e, false);
    this.finishStick('aim', e, allowTapReload);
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
      if (mag > this.aimTapDeadzone) {
        aimDir = { x: this.aimStick.dx / mag, y: this.aimStick.dy / mag };
        firing = true;
      } else if (this.aimStick.hasAimed) {
        aimDir = { x: this.aimStick.lastDirX, y: this.aimStick.lastDirY };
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
