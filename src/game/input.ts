import { InputAction, InputSnapshot } from './types';

const KEY_TO_ACTION: Record<string, InputAction> = {
  ArrowUp: 'thrustUp',
  KeyW: 'thrustUp',
  ArrowDown: 'thrustDown',
  KeyS: 'thrustDown',
  ArrowLeft: 'thrustLeft',
  KeyA: 'thrustLeft',
  ArrowRight: 'thrustRight',
  KeyD: 'thrustRight',
  Space: 'stabilize',
  KeyR: 'restart',
  Escape: 'pause',
  KeyP: 'pause',
};

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

const FLIGHT_ACTIONS = new Set<InputAction>([
  'thrustUp',
  'thrustDown',
  'thrustLeft',
  'thrustRight',
  'stabilize',
]);

type ActionCallback = (action: InputAction, code: string) => void;

/**
 * Centralized input manager for keyboard and pointer tracking.
 * Captures flight keys only while gameplay is active so menus, instructions,
 * settings, pause, and outcome dialogs retain normal keyboard scrolling.
 */
export class InputManager {
  private pressedKeys = new Set<string>();
  private pointerX = 0;
  private pointerY = 0;
  private pointerActive = false;
  private onActionPressedListeners = new Set<ActionCallback>();
  private attached = false;
  private flightControlsActive = false;

  public attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    window.addEventListener('blur', this.handleWindowBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  public detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('blur', this.handleWindowBlur);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.pressedKeys.clear();
  }

  /**
   * Flushes any currently held keys so transitions between menu and gameplay
   * never leave stale movement input active.
   */
  public clear(): void {
    this.pressedKeys.clear();
  }

  /**
   * Enables or disables flight-key capture (movement/stabilize preventDefault & latching).
   * Discrete menu/overlay keys (Esc, P, R) remain handled in every state.
   */
  public setFlightControlsActive(active: boolean): void {
    this.flightControlsActive = active;
    if (!active) {
      this.pressedKeys.clear();
    }
  }

  public onActionPressed(callback: ActionCallback): () => void {
    this.onActionPressedListeners.add(callback);
    return () => {
      this.onActionPressedListeners.delete(callback);
    };
  }

  public getSnapshot(): InputSnapshot {
    const actions: Record<InputAction, boolean> = {
      thrustUp: false,
      thrustDown: false,
      thrustLeft: false,
      thrustRight: false,
      stabilize: false,
      restart: false,
      pause: false,
    };

    for (const code of this.pressedKeys) {
      const action = KEY_TO_ACTION[code];
      if (action) {
        actions[action] = true;
      }
    }

    return {
      actions,
      pointerX: this.pointerX,
      pointerY: this.pointerY,
      pointerActive: this.pointerActive,
    };
  }

  private isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      target.isContentEditable
    );
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    // Ignore OS/browser modifier shortcuts (e.g. Ctrl+R, Cmd+P, Alt+ArrowLeft, Cmd+D)
    // so they never hijack shortcuts, trigger unintended game actions, or latch stuck keys.
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const isRangeInput =
      event.target instanceof HTMLInputElement && event.target.type === 'range';
    const isButton = event.target instanceof HTMLButtonElement;
    const action = KEY_TO_ACTION[event.code];
    const isFlightAction = action !== undefined && FLIGHT_ACTIONS.has(action);

    if (
      this.flightControlsActive &&
      PREVENT_DEFAULT_CODES.has(event.code) &&
      !this.isEditableTarget(event.target)
    ) {
      // Allow Space on focused buttons so keyboard accessibility remains intact.
      if (!(event.code === 'Space' && isButton)) {
        event.preventDefault();
      }
    }

    if (this.isEditableTarget(event.target) && !isRangeInput) {
      return;
    }

    if (isFlightAction && (!this.flightControlsActive || (event.code === 'Space' && isButton))) {
      return;
    }

    const wasPressed = this.pressedKeys.has(event.code);
    this.pressedKeys.add(event.code);

    if (!wasPressed && !event.repeat && action) {
      for (const listener of this.onActionPressedListeners) {
        listener(action, event.code);
      }
    }
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.pointerX = (event.clientX / w) * 2 - 1;
    this.pointerY = (event.clientY / h) * 2 - 1;
    this.pointerActive = true;
  };

  private handlePointerLeave = (): void => {
    this.pointerActive = false;
  };

  private handleWindowBlur = (): void => {
    this.pressedKeys.clear();
    this.pointerActive = false;
  };

  private handleVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.hidden) {
      this.pressedKeys.clear();
      this.pointerActive = false;
    }
  };
}
