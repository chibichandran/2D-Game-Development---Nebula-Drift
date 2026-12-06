import { AudioManager, SoundEffectType } from './audio';
import { CurrentField } from './currents';
import { InputManager } from './input';
import { PlayerShip } from './player';
import { NebulaRenderer } from './renderer';
import { loadAudioSettings, saveAudioSettings } from './storage';
import {
  AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  GameState,
  GameplayStatus,
  PlayBounds,
  ViewportSize,
} from './types';

type StateListener = (state: GameState) => void;
type SettingsListener = (settings: AudioSettings, persisted: boolean) => void;
type GameplayListener = (status: GameplayStatus) => void;

const MAX_DELTA_SECONDS = 0.05; // Clamp to 50ms to prevent spikes after tab switches
const MAX_DPR = 2;

function computePlayBounds(viewport: ViewportSize): PlayBounds {
  const padX = Math.max(14, Math.min(28, Math.floor(viewport.width * 0.025)));
  const top = viewport.width < 640 ? 64 : 70;
  const bottomPad = viewport.width < 640 ? 44 : 48;
  const right = Math.max(padX + 120, viewport.width - padX);
  const bottom = Math.max(top + 120, viewport.height - bottomPad);
  return {
    left: padX,
    top,
    right,
    bottom,
    width: right - padX,
    height: bottom - top,
  };
}

