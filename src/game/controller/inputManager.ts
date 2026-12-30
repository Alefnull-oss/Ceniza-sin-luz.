import { PHYSICS } from '../physics';
import type { ControllerContext } from './types';

export interface InputActions {
  toggleMute: () => void;
  startNewGame: () => void;
  dismissOverlays: () => void;
  advanceDialogue: () => void;
  closeMap: () => void;
  closeInventory: () => void;
  closeShop: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  toggleMap: () => void;
  toggleInventory: () => void;
  retryFromCheckpoint: () => void;
}

export type TouchAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'slash'
  | 'dash'
  | 'dive'
  | 'heal'
  | 'interact';

export class InputManager {
  private keysHeld = new Set<string>();
  private touchHeld = new Set<string>();
  private ctx: ControllerContext;
  private actions: InputActions;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, ctx: ControllerContext, actions: InputActions) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.actions = actions;
  }

  public bind(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.clear);
    document.addEventListener('visibilitychange', this.clear);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
  }

  public unbind(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.clear);
    document.removeEventListener('visibilitychange', this.clear);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  public clear = (): void => {
    this.keysHeld.clear();
    this.touchHeld.clear();
    this.ctx.analogX = 0;
    this.ctx.jumpWasHeld = false;
  };

  public isHeld = (...codes: string[]): boolean => {
    for (const c of codes) {
      if (this.keysHeld.has(c) || this.touchHeld.has(c)) return true;
    }
    return false;
  };

  public setAnalogMove(x: number): void {
    this.ctx.analogX = Math.max(-1, Math.min(1, x));
  }

  public setTouchInput(action: TouchAction, pressed: boolean): void {
    this.ctx.audio.unlock();
    if (pressed) {
      this.touchHeld.add(action);
      if (action === 'jump') this.ctx.player.jumpBufferTimer = PHYSICS.jumpBufferDuration;
      if (action === 'slash') this.ctx.player.slashBufferTimer = PHYSICS.slashBufferDuration;
      if (action === 'dash') this.ctx.player.dashBufferTimer = PHYSICS.dashBufferDuration;
      if (action === 'dive') this.ctx.player.diveBufferTimer = 0.14;
      if (action === 'interact' && this.ctx.nearbyInteractable) this.ctx.nearbyInteractable.action();
    } else {
      this.touchHeld.delete(action);
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.ctx.audio.unlock();
    if (
      this.ctx.phase !== 'playing' ||
      this.ctx.activeLore ||
      this.ctx.activeDialogue ||
      this.ctx.activeDiscovery ||
      this.ctx.mapOpen ||
      this.ctx.inventoryOpen ||
      this.ctx.shopOpen ||
      this.ctx.player.sitState === 'waiting' ||
      this.ctx.player.sitState === 'sittingDown'
    ) return;
    if (e.button === 0) {
      this.ctx.player.slashBufferTimer = PHYSICS.slashBufferDuration;
    } else if (e.button === 2 && this.ctx.player.hasDash) {
      this.ctx.player.dashBufferTimer = PHYSICS.dashBufferDuration;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.ctx.audio.unlock();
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

    if (
      code === 'KeyM' &&
      (this.ctx.phase === 'title' || this.ctx.phase === 'intro' || this.ctx.phase === 'playing')
    ) {
      this.actions.toggleMute();
      return;
    }

    if (this.ctx.phase === 'intro') {
      return;
    }

    if (this.ctx.phase === 'title') {
      if (code === 'Enter' || code === 'Space') this.actions.startNewGame();
      return;
    }

    if (this.ctx.activeDialogue) {
      if (code === 'Escape') {
        this.actions.dismissOverlays();
        return;
      }
      if (code === 'KeyE' || code === 'Enter' || code === 'Space') {
        this.actions.advanceDialogue();
      }
      return;
    }

    if (this.ctx.activeLore || this.ctx.activeDiscovery) {
      if (code === 'Escape' || code === 'KeyE' || code === 'Enter' || code === 'Space') {
        this.actions.dismissOverlays();
      }
      return;
    }

    // Merchant's shop: only Escape closes it; the panel's own buttons take Enter/Space
    if (this.ctx.shopOpen) {
      if (code === 'Escape') this.actions.closeShop();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (
        this.ctx.inventoryOpen ||
        this.ctx.player.sitState === 'waiting' ||
        this.ctx.player.sitState === 'sittingDown'
      ) {
        this.actions.closeInventory();
        return;
      }
      if (this.ctx.mapOpen) {
        this.actions.closeMap();
        return;
      }
      if (this.ctx.phase === 'playing') this.actions.pauseGame();
      else if (this.ctx.phase === 'paused') this.actions.resumeGame();
      return;
    }

    if (code === 'Tab' && this.ctx.phase === 'playing') {
      this.actions.toggleMap();
      return;
    }

    if (code === 'KeyI' && this.ctx.phase === 'playing') {
      this.actions.toggleInventory();
      return;
    }

    if (this.ctx.phase === 'gameover') {
      if (code === 'Enter' || code === 'Space') this.actions.retryFromCheckpoint();
      return;
    }

    if (this.ctx.phase !== 'playing') return;

    const repeat = this.keysHeld.has(code);
    this.keysHeld.add(code);

    if (!repeat) {
      if (code === 'Space' || code === 'KeyZ') {
        this.ctx.player.jumpBufferTimer = PHYSICS.jumpBufferDuration;
      }
      if (code === 'KeyJ' || code === 'KeyX') {
        this.ctx.player.slashBufferTimer = PHYSICS.slashBufferDuration;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK' || code === 'KeyC') {
        const downNow = this.isHeld('KeyS', 'ArrowDown', 'down');
        if (downNow && !this.ctx.player.grounded && this.ctx.player.diveCooldown <= 0) {
          this.ctx.player.diveBufferTimer = 0.12;
        } else {
          this.ctx.player.dashBufferTimer = PHYSICS.dashBufferDuration;
        }
      }
      if ((code === 'KeyV' || code === 'KeyF') && !this.ctx.player.grounded && this.ctx.player.diveCooldown <= 0) {
        this.ctx.player.diveBufferTimer = 0.12;
      }
      if (code === 'KeyE' && this.ctx.nearbyInteractable) {
        this.ctx.nearbyInteractable.action();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };
}
