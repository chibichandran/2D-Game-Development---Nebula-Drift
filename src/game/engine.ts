import { AudioManager, SoundEffectType } from './audio';
import { InputManager } from './input';
import { NebulaRenderer } from './renderer';
import { loadAudioSettings, saveAudioSettings } from './storage';
import { AudioSettings, DEFAULT_AUDIO_SETTINGS, GameState, ViewportSize } from './types';

type StateListener = (state: GameState) => void;
type SettingsListener = (settings: AudioSettings, persisted: boolean) => void;

const MAX_DELTA_SECONDS = 0.05; // Clamp to 50ms to prevent spikes after tab switches
const MAX_DPR = 2;

/**
 * Core GameEngine coordinating the HTML5 Canvas animation loop, DPR-aware resizing,
 * state machine, input manager, and audio system.
 *
 * Future phases (2–20) will plug spaceship physics, invisible current zones,
 * collision detection, level definitions, and HUD telemetry directly into update/render.
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private renderer: NebulaRenderer;
  private input: InputManager;
  private audio: AudioManager;

  private state: GameState = 'MAIN_MENU';
  private settings: AudioSettings;
  private settingsPersisted: boolean;

  private stateListeners = new Set<StateListener>();
  private settingsListeners = new Set<SettingsListener>();

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private running = false;
  private resizeObserver: ResizeObserver | null = null;
  private detachInputAction: (() => void) | null = null;

  private viewport: ViewportSize = {
    width: 1280,
    height: 720,
    dpr: 1,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });

    const loaded = loadAudioSettings();
    this.settings = loaded.settings;
    this.settingsPersisted = loaded.persisted;

    this.renderer = new NebulaRenderer();
    this.input = new InputManager();
    this.audio = new AudioManager(this.settings);
  }

  public start(): void {
    if (this.running) return;
    this.running = true;

    this.input.attach();
    this.detachInputAction = this.input.onActionPressed((action) => {
      if (action === 'pause' && this.state !== 'MAIN_MENU') {
        this.playSfx('back');
        this.setState('MAIN_MENU');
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
  }

  public getState(): GameState {
    return this.state;
  }

  public setState(next: GameState): void {
    if (this.state === next) return;
    this.state = next;
    for (const listener of this.stateListeners) {
      listener(this.state);
    }
  }

  public subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => {
      this.stateListeners.delete(listener);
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

    this.viewport = { width: cssWidth, height: cssHeight, dpr };

    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    this.renderer.resize(this.viewport);

    // Immediately re-render on resize to eliminate blank frame flicker
    if (this.ctx) {
      this.renderer.render(this.ctx, this.state);
    }
  };

  private loop = (timestamp: number): void => {
    if (!this.running) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(MAX_DELTA_SECONDS, Math.max(0, rawDt));

    const inputSnapshot = this.input.getSnapshot();
    this.renderer.update(dt, inputSnapshot);

    if (this.ctx) {
      this.renderer.render(this.ctx, this.state);
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