/**
 * Core GameEngine coordinating the HTML5 Canvas animation loop, DPR-aware resizing,
 * state machine, input manager, audio system, player ship, and invisible nebula currents.
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private renderer: NebulaRenderer;
  private input: InputManager;
  private audio: AudioManager;
  private currents: CurrentField;
  private player: PlayerShip;

  private state: GameState = 'MAIN_MENU';
  private settings: AudioSettings;
  private settingsPersisted: boolean;

  private stateListeners = new Set<StateListener>();
  private settingsListeners = new Set<SettingsListener>();
  private gameplayListeners = new Set<GameplayListener>();

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private gameplayElapsed = 0;
  private wasInCurrent = false;
  private lastZoneId: string | null = null;
  private running = false;
  private resizeObserver: ResizeObserver | null = null;
  private detachInputAction: (() => void) | null = null;

  private viewport: ViewportSize = {
    width: 1280,
    height: 720,
    dpr: 1,
  };
  private playBounds: PlayBounds = computePlayBounds(this.viewport);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });

    const loaded = loadAudioSettings();
    this.settings = loaded.settings;
    this.settingsPersisted = loaded.persisted;

    this.renderer = new NebulaRenderer();
    this.input = new InputManager();
    this.audio = new AudioManager(this.settings);
    this.currents = new CurrentField();
    this.player = new PlayerShip();
  }

  public start(): void {
    if (this.running) return;
    this.running = true;

    this.input.attach();
    this.detachInputAction = this.input.onActionPressed((action) => {
      if (action === 'pause' && this.state !== 'MAIN_MENU') {
        this.playSfx('back');
        this.setState('MAIN_MENU');
      } else if (action === 'restart' && this.state === 'PLAYING') {
        this.restartGameplay();
      }
    });

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointerdown', this.handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', this.handleFirstGesture, { once: true, passive: true });

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    this.handleResize();
    this.player.reset(this.playBounds);
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('keydown', this.handleFirstGesture);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.detachInputAction) {
      this.detachInputAction();
      this.detachInputAction = null;
    }

    this.input.detach();
    this.renderer.destroy();
    this.audio.destroy();
    this.stateListeners.clear();
    this.settingsListeners.clear();
    this.gameplayListeners.clear();
  }

  public getState(): GameState {
    return this.state;
  }

  public setState(next: GameState): void {
    if (this.state === next) return;
    const prev = this.state;
    this.state = next;

    // Clear held keyboard inputs on every state change so movement never sticks
    // or continues in the background on menu/settings/guide screens.
    this.input.clear();

    if (next === 'PLAYING') {
      this.resetShipState();
    } else if (prev === 'PLAYING') {
      this.resetShipState();
    }

    for (const listener of this.stateListeners) {
      listener(this.state);
    }
  }

  public restartGameplay(): void {
    if (this.state !== 'PLAYING') return;
    this.input.clear();
    this.resetShipState();
    this.audio.playSfx('reset');
  }

  public subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeGameplay(listener: GameplayListener): () => void {
    this.gameplayListeners.add(listener);
    listener({ inCurrent: this.wasInCurrent });
    return () => {
      this.gameplayListeners.delete(listener);
    };
  }

  public getSettings(): { settings: AudioSettings; persisted: boolean } {
    return {
      settings: { ...this.settings },
      persisted: this.settingsPersisted,
    };
  }

  public updateSettings(patch: Partial<AudioSettings>): void {
    this.audio.unlock();
    this.settings = { ...this.settings, ...patch };
    this.settingsPersisted = saveAudioSettings(this.settings);
    this.audio.updateSettings(this.settings);
    for (const listener of this.settingsListeners) {
      listener({ ...this.settings }, this.settingsPersisted);
    }
  }

  public resetSettings(): void {
    this.updateSettings({ ...DEFAULT_AUDIO_SETTINGS });
    this.audio.playSfx('toggle');
  }

  public subscribeSettings(listener: SettingsListener): () => void {
    this.settingsListeners.add(listener);
    listener({ ...this.settings }, this.settingsPersisted);
    return () => {
      this.settingsListeners.delete(listener);
    };
  }

  public playSfx(type: SoundEffectType): void {
    this.audio.playSfx(type);
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  private resetShipState(): void {
    this.gameplayElapsed = 0;
    this.player.reset(this.playBounds);
    this.lastZoneId = null;
    this.setInCurrent(false);
  }

  private setInCurrent(inCurrent: boolean): void {
    if (this.wasInCurrent === inCurrent) return;
    this.wasInCurrent = inCurrent;
    for (const listener of this.gameplayListeners) {
      listener({ inCurrent });
    }
  }

  private handleFirstGesture = (): void => {
    this.audio.unlock();
  };

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const cssWidth = Math.max(1, Math.floor(parent ? parent.clientWidth : window.innerWidth));
    const cssHeight = Math.max(1, Math.floor(parent ? parent.clientHeight : window.innerHeight));
    const dpr = Math.min(MAX_DPR, Math.max(1, window.devicePixelRatio || 1));

    const pixelWidth = Math.floor(cssWidth * dpr);
    const pixelHeight = Math.floor(cssHeight * dpr);

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    const prevBounds = this.playBounds;
    this.viewport = { width: cssWidth, height: cssHeight, dpr };
    this.playBounds = computePlayBounds(this.viewport);

    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    this.renderer.resize(this.viewport);
    this.player.handleResize(prevBounds, this.playBounds);

    // Immediately re-render on resize to eliminate blank frame flicker
    if (this.ctx) {
      this.renderer.render(this.ctx, this.state, this.playBounds, this.player);
    }
  };

  private loop = (timestamp: number): void => {
    if (!this.running) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(MAX_DELTA_SECONDS, Math.max(0, rawDt));

    const inputSnapshot = this.input.getSnapshot();
    this.renderer.update(dt, inputSnapshot);

    // Gate spacecraft movement & current physics strictly to active PLAYING state
    if (this.state === 'PLAYING') {
      this.gameplayElapsed += dt;
      const current = this.currents.sample(
        this.player.x,
        this.player.y,
        this.playBounds,
        this.gameplayElapsed
      );

      if (current.active && (!this.wasInCurrent || current.zoneId !== this.lastZoneId)) {
        this.audio.playSfx('driftEnter');
      }
      this.lastZoneId = current.zoneId;
      this.setInCurrent(current.active);

      this.player.update(dt, inputSnapshot, current, this.playBounds);
    }

    if (this.ctx) {
      this.renderer.render(this.ctx, this.state, this.playBounds, this.player);
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
